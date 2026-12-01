import { createOrganization } from "@/lib/actions/systemAdmin";
import { Card, PageHeader, PrimaryButton, SecondaryButton } from "@/components/ui";

export default function NewOrganizationPage() {
  return (
    <div>
      <PageHeader title="새 단체 등록" description="단체 정보와 그 단체의 초기 관리자 계정을 함께 만듭니다." />

      <Card className="max-w-xl">
        <form action={createOrganization} className="space-y-5">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-brand-800">
              단체명<span className="ml-0.5 text-rose-500">*</span>
            </span>
            <input type="text" name="name" required className="input" placeholder="예: 은평노동인권센터" />
          </label>

          <div className="border-t border-brand-100 pt-4">
            <p className="mb-3 text-sm font-semibold text-brand-800">초기 관리자 계정</p>
            <div className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-brand-800">
                  이름<span className="ml-0.5 text-rose-500">*</span>
                </span>
                <input type="text" name="adminName" required className="input" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-brand-800">
                  이메일<span className="ml-0.5 text-rose-500">*</span>
                </span>
                <input type="email" name="adminEmail" required className="input" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-brand-800">
                  초기 비밀번호<span className="ml-0.5 text-rose-500">*</span>
                </span>
                <input
                  type="text"
                  name="adminPassword"
                  required
                  minLength={8}
                  className="input"
                  placeholder="8자 이상"
                />
                <span className="mt-1 block text-xs text-brand-400">
                  로그인 후 반드시 비밀번호를 변경하도록 안내하세요.
                </span>
              </label>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <PrimaryButton type="submit">등록</PrimaryButton>
            <SecondaryButton href="/system">취소</SecondaryButton>
          </div>
        </form>
      </Card>
    </div>
  );
}
