import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE = "fac_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7일

/** 로그인 성공 시 세션을 생성하고 쿠키를 설정합니다. Server Action 안에서만 호출 가능합니다. */
export async function createSession(userId: string) {
  const session = await prisma.session.create({
    data: { userId, expiresAt: new Date(Date.now() + SESSION_TTL_MS) },
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, session.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: session.expiresAt,
  });
}

/** 로그아웃 시 세션을 삭제하고 쿠키를 제거합니다. Server Action 안에서만 호출 가능합니다. */
export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.delete({ where: { id: token } }).catch(() => {});
  }
  store.delete(SESSION_COOKIE);
}

/** 현재 요청의 세션 쿠키로 로그인 사용자를 조회합니다. 없거나 만료되었거나, 소속 단체가 정지된 경우 null. */
export async function getCurrentUser() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { id: token },
    include: { user: { include: { organization: true } } },
  });

  if (!session || session.expiresAt < new Date() || !session.user.isActive) {
    return null;
  }
  if (session.user.organization && !session.user.organization.isActive) {
    return null;
  }

  return session.user;
}

/** 로그인이 필요한 페이지 최상단에서 호출합니다. 미인증 시 /login 으로 리다이렉트합니다. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** 단체 관리자 전용 페이지에서 호출합니다. 단체 관리자가 아니면 리다이렉트합니다. */
export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect(user.role === "SYSTEM_ADMIN" ? "/system" : "/");
  return user;
}

/** 데이터를 생성/수정/삭제하는 페이지·액션에서 호출합니다. 열람자(읽기 전용)는 거부합니다. */
export async function requireEditor() {
  const user = await requireUser();
  if (user.role === "VIEWER") redirect("/");
  return user;
}

/** 시스템 관리자 전용 페이지에서 호출합니다. 시스템 관리자가 아니면 대시보드로 리다이렉트합니다. */
export async function requireSystemAdmin() {
  const user = await requireUser();
  if (user.role !== "SYSTEM_ADMIN") redirect("/");
  return user;
}
