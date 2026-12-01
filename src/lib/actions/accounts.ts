"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AccountType } from "@/types";
import { requireAdmin, requireUser } from "@/lib/auth/session";

export async function listAccounts() {
  const user = await requireUser();

  return prisma.account.findMany({
    where: { organizationId: user.organizationId ?? "" },
    orderBy: [{ type: "asc" }, { sortOrder: "asc" }, { code: "asc" }],
  });
}

async function requireOwnAccount(id: string, organizationId: string | null) {
  const account = await prisma.account.findUnique({ where: { id } });
  if (!account || account.organizationId !== organizationId) {
    throw new Error("계정과목을 찾을 수 없습니다.");
  }
  return account;
}

export async function createAccount(formData: FormData) {
  const admin = await requireAdmin();

  const code = String(formData.get("code") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "INCOME") as AccountType;
  const description = String(formData.get("description") ?? "").trim() || null;
  const sortOrder = Number(formData.get("sortOrder") ?? 0) || 0;

  if (!code || !name) {
    throw new Error("계정코드와 계정명은 필수입니다.");
  }

  await prisma.account.create({
    data: { organizationId: admin.organizationId as string, code, name, type, description, sortOrder },
  });

  revalidatePath("/settings/accounts");
  redirect("/settings/accounts");
}

export async function updateAccount(id: string, formData: FormData) {
  const admin = await requireAdmin();
  await requireOwnAccount(id, admin.organizationId);

  const code = String(formData.get("code") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "INCOME") as AccountType;
  const description = String(formData.get("description") ?? "").trim() || null;
  const sortOrder = Number(formData.get("sortOrder") ?? 0) || 0;
  const isActive = formData.get("isActive") === "on";

  await prisma.account.update({
    where: { id },
    data: { code, name, type, description, sortOrder, isActive },
  });

  revalidatePath("/settings/accounts");
  redirect("/settings/accounts");
}

export async function deleteAccount(id: string) {
  const admin = await requireAdmin();
  await requireOwnAccount(id, admin.organizationId);

  const inUse = await prisma.ledgerEntry.count({ where: { accountId: id } });
  if (inUse > 0) {
    throw new Error("이미 원장에서 사용 중인 계정과목은 삭제할 수 없습니다. 대신 '사용 안 함'으로 비활성화하세요.");
  }
  await prisma.account.delete({ where: { id } });
  revalidatePath("/settings/accounts");
}
