import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/lib/actions/auth";
import { getCurrentUser } from "@/lib/auth/session";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/");

  const sp = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-50/60 px-4">
      <div className="w-full max-w-sm rounded-xl border border-brand-100 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-brand-600 text-base font-bold text-white">
            회
          </div>
          <h1 className="text-lg font-bold text-brand-900">First AC Online</h1>
          <p className="mt-1 text-sm text-brand-500">공익단체 회계관리 프로그램</p>
        </div>

        {sp.error === "2" && (
          <p className="mb-4 rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-600">
            로그인 시도가 너무 많습니다. 15분 후 다시 시도해 주세요.
          </p>
        )}
        {sp.error === "1" && (
          <p className="mb-4 rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-600">
            이메일 또는 비밀번호가 올바르지 않습니다.
          </p>
        )}

        <form action={login} className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-brand-800">이메일</span>
            <input
              type="email"
              name="email"
              required
              autoFocus
              placeholder="you@example.org"
              className="input"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-brand-800">비밀번호</span>
            <input type="password" name="password" required className="input" />
          </label>
          <button
            type="submit"
            className="w-full rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
          >
            로그인
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-brand-500">
          아직 계정이 없으신가요?{" "}
          <Link href="/apply" className="font-medium text-brand-600 hover:underline">
            이용 신청
          </Link>
        </p>
      </div>
    </main>
  );
}
