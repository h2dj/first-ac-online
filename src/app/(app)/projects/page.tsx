import Link from "next/link";
import { listProjects } from "@/lib/actions/projects";
import { getOrganization } from "@/lib/actions/organization";
import { currentFiscalYearStartYear, type FiscalYearConfig } from "@/lib/fiscalYear";
import { requireUser } from "@/lib/auth/session";
import KeyboardShortcuts, { type Shortcut } from "@/components/KeyboardShortcuts";
import { Card, EmptyState, PageHeader, PrimaryButton, ProjectStatusBadge } from "@/components/ui";
import { formatDate, formatWon } from "@/lib/utils";

const YEAR_RANGE_BACK = 5;
const YEAR_RANGE_FORWARD = 1;

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const sp = await searchParams;
  const user = await requireUser();
  const canEdit = user.role !== "VIEWER";
  const org = await getOrganization();
  const fiscalConfig: FiscalYearConfig = { startMonth: org.fiscalYearStartMonth, startDay: org.fiscalYearStartDay };
  const currentYear = currentFiscalYearStartYear(fiscalConfig);

  const selectedYear = sp.year ? Number(sp.year) : currentYear;
  const year = Number.isInteger(selectedYear) ? selectedYear : currentYear;

  const projects = await listProjects(year);
  const yearOptions = Array.from({ length: YEAR_RANGE_BACK + YEAR_RANGE_FORWARD + 1 }, (_, i) => currentYear + YEAR_RANGE_FORWARD - i);

  const shortcuts: Shortcut[] = canEdit ? [{ key: "n", type: "href", href: "/projects/new" }] : [];

  return (
    <div>
      <KeyboardShortcuts shortcuts={shortcuts} />
      <PageHeader
        title="사업/프로젝트 관리"
        description="단체가 진행하는 사업 단위로 예산과 집행 내역을 관리합니다."
        action={canEdit ? <PrimaryButton href="/projects/new">+ 새 사업 등록</PrimaryButton> : undefined}
      />

      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-sm font-medium text-brand-600">연도</span>
        {yearOptions.map((y) => (
          <Link
            key={y}
            href={`/projects?year=${y}`}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              y === year
                ? "border-brand-600 bg-brand-600 text-white"
                : "border-brand-200 text-brand-700 hover:bg-brand-50"
            }`}
          >
            {y}년{y === currentYear ? " (올해)" : ""}
          </Link>
        ))}
      </div>

      <Card>
        {projects.length === 0 ? (
          <EmptyState message={`${year}년에 해당하는 사업이 없습니다.`} />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                  <th className="py-2 pr-3">사업명</th>
                  <th className="py-2 pr-3">코드</th>
                  <th className="py-2 pr-3">담당자</th>
                  <th className="py-2 pr-3">기간</th>
                  <th className="py-2 pr-3 text-right">{year}년 예산</th>
                  <th className="py-2 pr-3">상태</th>
                  <th className="py-2 pr-3"></th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => {
                  const yearBudget = p.yearBudgets.find((b) => b.year === year)?.budget ?? null;
                  return (
                    <tr key={p.id} className="border-b border-brand-50 last:border-0 hover:bg-brand-50/40">
                      <td className="py-2 pr-3">
                        <Link href={`/projects/${p.id}`} className="font-medium text-brand-800 hover:underline">
                          {p.name}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap py-2 pr-3 text-brand-500">{p.code ?? "-"}</td>
                      <td className="whitespace-nowrap py-2 pr-3 text-brand-500">{p.managerName ?? "-"}</td>
                      <td className="py-2 pr-3 whitespace-nowrap text-brand-500">
                        {p.startDate ? formatDate(p.startDate) : "-"} ~ {p.endDate ? formatDate(p.endDate) : "-"}
                      </td>
                      <td className="py-2 pr-3 text-right text-brand-700">
                        {yearBudget != null ? formatWon(yearBudget) : "-"}
                      </td>
                      <td className="py-2 pr-3">
                        <ProjectStatusBadge status={p.status} />
                      </td>
                      <td className="py-2 pr-3 text-right">
                        <Link
                          href={`/reports?projectId=${p.id}`}
                          className="text-xs font-medium text-brand-600 hover:underline"
                        >
                          결산서 보기
                        </Link>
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
