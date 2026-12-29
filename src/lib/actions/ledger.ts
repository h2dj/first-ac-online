"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { EntryType, PaymentMethod } from "@/types";
import { requireUser, requireEditor } from "@/lib/auth/session";
import { deleteAttachmentFile, saveAttachment } from "@/lib/storage";
import { resolveCounterpartyId } from "@/lib/actions/counterparties";
import { resolveFinancialAccountFilterIds } from "@/lib/actions/financialAccounts";

export type LedgerFilter = {
  type?: EntryType;
  accountId?: string;
  projectId?: string;
  financialAccountId?: string;
  counterpartyId?: string;
  from?: string;
  to?: string;
  q?: string;
  dateDir?: "asc" | "desc";
};

export async function listLedgerEntries(filter: LedgerFilter = {}) {
  const user = await requireUser();

  const where: Prisma.LedgerEntryWhereInput = { organizationId: user.organizationId ?? "" };

  if (filter.type) where.type = filter.type;
  if (filter.accountId) where.accountId = filter.accountId;
  if (filter.projectId) where.projectId = filter.projectId;
  if (filter.financialAccountId) {
    // 통장을 선택하면, 그 통장에 연결된 체크카드로 쓴 지출도 함께 보여줍니다.
    const ids = await resolveFinancialAccountFilterIds(user.organizationId ?? "", filter.financialAccountId);
    where.financialAccountId = ids.length > 1 ? { in: ids } : filter.financialAccountId;
  }
  if (filter.counterpartyId) where.counterpartyId = filter.counterpartyId;

  if (filter.from || filter.to) {
    where.date = {};
    if (filter.from) where.date.gte = new Date(filter.from);
    if (filter.to) {
      const to = new Date(filter.to);
      to.setHours(23, 59, 59, 999);
      where.date.lte = to;
    }
  }

  if (filter.q) {
    where.OR = [
      { description: { contains: filter.q } },
      { counterparty: { name: { contains: filter.q } } },
      { voucherNo: { contains: filter.q } },
    ];
  }

  const dateDir = filter.dateDir ?? "desc";
  return prisma.ledgerEntry.findMany({
    where,
    include: { account: true, project: true, financialAccount: true, counterparty: true },
    orderBy: [{ date: dateDir }, { createdAt: dateDir }],
  });
}

export async function getLedgerEntry(id: string) {
  const user = await requireUser();

  const entry = await prisma.ledgerEntry.findUnique({
    where: { id },
    include: {
      account: true,
      project: true,
      financialAccount: true,
      counterparty: true,
      attachments: true,
      bankFeeEntry: true,
      feeForEntry: true,
    },
  });
  if (!entry || entry.organizationId !== user.organizationId) return null;
  return entry;
}

export async function ledgerTotals(filter: LedgerFilter = {}) {
  const entries = await listLedgerEntries(filter);
  const totalIncome = entries
    .filter((e) => e.type === "INCOME")
    .reduce((sum, e) => sum + e.amount, 0);
  const totalExpense = entries
    .filter((e) => e.type === "EXPENSE")
    .reduce((sum, e) => sum + e.amount, 0);
  return { totalIncome, totalExpense, balance: totalIncome - totalExpense, count: entries.length };
}

/** 결의서 번호를 채번합니다 (단체별로 독립적인 채번). 예: EXP-2026-0001 */
export async function generateVoucherNo(organizationId: string, type: EntryType, date: Date): Promise<string> {
  const prefix = type === "INCOME" ? "INC" : "EXP";
  const year = date.getFullYear();
  const yearStart = new Date(year, 0, 1);
  const yearEnd = new Date(year + 1, 0, 1);

  const count = await prisma.ledgerEntry.count({
    where: { organizationId, type, date: { gte: yearStart, lt: yearEnd } },
  });

  const seq = String(count + 1).padStart(4, "0");
  const candidate = `${prefix}-${year}-${seq}`;

  const exists = await prisma.ledgerEntry.findUnique({
    where: { organizationId_voucherNo: { organizationId, voucherNo: candidate } },
  });
  if (!exists) return candidate;

  // 드물게 충돌하는 경우 타임스탬프를 덧붙여 고유성을 보장합니다.
  return `${candidate}-${Date.now().toString().slice(-4)}`;
}

