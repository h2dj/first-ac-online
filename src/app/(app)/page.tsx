import Link from "next/link";
import { getDashboardSummary } from "@/lib/actions/reports";
import { requireUser } from "@/lib/auth/session";
import { Badge, Card, EmptyState, PageHeader, PrimaryButton, SecondaryButton, StatCard } from "@/components/ui";
import { formatDate, formatWon } from "@/lib/utils";

export default async function DashboardPage() {
  const [summary, user] = await Promise.all([getDashboardSummary(), requireUser()]);
  const canEdit = user.role !== "VIEWER";
  const balance = summary.totalIncome - summary.totalExpense;

  return (
    <div>
      <PageHeader
        title="대시보드"
        description={`${summary.year}년 회계 현황을 한눈에 확인하세요.`}
        action={
          canEdit ? (
            <div className="flex flex-wrap gap-2">
              <SecondaryButton href="/vouchers/income/new">+ 수입 결의</SecondaryButton>
              <PrimaryButton href="/vouchers/expense/new">+ 지출 결의</PrimaryButton>
            </div>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={`${summary.year}년 총 수입`} value={formatWon(summary.totalIncome)} tone="positive" />
        <StatCard label={`${summary.year}년 총 지출`} value={formatWon(summary.totalExpense)} tone="negative" />
        <StatCard
          label="잔액 (수입 - 지출)"
          value={formatWon(balance)}
          tone={balance >= 0 ? "positive" : "negative"}
        />
        <StatCard label="진행중인 사업" value={`${summary.activeProjects}건`} />
      </div>

      <div className="mt-6">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-brand-900">최근 원장 내역</h2>
            <Link href="/ledger" className="text-sm font-medium text-brand-600 hover:underline">
              전체 보기 →
            </Link>
          </div>
          {summary.recentEntries.length === 0 ? (
            <EmptyState message="아직 등록된 원장 내역이 없습니다. 수입/지출 결의를 작성해 보세요." />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                    <th className="py-2 pr-3">날짜</th>
                    <th className="py-2 pr-3">구분</th>
                    <th className="py-2 pr-3">계정과목</th>
                    <th className="py-2 pr-3">사업</th>
                    <th className="py-2 pr-3 min-w-[10rem]">적요</th>
                    <th className="py-2 pr-3 text-right">금액</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.recentEntries.map((entry) => (
                    <tr key={entry.id} className="border-b border-brand-50 last:border-0">
                      <td className="whitespace-nowrap py-2 pr-3 text-brand-700">{formatDate(entry.date)}</td>
                      <td className="whitespace-nowrap py-2 pr-3">
                        <Badge type={entry.type as "INCOME" | "EXPENSE"} />
                      </td>
                      <td className="whitespace-nowrap py-2 pr-3 text-brand-700">{entry.account.name}</td>
                      <td className="whitespace-nowrap py-2 pr-3 text-brand-500">{entry.project?.name ?? "-"}</td>
                      <td className="py-2 pr-3 text-brand-700">
                        <Link href={`/vouchers/${entry.id}`} className="hover:underline">
                          {entry.description}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap py-2 pr-3 text-right font-medium text-brand-900">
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
