import Link from "next/link";
import { listOrganizations, toggleOrganizationActive, deleteOrganization } from "@/lib/actions/systemAdmin";
import { Card, EmptyState, PageHeader, PrimaryButton } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import { formatDate } from "@/lib/utils";

export default async function SystemOrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  const organizations = await listOrganizations();
  const sp = await searchParams;

  return (
    <div>
      <PageHeader
        title="단체 관리"
        description="시스템에 등록된 모든 단체를 관리합니다. 각 단체의 회계 데이터(원장, 결의서 등) 내용은 여기서 볼 수 없으며, 단체 생성과 정지/삭제, 회계 기록 초기화만 담당합니다."
        action={<PrimaryButton href="/system/organizations/new">+ 새 단체 등록</PrimaryButton>}
      />

      {sp.reset === "1" && (
        <div className="mb-6 rounded-md bg-brand-50 px-4 py-3 text-sm text-brand-700">
          회계 기록을 초기화했습니다.
        </div>
      )}

      <Card>
        {organizations.length === 0 ? (
          <EmptyState message="등록된 단체가 없습니다." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                  <th className="py-2 pr-3">단체명</th>
                  <th className="py-2 pr-3">사용자 수</th>
                  <th className="py-2 pr-3">원장 건수</th>
                  <th className="py-2 pr-3">등록일</th>
                  <th className="py-2 pr-3">상태</th>
                  <th className="py-2 pr-3 text-right">관리</th>
                </tr>
              </thead>
              <tbody>
                {organizations.map((org) => {
                  const toggleThisOrg = toggleOrganizationActive.bind(null, org.id);
                  const deleteThisOrg = deleteOrganization.bind(null, org.id);

                  return (
                    <tr key={org.id} className="border-b border-brand-50 last:border-0">
                      <td className="whitespace-nowrap py-2 pr-3 font-medium text-brand-900">{org.name}</td>
                      <td className="whitespace-nowrap py-2 pr-3 text-brand-700">{org._count.users}명</td>
                      <td className="whitespace-nowrap py-2 pr-3 text-brand-700">{org._count.entries}건</td>
                      <td className="whitespace-nowrap py-2 pr-3 text-brand-500">{formatDate(org.createdAt)}</td>
                      <td className="py-2 pr-3">
                        {org.isActive ? (
                          <span className="text-xs font-medium text-brand-600">사용함</span>
                        ) : (
                          <span className="text-xs font-medium text-rose-500">정지됨</span>
                        )}
                      </td>
                      <td className="py-2 pr-3">
                        <div className="flex justify-end gap-3">
                          <Link
                            href={`/system/organizations/${org.id}/reset`}
                            className="text-xs font-medium text-rose-600 hover:underline"
                          >
                            회계 기록 초기화
                          </Link>
                          <form action={toggleThisOrg}>
                            <button
                              type="submit"
                              className="text-xs font-medium text-brand-600 hover:underline"
                            >
                              {org.isActive ? "정지" : "재개"}
                            </button>
                          </form>
                          <DeleteButton
                            action={deleteThisOrg}
                            confirmMessage={`'${org.name}' 단체를 완전히 삭제하시겠습니까? 원장 데이터가 있으면 삭제할 수 없습니다.`}
                            label="삭제"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
