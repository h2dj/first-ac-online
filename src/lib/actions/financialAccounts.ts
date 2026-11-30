"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { FinancialAccountType } from "@/types";
import { requireAdmin, requireUser } from "@/lib/auth/session";

function emptyToNull(value: FormDataEntryValue | null): string | null {
  const str = String(value ?? "").trim();
  return str === "" ? null : str;
}

export async function listFinancialAccounts() {
  await requireUser();

  return prisma.financialAccount.findMany({
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });
}

export async function getFinancialAccount(id: string) {
  await requireUser();
  return prisma.financialAccount.findUnique({ where: { id } });
}

/** 계좌번호로 등록된 통장을 찾습니다 (은행 거래내역 가져오기에서 자동 매칭용). */
export async function findFinancialAccountByNumber(accountNumber: string | null) {
  if (!accountNumber) return null;
  return prisma.financialAccount.findUnique({ where: { accountNumber } });
}

export async function createFinancialAccount(formData: FormData) {
  await requireAdmin();

  const type = (String(formData.get("type") ?? "BANK") as FinancialAccountType);
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("별칭을 입력하세요.");

  const accountNumber = emptyToNull(formData.get("accountNumber"));
  if (type === "BANK" && accountNumber) {
    const existing = await prisma.financialAccount.findUnique({ where: { accountNumber } });
    if (existing) throw new Error("이미 등록된 계좌번호입니다.");
  }

  await prisma.financialAccount.create({
    data: {
      type,
      name,
      bankName: type === "BANK" ? emptyToNull(formData.get("bankName")) : null,
      accountNumber: type === "BANK" ? accountNumber : null,
      cardCompany: type === "CARD" ? emptyToNull(formData.get("cardCompany")) : null,
      cardNumberMasked: type === "CARD" ? emptyToNull(formData.get("cardNumberMasked")) : null,
      memo: emptyToNull(formData.get("memo")),
    },
  });

  revalidatePath("/settings/financial-accounts");
  redirect("/settings/financial-accounts");
}

export async function updateFinancialAccount(id: string, formData: FormData) {
  await requireAdmin();

  const type = (String(formData.get("type") ?? "BANK") as FinancialAccountType);
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("별칭을 입력하세요.");

  const accountNumber = emptyToNull(formData.get("accountNumber"));
  if (type === "BANK" && accountNumber) {
    const existing = await prisma.financialAccount.findUnique({ where: { accountNumber } });
    if (existing && existing.id !== id) throw new Error("이미 등록된 계좌번호입니다.");
  }

  const isActive = formData.get("isActive") === "on";

  await prisma.financialAccount.update({
    where: { id },
    data: {
      type,
      name,
      bankName: type === "BANK" ? emptyToNull(formData.get("bankName")) : null,
      accountNumber: type === "BANK" ? accountNumber : null,
      cardCompany: type === "CARD" ? emptyToNull(formData.get("cardCompany")) : null,
      cardNumberMasked: type === "CARD" ? emptyToNull(formData.get("cardNumberMasked")) : null,
      memo: emptyToNull(formData.get("memo")),
      isActive,
    },
  });

  revalidatePath("/settings/financial-accounts");
  redirect("/settings/financial-accounts");
}

export async function deleteFinancialAccount(id: string) {
  await requireAdmin();

  const [entryCount, importCount] = await Promise.all([
    prisma.ledgerEntry.count({ where: { financialAccountId: id } }),
    prisma.importedTransaction.count({ where: { financialAccountId: id } }),
  ]);

  if (entryCount > 0 || importCount > 0) {
    throw new Error(
      "이미 원장이나 가져온 거래내역에서 사용 중인 통장/카드는 삭제할 수 없습니다. 대신 '사용 안 함'으로 비활성화하세요."
    );
  }

  await prisma.financialAccount.delete({ where: { id } });
  revalidatePath("/settings/financial-accounts");
}
