"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { generateVoucherNo } from "@/lib/actions/ledger";
import { findFinancialAccountByNumber } from "@/lib/actions/financialAccounts";
import { parseBankStatement, type BankType } from "@/lib/bankImport";
import { EntryType, PaymentMethod } from "@/types";

function emptyToNull(value: FormDataEntryValue | null): string | null {
  const str = String(value ?? "").trim();
  return str === "" ? null : str;
}

export async function listPendingImports() {
  const user = await requireUser();

  return prisma.importedTransaction.findMany({
    where: { organizationId: user.organizationId ?? "", status: "PENDING" },
    include: { financialAccount: true },
    orderBy: [{ transactionDate: "desc" }, { transactionTime: "desc" }],
  });
}

export async function pendingImportCount() {
  const user = await requireUser();
  return prisma.importedTransaction.count({
    where: { organizationId: user.organizationId ?? "", status: "PENDING" },
  });
}

export async function uploadBankStatement(formData: FormData) {
  const user = await requireUser();
  const organizationId = user.organizationId as string;

  const file = formData.get("file");
  const bankType = (String(formData.get("bankType") ?? "NH") as BankType);

  if (!(file instanceof File) || file.size === 0) {
    throw new Error("업로드할 엑셀 파일을 선택하세요.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const statement = parseBankStatement(buffer, bankType);

  if (statement.rows.length === 0) {
    throw new Error("파일에서 거래 내역을 찾지 못했습니다.");
  }

  // 파일에 찍힌 계좌번호로 등록된 통장을 찾아 자동으로 연결합니다 (없으면 null).
  const matchedAccount = await findFinancialAccountByNumber(organizationId, statement.accountNumber);

  let created = 0;
  let skipped = 0;

  for (const row of statement.rows) {
    try {
      await prisma.importedTransaction.create({
        data: {
          organizationId,
          bankName: statement.bankName,
          accountNumber: statement.accountNumber,
          financialAccountId: matchedAccount?.id ?? null,
          sourceFileName: file.name,
          transactionDate: row.transactionDate,
          transactionTime: row.transactionTime,
          type: row.type,
          amount: row.amount,
          balanceAfter: row.balanceAfter,
          description: row.description,
          counterparty: row.counterparty,
          branch: row.branch,
          memo: row.memo,
        },
      });
      created += 1;
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        // 이미 가져온 거래(날짜+시간+거래 후 잔액 동일) → 중복으로 건너뜀
        skipped += 1;
      } else {
        throw e;
      }
    }
  }

  revalidatePath("/ledger/import");
  const matchedParam = matchedAccount ? "1" : "0";
  redirect(`/ledger/import?imported=${created}&skipped=${skipped}&matched=${matchedParam}`);
}

/** 대기 중인 가져온 거래에 계정과목을 지정해 원장에 확정합니다. */
export async function confirmImportedTransaction(id: string, formData: FormData) {
  const user = await requireUser();
  const organizationId = user.organizationId as string;

  const imported = await prisma.importedTransaction.findUnique({ where: { id } });
  if (!imported || imported.organizationId !== organizationId) {
    throw new Error("가져온 거래를 찾을 수 없습니다.");
  }
  if (imported.status === "CONFIRMED") throw new Error("이미 확정된 거래입니다.");

  const accountId = String(formData.get("accountId") ?? "").trim();
  if (!accountId) throw new Error("계정과목을 선택하세요.");

  const account = await prisma.account.findUnique({ where: { id: accountId } });
  if (!account || account.organizationId !== organizationId) throw new Error("계정과목을 찾을 수 없습니다.");

  const projectId = emptyToNull(formData.get("projectId"));
  if (projectId) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project || project.organizationId !== organizationId) throw new Error("사업을 찾을 수 없습니다.");
  }

  const financialAccountId = emptyToNull(formData.get("financialAccountId")) ?? imported.financialAccountId;
  if (financialAccountId) {
    const financialAccount = await prisma.financialAccount.findUnique({ where: { id: financialAccountId } });
    if (!financialAccount || financialAccount.organizationId !== organizationId) {
      throw new Error("통장/카드를 찾을 수 없습니다.");
    }
  }

  const description =
    emptyToNull(formData.get("description")) ??
    imported.memo ??
    imported.description ??
    "은행 거래 내역";
  const counterparty = emptyToNull(formData.get("counterparty")) ?? imported.counterparty;
  const paymentMethod = (String(formData.get("paymentMethod") ?? "TRANSFER") as PaymentMethod);

  const type = imported.type as EntryType;
  const voucherNo = await generateVoucherNo(organizationId, type, imported.transactionDate);

  const entry = await prisma.ledgerEntry.create({
    data: {
      organizationId,
      voucherNo,
      type,
      date: imported.transactionDate,
      accountId,
      projectId,
      financialAccountId,
      amount: imported.amount,
      counterparty,
      description,
      paymentMethod,
      memo: [imported.bankName, imported.branch, imported.transactionTime]
        .filter(Boolean)
        .join(" · ") || null,
    },
  });

  await prisma.importedTransaction.update({
    where: { id },
    data: { status: "CONFIRMED", ledgerEntryId: entry.id },
  });

  revalidatePath("/ledger/import");
  revalidatePath("/ledger");
}

/** 대기 중인 가져온 거래를 원장에 기록하지 않고 삭제합니다 (중복/무관한 거래 등). */
export async function deleteImportedTransaction(id: string) {
  const user = await requireUser();

  const imported = await prisma.importedTransaction.findUnique({ where: { id } });
  if (!imported || imported.organizationId !== user.organizationId) return;
  if (imported.status === "CONFIRMED") {
    throw new Error("이미 확정된 거래는 여기서 삭제할 수 없습니다. 원장에서 삭제하세요.");
  }

  await prisma.importedTransaction.delete({ where: { id } });
  revalidatePath("/ledger/import");
}

/** 계정과목 대기 중인 가져온 거래를 전부 버립니다 (원장에 이미 확정된 거래는 영향 없음). */
export async function discardAllPendingImports() {
  const user = await requireUser();
  const organizationId = user.organizationId as string;

  await prisma.importedTransaction.deleteMany({
    where: { organizationId, status: "PENDING" },
  });

  revalidatePath("/ledger/import");
}