function emptyToNull(value: FormDataEntryValue | null): string | null {
  const str = String(value ?? "").trim();
  return str === "" ? null : str;
}

/** 폼의 은행수수료 입력(금액+계정과목)을 읽어 검증합니다. 금액이 0/빈 값이면 null을 돌려줍니다. */
async function readBankFee(
  organizationId: string,
  formData: FormData
): Promise<{ amount: number; accountId: string } | null> {
  const amountRaw = String(formData.get("bankFeeAmount") ?? "").trim().replace(/,/g, "");
  const amount = amountRaw ? Number(amountRaw) : 0;
  if (!amount || amount <= 0) return null;

  const accountId = emptyToNull(formData.get("bankFeeAccountId"));
  if (!accountId) throw new Error("은행수수료를 입력했다면 수수료 계정과목을 선택하세요.");

  const account = await prisma.account.findUnique({ where: { id: accountId } });
  if (!account || account.organizationId !== organizationId) {
    throw new Error("수수료 계정과목을 찾을 수 없습니다.");
  }

  return { amount, accountId };
}

/** formData의 "files" 필드에서 실제로 내용이 있는 File만 골라냅니다. */
function collectFiles(formData: FormData): File[] {
  return formData
    .getAll("files")
    .filter((f): f is File => f instanceof File && f.size > 0 && f.name !== "");
}

async function saveAttachmentsForEntry(entryId: string, files: File[]) {
  for (const file of files) {
    const saved = await saveAttachment(entryId, file);
    await prisma.attachment.create({
      data: {
        ledgerEntryId: entryId,
        fileName: saved.fileName,
        storedPath: saved.storedPath,
        mimeType: saved.mimeType,
        size: saved.size,
      },
    });
  }
}

/** accountId/projectId/financialAccountId가 같은 단체 소유인지 확인합니다 (다른 단체 데이터 참조 방지). */
async function assertOwnReferences(
  organizationId: string,
  accountId: string,
  projectId: string | null,
  financialAccountId: string | null
) {
  const account = await prisma.account.findUnique({ where: { id: accountId } });
  if (!account || account.organizationId !== organizationId) {
    throw new Error("계정과목을 찾을 수 없습니다.");
  }
  if (projectId) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project || project.organizationId !== organizationId) {
      throw new Error("사업을 찾을 수 없습니다.");
    }
  }
  if (financialAccountId) {
    const financialAccount = await prisma.financialAccount.findUnique({ where: { id: financialAccountId } });
    if (!financialAccount || financialAccount.organizationId !== organizationId) {
      throw new Error("통장/카드를 찾을 수 없습니다.");
    }
  }
}

