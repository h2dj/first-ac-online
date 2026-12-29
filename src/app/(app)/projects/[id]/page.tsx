import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getProject, getProjectSummary, getProjectYearlySummary, deleteProject } from "@/lib/actions/projects";
import { listLedgerEntries } from "@/lib/actions/ledger";
import { requireUser } from "@/lib/auth/session";
import { Badge, Card, EmptyState, PageHeader, PrimaryButton, ProjectStatusBadge, SecondaryButton, StatCard } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import KeyboardShortcuts, { type Shortcut } from "@/components/KeyboardShortcuts";
import { formatDate, formatWon } from "@/lib/utils";

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();

  const [summary, yearlySummary, entries, user] = await Promise.all([
    getProjectSummary(id),
    getProjectYearlySummary(id),
    listLedgerEntries({ projectId: id }),
    requireUser(),
  ]);
  const canEdit = user.role !== "VIEWER";

  const balance = summary.totalIncome - summary.totalExpense;
  const editHref = `/projects/${id}/edit`;
  const shortcuts: Shortcut[] = [
    ...(canEdit ? [{ key: "e", type: "href" as const, href: editHref }] : []),
    { key: "Escape", type: "href" as const, href: "/projects" },
  ];

  async function removeProject() {
    "use server";
    await deleteProject(id);
    redirect("/projects");
  }

  return (
    <div>
      <KeyboardShortcuts shortcuts={shortcuts} />
      <PageHeader
        title={project.name}
        description={project.description ?? undefined}
        action={
          <div className="flex flex-wrap gap-2">
            <SecondaryButton href={`/reports?projectId=${id}`}>결산서 보기</SecondaryButton>
            {canEdit && (
              <>
                <SecondaryButton href={editHref}>수정</SecondaryButton>
                <DeleteButton action={removeProject} confirmMessage="이 사업을 삭제하시겠습니까?" />
              </>
            )}
            <PrimaryButton href="/projects">목록으로</PrimaryButton>
          </div>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <ProjectStatusBadge status={project.status} />
        {project.code && <span className="text-sm text-brand-500">코드: {project.code}</span>}
        {project.managerName && <span className="text-sm text-brand-500">담당자: {project.managerName}</span>}
        <span className="text-sm text-brand-500">
          기간: {project.startDate ? formatDate(project.startDate) : "-"} ~{" "}
          {project.endDate ? formatDate(project.endDate) : "-"}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="사업 수입 합계" value={formatWon(summary.totalIncome)} tone="positive" />
        <StatCard label="사업 지출 합계" value={formatWon(summary.totalExpense)} tone="negative" />
        <StatCard label="잔액" value={formatWon(balance)} tone={balance >= 0 ? "positive" : "negative"} />
      </div>

      <div className="mt-6">
        <Card>
          <h2 className="mb-4 text-base font-semibold text-brand-900">연도별 예산 및 집행 현황</h2>
          {yearlySummary.length === 0 ? (
            <EmptyState message="등록된 연도별 예산/집행 내역이 없습니다." />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                    <th className="py-2 pr-3">연도</th>
                    <th className="py-2 pr-3 text-right">예산</th>
                    <th className="py-2 pr-3 text-right">수입</th>
                    <th className="py-2 pr-3 text-right">지출</th>
                    <th className="py-2 pr-3 text-right">예산 집행률</th>
                  </tr>
                </thead>
                <tbody>
                  {yearlySummary.map((y) => {
                    const ratio = y.budget && y.budget > 0 ? Math.round((y.totalExpense / y.budget) * 100) : null;
                    return (
                      <tr key={y.year} className="border-b border-brand-50 last:border-0">
                        <td className="py-2 pr-3 font-medium text-brand-800">{y.year}년</td>
                        <td className="py-2 pr-3 text-right text-brand-700">
                          {y.budget != null ? formatWon(y.budget) : "미설정"}
                        </td>
                        <td className="py-2 pr-3 text-right text-brand-700">{formatWon(y.totalIncome)}</td>
                        <td className="py-2 pr-3 text-right text-rose-600">{formatWon(y.totalExpense)}</td>
                        <td className="py-2 pr-3 text-right text-brand-700">{ratio != null ? `${ratio}%` : "-"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <div className="mt-6">
        <Card>
          <h2 className="mb-4 text-base font-semibold text-brand-900">사업 원장 내역</h2>
          {entries.length === 0 ? (
            <EmptyState message="이 사업에 연결된 원장 내역이 없습니다." />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                    <th className="py-2 pr-3">날짜</th>
                    <th className="py-2 pr-3">구분</th>
                    <th className="py-2 pr-3">계정과목</th>
                    <th className="py-2 pr-3 min-w-[10rem]">적요</th>
                    <th className="py-2 pr-3 text-right">금액</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => (
                    <tr key={entry.id} className="border-b border-brand-50 last:border-0">
                      <td className="whitespace-nowrap py-2 pr-3 text-brand-700">{formatDate(entry.date)}</td>
                      <td className="whitespace-nowrap py-2 pr-3">
                        <Badge type={entry.type as "INCOME" | "EXPENSE"} />
                      </td>
                      <td className="whitespace-nowrap py-2 pr-3 text-brand-700">{entry.account.name}</td>
                      <td className="py-2 pr-3 text-brand-700">
                        <Link href={`/vouchers/${entry.id}`} className="hover:underline">
                          {entry.description}
                        </Link>
                      </td>
                      <td className="py-2 pr-3 text-right font-medium text-brand-900">
                        {formatWon(entry.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
