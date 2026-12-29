import { notFound } from "next/navigation";
import { getUser, updateUser } from "@/lib/actions/auth";
import { Card, PageHeader, PrimaryButton, SecondaryButton } from "@/components/ui";
import { ORG_USER_ROLES, ORG_ROLE_LABEL } from "@/types";

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const target = await getUser(id);
  if (!target) notFound();

  const updateThisUser = updateUser.bind(null, id);

  return (
    <div>
      <PageHeader title="사용자 정보 수정" description={target.email} />
      <Card className="max-w-md">
        <form action={updateThisUser} className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-brand-800">이름</span>
            <input type="text" name="name" defaultValue={target.name} required className="input" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-brand-800">권한</span>
            <select name="role" defaultValue={target.role} className="input">
              {ORG_USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ORG_ROLE_LABEL[r]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="isActive" defaultChecked={target.isActive} className="h-4 w-4" />
            <span className="text-sm font-medium text-brand-800">활성 상태</span>
          </label>
          <div className="flex gap-2 pt-2">
            <PrimaryButton type="submit">저장</PrimaryButton>
            <SecondaryButton href="/settings/users">취소</SecondaryButton>
          </div>
        </form>
      </Card>
    </div>
  );
}