export async function createLedgerEntry(type: EntryType, formData: FormData) {
  const user = await requireEditor();
  const organizationId = user.organizationId as string;

  const dateRaw = String(formData.get("date") ?? "").trim();
  const accountId = String(formData.get("accountId") ?? "").trim();
  const amountRaw = String(formData.get("amount") ?? "").trim().replace(/,/g, "");
  const description = String(formData.get("description") ?? "").trim();

  if (!dateRaw) throw new Error("날짜는 필수입니다.");
  if (!accountId) throw new Error("계정과목을 선택하세요.");
  if (!description) throw new Error("적요(내용)를 입력하세요.");

  const amount = Number(amountRaw);
  if (!amount || amount <= 0) throw new Error("금액은 0보다 커야 합니다.");

  const date = new Date(dateRaw);
  const projectId = emptyToNull(formData.get("projectId"));
  const financialAccountId = emptyToNull(formData.get("financialAccountId"));
  const files = collectFiles(formData);

  await assertOwnReferences(organizationId, accountId, projectId, financialAccountId);

  const voucherNo = await generateVoucherNo(organizationId, type, date);
  const counterpartyId = await resolveCounterpartyId(prisma, organizationId, String(formData.get("counterparty") ?? ""));
  const paymentMethod = String(formData.get("paymentMethod") ?? "TRANSFER") as PaymentMethod;
  const bankFee = type === "EXPENSE" ? await readBankFee(organizationId, formData) : null;
  if (bankFee && bankFee.amount >= amount) {
    throw new Error("은행수수료는 지출 금액보다 작아야 합니다.");
  }
  const netAmount = bankFee ? amount - bankFee.amount : amount;

  const entry = await prisma.ledgerEntry.create({
    data: {
      organizationId,
      voucherNo,
      type,
      date,
      accountId,
      projectId,
      financialAccountId,
      amount: netAmount,
      counterpartyId,
      description,
      paymentMethod,
      drafterName: emptyToNull(formData.get("drafterName")),
      approverName: emptyToNull(formData.get("approverName")),
      attachmentNote: emptyToNull(formData.get("attachmentNote")),
      memo: emptyToNull(formData.get("memo")),
    },
  });

  if (bankFee) {
    const feeVoucherNo = await generateVoucherNo(organizationId, "EXPENSE", date);
    const feeEntry = await prisma.ledgerEntry.create({
      data: {
        organizationId,
        voucherNo: feeVoucherNo,
        type: "EXPENSE",
        date,
        accountId: bankFee.accountId,
        projectId,
        financialAccountId,
        amount: bankFee.amount,
        description: `${description} (계좌이체 수수료)`,
        paymentMethod,
        memo: `결의서 ${voucherNo}의 은행수수료`,
      },
    });
    await prisma.ledgerEntry.update({ where: { id: entry.id }, data: { bankFeeEntryId: feeEntry.id } });
  }

  if (files.length > 0) {
    await saveAttachmentsForEntry(entry.id, files);
  }

  revalidatePath("/ledger");
  revalidatePath("/vouchers");
  redirect(`/vouchers/${entry.id}`);
}

async function requireOwnLedgerEntry(id: string, organizationId: string | null) {
  const entry = await prisma.ledgerEntry.findUnique({ where: { id } });
  if (!entry || entry.organizationId !== organizationId) {
    throw new Error("원장 항목을 찾을 수 없습니다.");
  }
  return entry;
}

