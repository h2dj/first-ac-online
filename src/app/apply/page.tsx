import Link from "next/link";
import { redirect } from "next/navigation";
import { submitApplication } from "@/lib/actions/applications";
import { getCurrentUser } from "@/lib/auth/session";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "모든 필수 항목을 입력하세요.",
  password: "비밀번호는 8자 이상이어야 합니다.",
  mismatch: "비밀번호가 일치하지 않습니다.",
  duplicate: "이미 등록되었거나 심사 대기 중인 이메일입니다.",
  rate: "잠시 후 다시 시도해 주세요.",
};

export default async function ApplyPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string; error?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/");

  const sp = await searchParams;

  if (sp.submitted === "1") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-brand-50/60 px-4">
        <div className="w-full max-w-sm rounded-xl border border-brand-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-brand-600 text-base font-bold text-white">
            회
          </div>
          <h1 className="mb-2 text-lg font-bold text-brand-900">신청이 접수되었습니다</h1>
          <p className="text-sm text-brand-600">
            시스템 관리자의 승인 후 신청하신 이메일로 로그인할 수 있습니다. 승인까지 시간이
            걸릴 수 있습니다.
          </p>
          <Link href="/login" className="mt-6 inline-block text-sm font-medium text-brand-600 hover:underline">
            로그인 화면으로
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-50/60 px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-brand-100 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-brand-600 text-base font-bold text-white">
            회
          </div>
          <h1 className="text-lg font-bold text-brand-900">이용 신청</h1>
          <p className="mt-1 text-sm text-brand-500">
            First AC Online을 이용하려면 아래 정보를 입력해 신청하세요. 시스템 관리자가
            검토 후 승인하면 입력한 이메일로 로그인할 수 있습니다.
          </p>
        </div>

        {sp.error && (
          <p className="mb-4 rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-600">
            {ERROR_MESSAGES[sp.error] ?? "신청 중 오류가 발생했습니다."}
          </p>
        )}

        <form action={submitApplication} className="space-y-4">
          <div className="border-b border-brand-100 pb-4">
            <p className="mb-3 text-sm font-semibold text-brand-800">단체 정보</p>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-brand-800">
                단체명<span className="ml-0.5 text-rose-500">*</span>
              </span>
              <input type="text" name="organizationName" required className="input" />
            </label>
          </div>

          <div className="border-b border-brand-100 pb-4">
            <p className="mb-3 text-sm font-semibold text-brand-800">담당자 정보</p>
            <div className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-brand-800">
                  담당자명<span className="ml-0.5 text-rose-500">*</span>
                </span>
                <input type="text" name="contactName" required className="input" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-brand-800">
                  담당자 연락처<span className="ml-0.5 text-rose-500">*</span>
                </span>
                <input
                  type="text"
                  name="contactPhone"
                  required
                  placeholder="010-0000-0000"
                  className="input"
                />
              </label>
            </div>
          </div>

          <div className="border-b border-brand-100 pb-4">
            <p className="mb-3 text-sm font-semibold text-brand-800">로그인 계정 정보</p>
            <div className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-brand-800">
                  이메일<span className="ml-0.5 text-rose-500">*</span>
                </span>
                <input
                  type="email"
                  name="loginEmail"
                  required
                  placeholder="you@example.org"
                  className="input"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-brand-800">
                  비밀번호<span className="ml-0.5 text-rose-500">*</span>
                </span>
                <input type="password" name="password" required minLength={8} className="input" />
                <span className="mt-1 block text-xs text-brand-400">8자 이상</span>
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-brand-800">
                  비밀번호 확인<span className="ml-0.5 text-rose-500">*</span>
                </span>
                <input type="password" name="confirmPassword" required minLength={8} className="input" />
              </label>
            </div>
          </div>

          <label className="flex items-center gap-2">
            <input type="checkbox" name="hasLegacyExperience" className="h-4 w-4 rounded border-brand-300" />
            <span className="text-sm text-brand-800">처음엑셀회계를 이용해 본 경험이 있습니다.</span>
          </label>

          <button
            type="submit"
            className="w-full rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
          >
            신청하기
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-brand-500">
          이미 계정이 있으신가요?{" "}
          <Link href="/login" className="font-medium text-brand-600 hover:underline">
            로그인
          </Link>
        </p>
      </div>
    </main>
  );
}
