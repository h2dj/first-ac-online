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
  const user = await requireUser();

  return prisma.financialAccount.findMany({
    where: { organizationId: user.organizationId ?? "" },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });
}

export async function getFinancialAccount(id: string) {
  const user = await requireUser();
  const account = await prisma.financialAccount.findUnique({ where: { id } });
  if (!account || account.organizationId !== user.organizationId) return null;
  return account;
}

/** 계좌번호로 등록된 통장을 찾습니다 (은행 거래내역 가져오기에서 자동 매칭용). 같은 단체 안에서만 매칭합니다. */
export async function findFinancialAccountByNumber(organizationId: string, accountNumber: string | null) {
  if (!accountNumber) return null;
  return prisma.financialAccount.findUnique({
    where: { organizationId_accountNumber: { organizationId, accountNumber } },
  });
}

async function requireOwnFinancialAccount(id: string, organizationId: string | null) {
  const account = await prisma.financialAccount.findUnique({ where: { id } });
  if (!account || account.organizationId !== organizationId) {
    throw new Error("통장/카드를 찾을 수 없습니다.");
  }
  return account;
}

/** 카드(체크카드)의 linkedBankAccountId로 입력받은 값을 검증합니다. 같은 단체의 통장이어야 합니다. */
async function resolveLinkedBankAccountId(
  organizationId: string,
  type: FinancialAccountType,
  rawValue: FormDataEntryValue | null
): Promise<string | null> {
  if (type !== "CARD") return null;

  const linkedBankAccountId = emptyToNull(rawValue);
  if (!linkedBankAccountId) throw new Error("카드는 실제로 출금되는 통장을 선택해야 합니다.");

  const bank = await prisma.financialAccount.findUnique({ where: { id: linkedBankAccountId } });
  if (!bank || bank.organizationId !== organizationId || bank.type !== "BANK") {
    throw new Error("연결할 통장을 찾을 수 없습니다.");
  }
  return linkedBankAccountId;
}

/**
 * financialAccountId 하나를 조회/집계 조건으로 쓸 때, 그 통장에 연결된 카드들도 함께
 * 포함해야 할 id 목록을 돌려줍니다 (체크카드 지출이 연결된 통장의 원장/결산에도 잡히도록).
 * 카드 id를 넘기면 그 카드 자신만 돌려줍니다(다른 카드가 카드에 연결되는 경우는 없음).
 */
export async function resolveFinancialAccountFilterIds(
  organizationId: string,
  financialAccountId: string
): Promise<string[]> {
  const linkedCards = await prisma.financialAccount.findMany({
    where: { organizationId, linkedBankAccountId: financialAccountId },
    select: { id: true },
  });
  return [financialAccountId, ...linkedCards.map((c) => c.id)];
}

export async function createFinancialAccount(formData: FormData) {
  const admin = await requireAdmin();
  const organizationId = admin.organizationId as string;

  const type = (String(formData.get("type") ?? "BANK") as FinancialAccountType);
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("별칭을 입력하세요.");

  const accountNumber = emptyToNull(formData.get("accountNumber"));
  if (type === "BANK" && accountNumber) {
    const existing = await prisma.financialAccount.findUnique({
      where: { organizationId_accountNumber: { organizationId, accountNumber } },
    });
    if (existing) throw new Error("이미 등록된 계좌번호입니다.");
  }

  const linkedBankAccountId = await resolveLinkedBankAccountId(organizationId, type, formData.get("linkedBankAccountId"));

  // 해당 유형(통장/카드)의 기본값이 아직 없으면, 처음 등록하는 이 통장/카드가 자동으로 기본값이 됩니다.
  const hasDefault = (await prisma.financialAccount.count({ where: { organizationId, type, isDefault: true } })) > 0;

  await prisma.financialAccount.create({
    data: {
      organizationId,
      type,
      name,
      bankName: type === "BANK" ? emptyToNull(formData.get("bankName")) : null,
      accountNumber: type === "BANK" ? accountNumber : null,
      cardCompany: type === "CARD" ? emptyToNull(formData.get("cardCompany")) : null,
      cardNumberMasked: type === "CARD" ? emptyToNull(formData.get("cardNumberMasked")) : null,
      linkedBankAccountId,
      memo: emptyToNull(formData.get("memo")),
      isDefault: !hasDefault,
    },
  });

  revalidatePath("/settings/financial-accounts");
  redirect("/settings/financial-accounts");
}

