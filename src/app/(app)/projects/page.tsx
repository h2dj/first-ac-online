import Link from "next/link";
import { listProjects } from "@/lib/actions/projects";
import { Card, EmptyState, PageHeader, PrimaryButton, ProjectStatusBadge } from "@/components/ui";
import { formatDate, formatWon } from "@/lib/utils";

export default async function ProjectsPage() {
  const projects = await listProjects();

  return (
    <div>
      <PageHeader
        title="사업/프로젝트 관리"
        description="단체가 진행하는 사업 단위로 예산과 집행 내역을 관리합니다."
        action={<PrimaryButton href="/projects/new">+ 새 사업 등록</PrimaryButton>}
      />

      <Card>
        {projects.length === 0 ? (
          <EmptyState message="등록된 사업이 없습니다. 새 사업을 등록해 보세요." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                  <th className="py-2 pr-3">사업명</th>
                  <th className="py-2 pr-3">코드</th>
                  <th className="py-2 pr-3">담당자</th>
                  <th className="py-2 pr-3">기간</th>
                  <th className="py-2 pr-3 text-right">예산 (연도합계)</th>
                  <th className="py-2 pr-3">상태</th>
                  <th className="py-2 pr-3"></th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.id} className="border-b border-brand-50 last:border-0 hover:bg-brand-50/40">
                    <td className="py-2 pr-3">
                      <Link href={`/projects/${p.id}`} className="font-medium text-brand-800 hover:underline">
                        {p.name}
                      </Link>
                    </td>
                    <td className="py-2 pr-3 text-brand-500">{p.code ?? "-"}</td>
                    <td className="py-2 pr-3 text-brand-500">{p.managerName ?? "-"}</td>
                    <td className="py-2 pr-3 whitespace-nowrap text-brand-500">
                      {p.startDate ? formatDate(p.startDate) : "-"} ~ {p.endDate ? formatDate(p.endDate) : "-"}
                    </td>
                    <td className="py-2 pr-3 text-right text-brand-700">
                      {p.yearBudgets.length > 0
                        ? formatWon(p.yearBudgets.reduce((sum, b) => sum + b.budget, 0))
                        : "-"}
                    </td>
                    <td className="py-2 pr-3">
                      <ProjectStatusBadge status={p.status} />
                    </td>
                    <td className="py-2 pr-3 text-right">
                      <Link href={`/reports?projectId=${p.id}`} className="text-xs font-medium text-brand-600 hover:underline">
                        결산서 보기
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