export async function updateLedgerEntry(id: string, formData: FormData) {
  const user = await requireEditor();
  const organizationId = user.organizationId as string;
  const existingEntry = await requireOwnLedgerEntry(id, organizationId);

  const dateRaw = String(formData.get("date") ?? "").trim();
  const accountId = String(formData.get("accountId") ?? "").trim();
  const amountRaw = String(formData.get("amount") ?? "").trim().replace(/,/g, "");
  const description = String(formData.get("description") ?? "").trim();

  if (!dateRaw) throw new Error("날짜는 필수입니다.");
  if (!accountId) throw new Error("계정과목을 선택하세요.");
  if (!description) throw new Error("적요(내용)를 입력하세요.");

  const amount = Number(amountRaw);
  if (!amount || amount <= 0) throw new Error("금액은 0보다 커야 합니다.");

  const projectId = emptyToNull(formData.get("projectId"));
  const financialAccountId = emptyToNull(formData.get("financialAccountId"));
  const files = collectFiles(formData);

  await assertOwnReferences(organizationId, accountId, projectId, financialAccountId);

  const counterpartyId = await resolveCounterpartyId(prisma, organizationId, String(formData.get("counterparty") ?? ""));
  const paymentMethod = String(formData.get("paymentMethod") ?? "TRANSFER") as PaymentMethod;
  const bankFee = existingEntry.type === "EXPENSE" ? await readBankFee(organizationId, formData) : null;
  if (bankFee && bankFee.amount >= amount) {
    throw new Error("은행수수료는 지출 금액보다 작아야 합니다.");
  }
  const netAmount = bankFee ? amount - bankFee.amount : amount;

  await prisma.ledgerEntry.update({
    where: { id },
    data: {
      date: new Date(dateRaw),
      accountId,
      projectId,
      financialAccountId,
      amount: netAmount,
      counterpartyId,
      description,
      paymentMethod,
      drafterName: emptyToNull(formData.get("drafterName")),
      approverName: emptyToNull(formData.get("approverName")),
      attachmentNote: emptyToNull(formData.get("attachmentNote")),
      memo: emptyToNull(formData.get("memo")),
    },
  });

  if (existingEntry.type === "EXPENSE") {
    if (bankFee) {
      if (existingEntry.bankFeeEntryId) {
        await prisma.ledgerEntry.update({
          where: { id: existingEntry.bankFeeEntryId },
          data: {
            date: new Date(dateRaw),
            accountId: bankFee.accountId,
            financialAccountId,
            amount: bankFee.amount,
            description: `${description} (계좌이체 수수료)`,
            paymentMethod,
          },
        });
      } else {
        const feeVoucherNo = await generateVoucherNo(organizationId, "EXPENSE", new Date(dateRaw));
        const feeEntry = await prisma.ledgerEntry.create({
          data: {
            organizationId,
            voucherNo: feeVoucherNo,
            type: "EXPENSE",
            date: new Date(dateRaw),
            accountId: bankFee.accountId,
            projectId,
            financialAccountId,
            amount: bankFee.amount,
            description: `${description} (계좌이체 수수료)`,
            paymentMethod,
            memo: `결의서 ${existingEntry.voucherNo}의 은행수수료`,
          },
        });
        await prisma.ledgerEntry.update({ where: { id }, data: { bankFeeEntryId: feeEntry.id } });
      }
    } else if (existingEntry.bankFeeEntryId) {
      // 수수료를 0으로 지우면 분리해 뒀던 수수료 결의서도 함께 지웁니다.
      await prisma.ledgerEntry.delete({ where: { id: existingEntry.bankFeeEntryId } });
    }
  }

  if (files.length > 0) {
    await saveAttachmentsForEntry(id, files);
  }

  revalidatePath("/ledger");
  revalidatePath("/vouchers");
  revalidatePath(`/vouchers/${id}`);
  const returnTo = String(formData.get("returnTo") ?? "").trim();
  redirect(`/vouchers/${id}${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`);
}

export async function deleteLedgerEntry(id: string) {
  const user = await requireEditor();
  const entry = await requireOwnLedgerEntry(id, user.organizationId);

  // 분리해 둔 은행수수료 결의서가 있으면 함께 지웁니다 (따로 남겨두면 의미가 없는 항목이 됩니다).
  const relatedIds = entry.bankFeeEntryId ? [id, entry.bankFeeEntryId] : [id];
  const attachments = await prisma.attachment.findMany({ where: { ledgerEntryId: { in: relatedIds } } });
  await Promise.all(attachments.map((a) => deleteAttachmentFile(a.storedPath)));

  if (entry.bankFeeEntryId) {
    await prisma.ledgerEntry.delete({ where: { id: entry.bankFeeEntryId } });
  }
  await prisma.ledgerEntry.delete({ where: { id } });
  revalidatePath("/ledger");
  revalidatePath("/vouchers");
}

export async function deleteAttachment(id: string) {
  const user = await requireEditor();

  const attachment = await prisma.attachment.findUnique({ where: { id }, include: { ledgerEntry: true } });
  if (!attachment || attachment.ledgerEntry.organizationId !== user.organizationId) return;

  await deleteAttachmentFile(attachment.storedPath);
  await prisma.attachment.delete({ where: { id } });

  revalidatePath(`/vouchers/${attachment.ledgerEntryId}`);
}
