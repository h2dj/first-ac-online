import Link from "next/link";
import { listUsers, toggleUserActive, deleteUser } from "@/lib/actions/auth";
import { requireAdmin } from "@/lib/auth/session";
import { Card, PageHeader, PrimaryButton } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import KeyboardShortcuts from "@/components/KeyboardShortcuts";
import { formatDate } from "@/lib/utils";
import { ORG_ROLE_LABEL, type OrgUserRole } from "@/types";

export default async function UsersSettingsPage() {
  const currentAdmin = await requireAdmin();
  const users = await listUsers();

  async function toggleActive(id: string) {
    "use server";
    await toggleUserActive(id);
  }

  async function removeUser(id: string) {
    "use server";
    await deleteUser(id);
  }

  return (
    <div>
      <KeyboardShortcuts shortcuts={[{ key: "n", type: "href", href: "/settings/users/new" }]} />
      <PageHeader
        title="사용자 관리"
        description="단체 실무자 계정을 등록하고 관리합니다. (관리자 전용)"
        action={<PrimaryButton href="/settings/users/new">+ 새 사용자 등록</PrimaryButton>}
      />

      <Card>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                <th className="py-2 pr-3">이름</th>
                <th className="py-2 pr-3">이메일</th>
                <th className="py-2 pr-3">권한</th>
                <th className="py-2 pr-3">상태</th>
                <th className="py-2 pr-3">가입일</th>
                <th className="py-2 pr-3 text-right">관리</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-brand-50 last:border-0">
                  <td className="whitespace-nowrap py-2 pr-3 text-brand-800">
                    {u.name} {u.id === currentAdmin.id && <span className="text-xs text-brand-400">(나)</span>}
                  </td>
                  <td className="py-2 pr-3 text-brand-600">{u.email}</td>
                  <td className="whitespace-nowrap py-2 pr-3 text-brand-600">{ORG_ROLE_LABEL[u.role as OrgUserRole] ?? u.role}</td>
                  <td className="whitespace-nowrap py-2 pr-3">
                    {u.isActive ? (
                      <span className="text-xs font-medium text-brand-600">활성</span>
                    ) : (
                      <span className="text-xs font-medium text-brand-300">비활성</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap py-2 pr-3 text-brand-500">{formatDate(u.createdAt)}</td>
                  <td className="whitespace-nowrap py-2 pr-3">
                    <div className="flex justify-end gap-2">
                      <Link href={`/settings/users/${u.id}/edit`} className="text-xs font-medium text-brand-600 hover:underline">
                        수정
                      </Link>
                      <form action={toggleActive.bind(null, u.id)}>
                        <button
                          type="submit"
                          className="text-xs font-medium text-brand-600 hover:underline"
                        >
                          {u.isActive ? "비활성화" : "활성화"}
                        </button>
                      </form>
                      <DeleteButton
                        action={removeUser.bind(null, u.id)}
                        confirmMessage={`'${u.name}' 사용자를 삭제하시겠습니까?`}
                        label="삭제"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
