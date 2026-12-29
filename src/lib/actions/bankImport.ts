"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser, requireEditor } from "@/lib/auth/session";
import { generateVoucherNo } from "@/lib/actions/ledger";
import { findFinancialAccountByNumber } from "@/lib/actions/financialAccounts";
import { resolveCounterpartyId } from "@/lib/actions/counterparties";
import { parseBankStatement, type BankType } from "@/lib/bankImport";
import { EntryType, PaymentMethod } from "@/types";

function emptyToNull(value: FormDataEntryValue | null): string | null {
  const str = String(value ?? "").trim();
  return str === "" ? null : str;
}

export type PendingImportSort = "date" | "type" | "amount" | "counterparty" | "memo";

export type PendingImportFilter = {
  counterparty?: string;
  memo?: string;
  amountMin?: number;
  amountMax?: number;
  sort?: PendingImportSort;
  dir?: "asc" | "desc";
};

function buildPendingWhere(
  organizationId: string,
  filter: Pick<PendingImportFilter, "counterparty" | "memo" | "amountMin" | "amountMax">
): Prisma.ImportedTransactionWhereInput {
  const where: Prisma.ImportedTransactionWhereInput = { organizationId, status: "PENDING" };
  if (filter.counterparty) where.counterparty = { contains: filter.counterparty };
  if (filter.memo) where.memo = { contains: filter.memo };
  if (filter.amountMin !== undefined || filter.amountMax !== undefined) {
    where.amount = {
      ...(filter.amountMin !== undefined ? { gte: filter.amountMin } : {}),
      ...(filter.amountMax !== undefined ? { lte: filter.amountMax } : {}),
    };
  }
  return where;
}

function buildPendingOrderBy(
  sort: PendingImportSort | undefined,
  dir: "asc" | "desc"
): Prisma.ImportedTransactionOrderByWithRelationInput[] {
  switch (sort) {
    case "amount":
      return [{ amount: dir }];
    case "counterparty":
      return [{ counterparty: dir }];
    case "memo":
      return [{ memo: dir }];
    case "type":
      return [{ type: dir }];
    case "date":
    default:
      return [{ transactionDate: dir }, { transactionTime: dir }];
  }
}

/**
 * 대기 중인 거래 목록을 조회합니다. 각 행에는, 같은 거래처·금액·거래내용으로 이미 원장에
 * 확정된 기록이 있으면 그 계정과목/사업을 추천값으로 함께 돌려줍니다(계정과목 선택 시
 * 기본값으로 미리 채워 반복 거래 입력을 줄여줍니다).
 */
export async function listPendingImports(filter: PendingImportFilter = {}) {
  const user = await requireUser();
  const organizationId = user.organizationId ?? "";

  const rows = await prisma.importedTransaction.findMany({
    where: buildPendingWhere(organizationId, filter),
    include: {
      financialAccount: true,
      comments: { orderBy: { createdAt: "asc" } },
    },
    orderBy: buildPendingOrderBy(filter.sort, filter.dir ?? "desc"),
  });

  return Promise.all(
    rows.map(async (row) => {
      const description = row.memo ?? row.description ?? "은행 거래 내역";
      const match = await prisma.ledgerEntry.findFirst({
        where: {
          organizationId,
          amount: row.amount,
          description,
          counterparty: row.counterparty ? { is: { name: row.counterparty } } : null,
        },
        orderBy: { date: "desc" },
        select: { accountId: true, projectId: true },
      });
      return {
        ...row,
        suggestedAccountId: match?.accountId ?? null,
        suggestedProjectId: match?.projectId ?? null,
      };
    })
  );
}

export async function pendingImportCount() {
  const user = await requireUser();
  return prisma.importedTransaction.count({
    where: { organizationId: user.organizationId ?? "", status: "PENDING" },
  });
}

