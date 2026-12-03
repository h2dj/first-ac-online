"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSystemAdmin } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { DEFAULT_ACCOUNTS } from "@/lib/defaultAccounts";
import { deleteAttachmentFile } from "@/lib/storage";

export async function listOrganizations() {
  await requireSystemAdmin();

  const orgs = await prisma.organization.findMany({
    orderBy: [{ createdAt: "asc" }],
    include: {
      _count: {
        select: { users: true, entries: true },
      },
    },
  });
  return orgs;
}

/** 새 단체를 만들고, 그 단체의 초기 관리자 계정도 함께 만듭니다. */
export async function createOrganization(formData: FormData) {
  await requireSystemAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const adminName = String(formData.get("adminName") ?? "").trim();
  const adminEmail = String(formData.get("adminEmail") ?? "").trim().toLowerCase();
  const adminPassword = String(formData.get("adminPassword") ?? "");

  if (!name) throw new Error("단체명은 필수입니다.");
  if (!adminName || !adminEmail || !adminPassword) {
    throw new Error("초기 관리자 계정의 이름·이메일·비밀번호는 필수입니다.");
  }
  if (adminPassword.length < 8) throw new Error("비밀번호는 8자 이상이어야 합니다.");

  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (existing) throw new Error("이미 등록된 이메일입니다.");

  const org = await prisma.organization.create({ data: { name } });
  await prisma.user.create({
    data: {
      organizationId: org.id,
      email: adminEmail,
      name: adminName,
      role: "ADMIN",
      passwordHash: hashPassword(adminPassword),
    },
  });
  await prisma.account.createMany({
    data: DEFAULT_ACCOUNTS.map((a) => ({ ...a, organizationId: org.id })),
  });

  revalidatePath("/system");
  redirect("/system");
}

/** 단체를 정지/재개합니다. 정지된 단체의 사용자는 로그인할 수 없습니다. */
export async function toggleOrganizationActive(id: string) {
  await requireSystemAdmin();

  const org = await prisma.organization.findUnique({ where: { id } });
  if (!org) throw new Error("단체를 찾을 수 없습니다.");

  await prisma.organization.update({ where: { id }, data: { isActive: !org.isActive } });
  revalidatePath("/system");
}

/**
 * 단체의 원장(결의서)·첨부파일·가져온 은행거래 내역을 전부 삭제합니다.
 * 계정과목/사업/통장·카드 설정과 사용자 계정은 그대로 둡니다 (처음부터 다시 기록하기 위한 초기화).
 * 되돌릴 수 없으므로 단체명을 정확히 입력해야만 실행됩니다.
 */
export async function resetOrganizationAccounting(id: string, formData: FormData) {
  await requireSystemAdmin();

  const org = await prisma.organization.findUnique({ where: { id } });
  if (!org) throw new Error("단체를 찾을 수 없습니다.");

  const confirmName = String(formData.get("confirmName") ?? "").trim();
  if (confirmName !== org.name) {
    throw new Error("입력한 단체명이 일치하지 않습니다.");
  }

  const attachments = await prisma.attachment.findMany({
    where: { ledgerEntry: { organizationId: id } },
  });
  await Promise.all(attachments.map((a) => deleteAttachmentFile(a.storedPath)));

  await prisma.$transaction([
    prisma.importedTransaction.deleteMany({ where: { organizationId: id } }),
    prisma.ledgerEntry.deleteMany({ where: { organizationId: id } }),
  ]);

  revalidatePath("/system");
  redirect("/system?reset=1");
}

/** 데이터가 없는(실수로 만든) 단체만 완전히 삭제할 수 있습니다. 실제로 쓰인 단체는 정지를 사용하세요. */
export async function deleteOrganization(id: string) {
  await requireSystemAdmin();

  const entryCount = await prisma.ledgerEntry.count({ where: { organizationId: id } });
  if (entryCount > 0) {
    throw new Error(
      "이미 원장 데이터가 있는 단체는 삭제할 수 없습니다. 대신 '정지'를 사용해 로그인을 막으세요."
    );
  }

  await prisma.organization.delete({ where: { id } });
  revalidatePath("/system");
}
