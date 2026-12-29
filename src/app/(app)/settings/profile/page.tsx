import { requireUser } from "@/lib/auth/session";
import { changeOwnPassword } from "@/lib/actions/auth";
import { Card, PageHeader, PrimaryButton } from "@/components/ui";
import { ORG_ROLE_LABEL, type OrgUserRole } from "@/types";

export default async function ProfileSettingsPage() {
  const user = await requireUser();

  return (
    <div>
      <PageHeader title="내 계정" description="로그인 정보와 비밀번호를 관리합니다." />

      <div className="max-w-xl space-y-6">
        <Card>
          <h2 className="mb-3 text-sm font-semibold text-brand-900">계정 정보</h2>
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-brand-500">이름</dt>
            <dd className="text-brand-900">{user.name}</dd>
            <dt className="text-brand-500">이메일</dt>
            <dd className="text-brand-900">{user.email}</dd>
            <dt className="text-brand-500">권한</dt>
            <dd className="text-brand-900">{ORG_ROLE_LABEL[user.role as OrgUserRole] ?? user.role}</dd>
          </dl>
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold text-brand-900">비밀번호 변경</h2>
          <form action={changeOwnPassword} className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-brand-800">현재 비밀번호</span>
              <input type="password" name="currentPassword" required className="input" />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-brand-800">새 비밀번호 (8자 이상)</span>
              <input type="password" name="newPassword" required minLength={8} className="input" />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-brand-800">새 비밀번호 확인</span>
              <input type="password" name="confirmPassword" required minLength={8} className="input" />
            </label>
            <PrimaryButton type="submit">비밀번호 변경</PrimaryButton>
          </form>
        </Card>
      </div>
    </div>
  );
}
