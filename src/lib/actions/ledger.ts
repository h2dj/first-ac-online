"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { EntryType, PaymentMethod } from "@/types";
import { requireUser } from "@/lib/auth/session";
import { deleteAttachmentFile, saveAttachment } from "@/lib/storage";

export type LedgerFilter = {
  type?: EntryType;
  accountId?: string;
  projectId?: string;
  financialAccountId?: string;
  from?: string;
  to?: string;
  q?: string;
};

export async function listLedgerEntries(filter: LedgerFilter = {}) {
  await requireUser();

  const where: Prisma.LedgerEntryWhereInput = {};

  if (filter.type) where.type = filter.type;
  if (filter.accountId) where.accountId = filter.accountId;
  if (filter.projectId) where.projectId = filter.projectId;
  if (filter.financialAccountId) where.financialAccountId = filter.financialAccountId;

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
      { counterparty: { contains: filter.q } },
      { voucherNo: { contains: filter.q } },
    ];
  }

  return prisma.ledgerEntry.findMany({
    where,
    include: { account: true, project: true, financialAccount: true },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });
}

export async function getLedgerEntry(id: string) {
  await requireUser();

  return prisma.ledgerEntry.findUnique({
    where: { id },
    include: { account: true, project: true, financialAccount: true, attachments: true },
  });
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

/** 결의서 번호를 채번합니다. 예: EXP-2026-0001 */
export async function generateVoucherNo(type: EntryType, date: Date): Promise<string> {
  const prefix = type === "INCOME" ? "INC" : "EXP";
  const year = date.getFullYear();
  const yearStart = new Date(year, 0, 1);
  const yearEnd = new Date(year + 1, 0, 1);

  const count = await prisma.ledgerEntry.count({
    where: { type, date: { gte: yearStart, lt: yearEnd } },
  });

  const seq = String(count + 1).padStart(4, "0");
  const candidate = `${prefix}-${year}-${seq}`;

  const exists = await prisma.ledgerEntry.findUnique({ where: { voucherNo: candidate } });
  if (!exists) return candidate;

  // 드물게 충돌하는 경우 타임스탬프를 덧붙여 고유성을 보장합니다.
  return `${candidate}-${Date.now().toString().slice(-4)}`;
}

function emptyToNull(value: FormDataEntryValue | null): string | null {
  const str = String(value ?? "").trim();
  return str === "" ? null : str;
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

export async function createLedgerEntry(type: EntryType, formData: FormData) {
  await requireUser();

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
  const files = collectFiles(formData);

  const voucherNo = await generateVoucherNo(type, date);

  const entry = await prisma.ledgerEntry.create({
    data: {
      voucherNo,
      type,
      date,
      accountId,
      projectId,
      financialAccountId: emptyToNull(formData.get("financialAccountId")),
      amount,
      counterparty: emptyToNull(formData.get("counterparty")),
      description,
      paymentMethod: (String(formData.get("paymentMethod") ?? "TRANSFER") as PaymentMethod),
      drafterName: emptyToNull(formData.get("drafterName")),
      approverName: emptyToNull(formData.get("approverName")),
      attachmentNote: emptyToNull(formData.get("attachmentNote")),
      memo: emptyToNull(formData.get("memo")),
    },
  });

  if (files.length > 0) {
    await saveAttachmentsForEntry(entry.id, files);
  }

  revalidatePath("/ledger");
  revalidatePath("/vouchers");
  redirect(`/vouchers/${entry.id}`);
}

export async function updateLedgerEntry(id: string, formData: FormData) {
  await requireUser();

  const dateRaw = String(formData.get("date") ?? "").trim();
  const accountId = String(formData.get("accountId") ?? "").trim();
  const amountRaw = String(formData.get("amount") ?? "").trim().replace(/,/g, "");
  const description = String(formData.get("description") ?? "").trim();

  if (!dateRaw) throw new Error("날짜는 필수입니다.");
  if (!accountId) throw new Error("계정과목을 선택하세요.");
  if (!description) throw new Error("적요(내용)를 입력하세요.");

  const amount = Number(amountRaw);
  if (!amount || amount <= 0) throw new Error("금액은 0보다 커야 합니다.");

  const files = collectFiles(formData);

  await prisma.ledgerEntry.update({
    where: { id },
    data: {
      date: new Date(dateRaw),
      accountId,
      projectId: emptyToNull(formData.get("projectId")),
      financialAccountId: emptyToNull(formData.get("financialAccountId")),
      amount,
      counterparty: emptyToNull(formData.get("counterparty")),
      description,
      paymentMethod: (String(formData.get("paymentMethod") ?? "TRANSFER") as PaymentMethod),
      drafterName: emptyToNull(formData.get("drafterName")),
      approverName: emptyToNull(formData.get("approverName")),
      attachmentNote: emptyToNull(formData.get("attachmentNote")),
      memo: emptyToNull(formData.get("memo")),
    },
  });

  if (files.length > 0) {
    await saveAttachmentsForEntry(id, files);
  }

  revalidatePath("/ledger");
  revalidatePath("/vouchers");
  revalidatePath(`/vouchers/${id}`);
  redirect(`/vouchers/${id}`);
}

export async function deleteLedgerEntry(id: string) {
  await requireUser();

  const attachments = await prisma.attachment.findMany({ where: { ledgerEntryId: id } });
  await Promise.all(attachments.map((a) => deleteAttachmentFile(a.storedPath)));

  await prisma.ledgerEntry.delete({ where: { id } });
  revalidatePath("/ledger");
  revalidatePath("/vouchers");
}

export async function deleteAttachment(id: string) {
  await requireUser();

  const attachment = await prisma.attachment.findUnique({ where: { id } });
  if (!attachment) return;

  await deleteAttachmentFile(attachment.storedPath);
  await prisma.attachment.delete({ where: { id } });

  revalidatePath(`/vouchers/${attachment.ledgerEntryId}`);
}