export async function uploadBankStatement(formData: FormData) {
  const user = await requireEditor();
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
  const user = await requireEditor();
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
  const counterpartyText = emptyToNull(formData.get("counterparty")) ?? imported.counterparty;
  const counterpartyId = await resolveCounterpartyId(prisma, organizationId, counterpartyText);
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
      counterpartyId,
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
  const user = await requireEditor();

  const imported = await prisma.importedTransaction.findUnique({ where: { id } });
  if (!imported || imported.organizationId !== user.organizationId) return;
  if (imported.status === "CONFIRMED") {
    throw new Error("이미 확정된 거래는 여기서 삭제할 수 없습니다. 원장에서 삭제하세요.");
  }

  await prisma.importedTransaction.delete({ where: { id } });
  revalidatePath("/ledger/import");
}

/**
 * 현재 필터 조건(거래처/금액/메모)에 맞는 대기 중인 거래에 같은 계정과목을 한 번에 적용해
 * 원장에 확정합니다. 선택한 계정과목의 수입/지출 구분과 다른 행은 건너뜁니다.
 */
export async function bulkConfirmFilteredImports(formData: FormData) {
  const user = await requireEditor();
  const organizationId = user.organizationId as string;

  const accountId = String(formData.get("accountId") ?? "").trim();
  if (!accountId) throw new Error("계정과목을 선택하세요.");

  const account = await prisma.account.findUnique({ where: { id: accountId } });
  if (!account || account.organizationId !== organizationId) throw new Error("계정과목을 찾을 수 없습니다.");

  const projectId = emptyToNull(formData.get("projectId"));
  if (projectId) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project || project.organizationId !== organizationId) throw new Error("사업을 찾을 수 없습니다.");
  }

  const paymentMethod = String(formData.get("paymentMethod") ?? "TRANSFER") as PaymentMethod;

  // 메모가 없는 거래의 적요로 쓸 공통 입력값. 메모가 있는 거래는 그 메모를 그대로 적요로 씁니다.
  const descriptionForNoMemo = emptyToNull(formData.get("description"));

  // 비워두면 각 거래에 이미 연결된(또는 자동 매칭된) 통장/카드를 그대로 씁니다.
  const financialAccountIdOverride = emptyToNull(formData.get("financialAccountId"));
  if (financialAccountIdOverride) {
    const financialAccount = await prisma.financialAccount.findUnique({ where: { id: financialAccountIdOverride } });
    if (!financialAccount || financialAccount.organizationId !== organizationId) {
      throw new Error("통장/카드를 찾을 수 없습니다.");
    }
  }

  const filter: PendingImportFilter = {
    counterparty: emptyToNull(formData.get("counterparty")) ?? undefined,
    memo: emptyToNull(formData.get("memo")) ?? undefined,
    amountMin: emptyToNull(formData.get("amountMin")) ? Number(formData.get("amountMin")) : undefined,
    amountMax: emptyToNull(formData.get("amountMax")) ? Number(formData.get("amountMax")) : undefined,
  };

  const rows = await prisma.importedTransaction.findMany({
    where: buildPendingWhere(organizationId, filter),
  });

  // 메모 없이 적요를 은행 거래내용이나 "은행 거래 내역" 같은 문구로 조용히 채우지 않도록,
  // 메모 없는 대상 거래가 하나라도 있으면 공통 적요 입력을 반드시 받습니다.
  const hasRowWithoutMemo = rows.some((row) => row.type === account.type && !(row.memo ?? "").trim());
  if (hasRowWithoutMemo && !descriptionForNoMemo) {
    throw new Error("메모가 없는 거래가 있습니다. 그 거래들의 적요로 쓸 내용을 입력하세요.");
  }

  let confirmed = 0;
  let skippedType = 0;

  await prisma.$transaction(
    async (tx) => {
      const voucherSeq = new Map<string, number>();
      const counterpartyCache = new Map<string, string | null>();

      for (const row of rows) {
        if (row.type !== account.type) {
          skippedType += 1;
          continue;
        }

        const year = row.transactionDate.getFullYear();
        const key = `${row.type}-${year}`;
        let seq = voucherSeq.get(key);
        if (seq === undefined) {
          const yearStart = new Date(year, 0, 1);
          const yearEnd = new Date(year + 1, 0, 1);
          seq = await tx.ledgerEntry.count({
            where: { organizationId, type: row.type, date: { gte: yearStart, lt: yearEnd } },
          });
        }
        seq += 1;
        voucherSeq.set(key, seq);
        const prefix = row.type === "INCOME" ? "INC" : "EXP";
        const voucherNo = `${prefix}-${year}-${String(seq).padStart(4, "0")}`;

        const counterpartyKey = (row.counterparty ?? "").trim();
        if (!counterpartyCache.has(counterpartyKey)) {
          counterpartyCache.set(counterpartyKey, await resolveCounterpartyId(tx, organizationId, row.counterparty));
        }
        const counterpartyId = counterpartyCache.get(counterpartyKey) ?? null;

        const entry = await tx.ledgerEntry.create({
          data: {
            organizationId,
            voucherNo,
            type: row.type as EntryType,
            date: row.transactionDate,
            accountId,
            projectId,
            financialAccountId: financialAccountIdOverride ?? row.financialAccountId,
            amount: row.amount,
            counterpartyId,
            description: (row.memo ?? "").trim() || descriptionForNoMemo || row.description || "은행 거래 내역",
            paymentMethod,
            memo: [row.bankName, row.branch, row.transactionTime].filter(Boolean).join(" · ") || null,
          },
        });

        await tx.importedTransaction.update({
          where: { id: row.id },
          data: { status: "CONFIRMED", ledgerEntryId: entry.id },
        });
        confirmed += 1;
      }
    },
    { maxWait: 10_000, timeout: 60_000 }
  );

  revalidatePath("/ledger/import");
  revalidatePath("/ledger");

  const params = new URLSearchParams();
  if (filter.counterparty) params.set("counterparty", filter.counterparty);
  if (filter.memo) params.set("memo", filter.memo);
  if (filter.amountMin !== undefined) params.set("amountMin", String(filter.amountMin));
  if (filter.amountMax !== undefined) params.set("amountMax", String(filter.amountMax));
  params.set("bulkConfirmed", String(confirmed));
  params.set("bulkSkipped", String(skippedType));
  redirect(`/ledger/import?${params.toString()}`);
}

