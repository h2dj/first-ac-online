"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSystemAdmin } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { getClientIp, isRateLimited, recordFailedAttempt } from "@/lib/auth/rateLimit";
import { DEFAULT_ACCOUNTS } from "@/lib/defaultAccounts";

function emptyToNull(value: FormDataEntryValue | null): string | null {
  const str = String(value ?? "").trim();
  return str === "" ? null : str;
}

/** 공개 이용 신청서 제출 (로그인 불필요). */
export async function submitApplication(formData: FormData) {
  const ipKey = `apply:${await getClientIp()}`;
  if (isRateLimited(ipKey)) {
    redirect("/apply?error=rate");
  }

  const organizationName = String(formData.get("organizationName") ?? "").trim();
  const contactName = String(formData.get("contactName") ?? "").trim();
  const contactPhone = String(formData.get("contactPhone") ?? "").trim();
  const loginEmail = String(formData.get("loginEmail") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const hasLegacyExperience = formData.get("hasLegacyExperience") === "on";

  if (!organizationName || !contactName || !contactPhone || !loginEmail || !password) {
    recordFailedAttempt(ipKey);
    redirect("/apply?error=invalid");
  }
  if (password.length < 8) {
    recordFailedAttempt(ipKey);
    redirect("/apply?error=password");
  }
  if (password !== confirmPassword) {
    recordFailedAttempt(ipKey);
    redirect("/apply?error=mismatch");
  }

  const existingUser = await prisma.user.findUnique({ where: { email: loginEmail } });
  const existingPending = await prisma.organizationApplication.findFirst({
    where: { loginEmail, status: "PENDING" },
  });
  if (existingUser || existingPending) {
    recordFailedAttempt(ipKey);
    redirect("/apply?error=duplicate");
  }

  await prisma.organizationApplication.create({
    data: {
      organizationName,
      contactName,
      contactPhone,
      loginEmail,
      passwordHash: hashPassword(password),
      hasLegacyExperience,
    },
  });

  redirect("/apply?submitted=1");
}

export async function listApplications() {
  await requireSystemAdmin();
  return prisma.organizationApplication.findMany({
    orderBy: [{ createdAt: "asc" }],
  });
}

export async function pendingApplicationCount() {
  await requireSystemAdmin();
  return prisma.organizationApplication.count({ where: { status: "PENDING" } });
}

/** 신청을 승인해 단체와 그 초기 관리자 계정을 함께 생성합니다. */
export async function approveApplication(id: string) {
  await requireSystemAdmin();

  const application = await prisma.organizationApplication.findUnique({ where: { id } });
  if (!application) throw new Error("신청을 찾을 수 없습니다.");
  if (application.status !== "PENDING") throw new Error("이미 처리된 신청입니다.");

  const existingUser = await prisma.user.findUnique({ where: { email: application.loginEmail } });
  if (existingUser) {
    throw new Error("이미 등록된 이메일입니다. 신청자에게 다른 이메일로 다시 신청하도록 안내하세요.");
  }

  const org = await prisma.organization.create({ data: { name: application.organizationName } });
  await prisma.user.create({
    data: {
      organizationId: org.id,
      email: application.loginEmail,
      name: application.contactName,
      role: "ADMIN",
      passwordHash: application.passwordHash,
    },
  });
  await prisma.account.createMany({
    data: DEFAULT_ACCOUNTS.map((a) => ({ ...a, organizationId: org.id })),
  });

  await prisma.organizationApplication.update({
    where: { id },
    data: { status: "APPROVED", createdOrganizationId: org.id, reviewedAt: new Date() },
  });

  revalidatePath("/system/applications");
  revalidatePath("/system");
}

export async function rejectApplication(id: string, formData: FormData) {
  await requireSystemAdmin();

  const application = await prisma.organizationApplication.findUnique({ where: { id } });
  if (!application) throw new Error("신청을 찾을 수 없습니다.");
  if (application.status !== "PENDING") throw new Error("이미 처리된 신청입니다.");

  await prisma.organizationApplication.update({
    where: { id },
    data: {
      status: "REJECTED",
      rejectionReason: emptyToNull(formData.get("reason")),
      reviewedAt: new Date(),
    },
  });

  revalidatePath("/system/applications");
}
