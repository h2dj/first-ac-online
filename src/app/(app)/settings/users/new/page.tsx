import { requireAdmin } from "@/lib/auth/session";
import { createUser } from "@/lib/actions/auth";
import { Card, PageHeader, PrimaryButton, SecondaryButton } from "@/components/ui";
import { USER_ROLES } from "@/types";

const ROLE_LABEL: Record<string, string> = { ADMIN: "관리자", STAFF: "실무자" };

export default async function NewUserPage() {
  await requireAdmin();

  return (
    <div>
      <PageHeader title="새 사용자 등록" description="단체 실무자에게 로그인 계정을 발급합니다." />
      <Card className="max-w-md">
        <form action={createUser} className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-brand-800">이름</span>
            <input type="text" name="name" required className="input" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-brand-800">이메일</span>
            <input type="email" name="email" required className="input" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-brand-800">초기 비밀번호 (8자 이상)</span>
            <input type="password" name="password" required minLength={8} className="input" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-brand-800">권한</span>
            <select name="role" defaultValue="STAFF" className="input">
              {USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-2 pt-2">
            <PrimaryButton type="submit">등록</PrimaryButton>
            <SecondaryButton href="/settings/users">취소</SecondaryButton>
          </div>
        </form>
      </Card>
    </div>
  );
}
