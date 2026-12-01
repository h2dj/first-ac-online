"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession, requireAdmin, requireUser } from "@/lib/auth/session";
import { isRateLimited, recordFailedAttempt, resetAttempts } from "@/lib/auth/rateLimit";
import { revalidatePath } from "next/cache";
import { UserRole } from "@/types";

async function clientIp(): Promise<string> {
  const hdrs = await headers();
  const forwardedFor = hdrs.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  return hdrs.get("x-real-ip") ?? "unknown";
}

export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    redirect("/login?error=1");
  }

  const ipKey = `ip:${await clientIp()}`;
  const emailKey = `email:${email}`;

  if (isRateLimited(ipKey) || isRateLimited(emailKey)) {
    redirect("/login?error=2");
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const valid = user && user.isActive && verifyPassword(password, user.passwordHash);

  if (!valid || !user) {
    recordFailedAttempt(ipKey);
    recordFailedAttempt(emailKey);
    redirect("/login?error=1");
  }

  resetAttempts(ipKey);
  resetAttempts(emailKey);
  await createSession(user.id);
  redirect(user.role === "SYSTEM_ADMIN" ? "/system" : "/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

export async function listUsers() {
  const admin = await requireAdmin();
  return prisma.user.findMany({
    where: { organizationId: admin.organizationId },
    orderBy: [{ createdAt: "asc" }],
  });
}

export async function createUser(formData: FormData) {
  const admin = await requireAdmin();

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const name = String(formData.get("name") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const role = (String(formData.get("role") ?? "STAFF") as UserRole);

  if (!email || !name || !password) throw new Error("이메일, 이름, 비밀번호는 필수입니다.");
  if (password.length < 8) throw new Error("비밀번호는 8자 이상이어야 합니다.");
  if (role !== "ADMIN" && role !== "STAFF") throw new Error("역할은 관리자 또는 실무자만 선택할 수 있습니다.");

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new Error("이미 등록된 이메일입니다.");

  await prisma.user.create({
    data: { email, name, role, organizationId: admin.organizationId, passwordHash: hashPassword(password) },
  });

  revalidatePath("/settings/users");
  redirect("/settings/users");
}

export async function toggleUserActive(id: string) {
  const admin = await requireAdmin();

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target || target.organizationId !== admin.organizationId) {
    throw new Error("사용자를 찾을 수 없습니다.");
  }
  if (target.id === admin.id && target.isActive) {
    throw new Error("본인 계정은 비활성화할 수 없습니다.");
  }

  await prisma.user.update({ where: { id }, data: { isActive: !target.isActive } });
  revalidatePath("/settings/users");
}

export async function deleteUser(id: string) {
  const admin = await requireAdmin();

  if (id === admin.id) throw new Error("본인 계정은 삭제할 수 없습니다.");

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target || target.organizationId !== admin.organizationId) {
    throw new Error("사용자를 찾을 수 없습니다.");
  }

  const remainingAdmins = await prisma.user.count({
    where: { role: "ADMIN", isActive: true, organizationId: admin.organizationId, id: { not: id } },
  });
  if (target.role === "ADMIN" && remainingAdmins === 0) {
    throw new Error("최소 1명의 관리자 계정은 유지해야 합니다.");
  }

  await prisma.user.delete({ where: { id } });
  revalidatePath("/settings/users");
}

export async function changeOwnPassword(formData: FormData) {
  const user = await requireUser();

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!verifyPassword(currentPassword, user.passwordHash)) {
    throw new Error("현재 비밀번호가 일치하지 않습니다.");
  }
  if (newPassword.length < 8) {
    throw new Error("새 비밀번호는 8자 이상이어야 합니다.");
  }
  if (newPassword !== confirmPassword) {
    throw new Error("새 비밀번호가 일치하지 않습니다.");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: hashPassword(newPassword) },
  });

  revalidatePath("/settings/profile");
}