export async function updateFinancialAccount(id: string, formData: FormData) {
  const admin = await requireAdmin();
  const organizationId = admin.organizationId as string;
  const currentAccount = await requireOwnFinancialAccount(id, organizationId);

  const type = (String(formData.get("type") ?? "BANK") as FinancialAccountType);
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("별칭을 입력하세요.");

  const accountNumber = emptyToNull(formData.get("accountNumber"));
  if (type === "BANK" && accountNumber) {
    const existing = await prisma.financialAccount.findUnique({
      where: { organizationId_accountNumber: { organizationId, accountNumber } },
    });
    if (existing && existing.id !== id) throw new Error("이미 등록된 계좌번호입니다.");
  }

  const linkedBankAccountId = await resolveLinkedBankAccountId(organizationId, type, formData.get("linkedBankAccountId"));

  const isActive = formData.get("isActive") === "on";
  // 유형(통장/카드)이 바뀌거나 사용 안 함으로 바뀌면 기본값 지정을 해제하고(다른 유형/비활성
  // 상태로 기본값이 남지 않도록), 그 자리를 같은 유형의 다른 활성 통장/카드로 넘깁니다.
  const keepsDefault = type === currentAccount.type && isActive;
  const isDefault = keepsDefault ? currentAccount.isDefault : false;

  await prisma.financialAccount.update({
    where: { id },
    data: {
      type,
      name,
      bankName: type === "BANK" ? emptyToNull(formData.get("bankName")) : null,
      accountNumber: type === "BANK" ? accountNumber : null,
      cardCompany: type === "CARD" ? emptyToNull(formData.get("cardCompany")) : null,
      cardNumberMasked: type === "CARD" ? emptyToNull(formData.get("cardNumberMasked")) : null,
      linkedBankAccountId,
      memo: emptyToNull(formData.get("memo")),
      isActive,
      isDefault,
    },
  });

  if (currentAccount.isDefault && !keepsDefault) {
    const next = await prisma.financialAccount.findFirst({
      where: { organizationId, type: currentAccount.type, isActive: true, id: { not: id } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    if (next) {
      await prisma.financialAccount.update({ where: { id: next.id }, data: { isDefault: true } });
    }
  }

  revalidatePath("/settings/financial-accounts");
  redirect("/settings/financial-accounts");
}

/** 이 통장/카드를 같은 유형(통장/카드) 안에서 기본값으로 지정합니다 (결의서 등에서 자동 선택됨). */
export async function setDefaultFinancialAccount(id: string) {
  const admin = await requireAdmin();
  const organizationId = admin.organizationId as string;
  const account = await requireOwnFinancialAccount(id, organizationId);

  if (!account.isActive) throw new Error("사용 안 함 상태인 통장/카드는 기본값으로 지정할 수 없습니다.");
  if (account.isDefault) return;

  await prisma.$transaction([
    prisma.financialAccount.updateMany({
      where: { organizationId, type: account.type, isDefault: true },
      data: { isDefault: false },
    }),
    prisma.financialAccount.update({ where: { id }, data: { isDefault: true } }),
  ]);

  revalidatePath("/settings/financial-accounts");
}

export async function deleteFinancialAccount(id: string) {
  const admin = await requireAdmin();
  const organizationId = admin.organizationId as string;
  const account = await requireOwnFinancialAccount(id, organizationId);

  const [entryCount, importCount] = await Promise.all([
    prisma.ledgerEntry.count({ where: { financialAccountId: id } }),
    prisma.importedTransaction.count({ where: { financialAccountId: id } }),
  ]);

  if (entryCount > 0 || importCount > 0) {
    throw new Error(
      "이미 원장이나 가져온 거래내역에서 사용 중인 통장/카드는 삭제할 수 없습니다. 대신 '사용 안 함'으로 비활성화하세요."
    );
  }

  if (account.type === "BANK") {
    const linkedCardCount = await prisma.financialAccount.count({ where: { linkedBankAccountId: id } });
    if (linkedCardCount > 0) {
      throw new Error("이 통장에 연결된 카드가 있습니다. 먼저 그 카드의 연결 통장을 다른 통장으로 바꾸세요.");
    }
  }

  // 기본값이었던 통장/카드를 지우면, 같은 유형 중 가장 먼저 등록된 다른 것을 새 기본값으로 지정합니다.
  if (account.isDefault) {
    const next = await prisma.financialAccount.findFirst({
      where: { organizationId, type: account.type, isActive: true, id: { not: id } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    if (next) {
      await prisma.financialAccount.update({ where: { id: next.id }, data: { isDefault: true } });
    }
  }

  await prisma.financialAccount.delete({ where: { id } });
  revalidatePath("/settings/financial-accounts");
}