/** 계정과목 대기 중인 가져온 거래를 전부 버립니다 (원장에 이미 확정된 거래는 영향 없음). */
export async function discardAllPendingImports() {
  const user = await requireEditor();
  const organizationId = user.organizationId as string;

  await prisma.importedTransaction.deleteMany({
    where: { organizationId, status: "PENDING" },
  });

  revalidatePath("/ledger/import");
}

/**
 * 대기 중인 거래에 어떤 계정과목을 써야 할지 사업담당자나 감사가 의견을 남길 수 있도록
 * 하는 댓글입니다. 열람자를 포함한 모든 로그인 사용자가 작성할 수 있습니다(실제 계정과목
 * 지정/확정은 아니므로 열람 전용 권한과 무관합니다).
 */
export async function addImportComment(importedTransactionId: string, formData: FormData) {
  const user = await requireUser();
  const organizationId = user.organizationId ?? "";

  const imported = await prisma.importedTransaction.findUnique({ where: { id: importedTransactionId } });
  if (!imported || imported.organizationId !== organizationId) {
    throw new Error("가져온 거래를 찾을 수 없습니다.");
  }

  const content = String(formData.get("content") ?? "").trim();
  if (!content) throw new Error("의견 내용을 입력하세요.");

  await prisma.importedTransactionComment.create({
    data: {
      importedTransactionId,
      authorId: user.id,
      authorName: user.name,
      authorRole: user.role,
      content,
    },
  });

  revalidatePath("/ledger/import");
}

/** 자신이 남긴 의견이거나 관리자인 경우에만 댓글을 지울 수 있습니다. */
export async function deleteImportComment(id: string) {
  const user = await requireUser();

  const comment = await prisma.importedTransactionComment.findUnique({
    where: { id },
    include: { importedTransaction: true },
  });
  if (!comment || comment.importedTransaction.organizationId !== user.organizationId) {
    throw new Error("의견을 찾을 수 없습니다.");
  }
  if (comment.authorId !== user.id && user.role !== "ADMIN") {
    throw new Error("본인이 남긴 의견만 지울 수 있습니다.");
  }

  await prisma.importedTransactionComment.delete({ where: { id } });
  revalidatePath("/ledger/import");
}
