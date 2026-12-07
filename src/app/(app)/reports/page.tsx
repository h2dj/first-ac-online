import { buildStatement } from "@/lib/actions/reports";
import { listProjects } from "@/lib/actions/projects";
import { listCounterparties } from "@/lib/actions/counterparties";
import { listFinancialAccounts } from "@/lib/actions/financialAccounts";
import { getOrganization } from "@/lib/actions/organization";
import { Card, PageHeader, PrimaryButton, StatCard } from "@/components/ui";
import PrintButton from "@/components/PrintButton";
import { financialAccountLabel, formatDate, formatWon } from "@/lib/utils";

type SearchParams = {
  from?: string;
  to?: string;
  projectId?: string;
  counterpartyId?: string;
  financialAccountId?: string;
};

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const [statement, projects, counterparties, financialAccounts, org] = await Promise.all([
    buildStatement({
      from: sp.from || undefined,
      to: sp.to || undefined,
      projectId: sp.projectId || undefined,
      counterpartyId: sp.counterpartyId || undefined,
      financialAccountId: sp.financialAccountId || undefined,
    }),
    listProjects(),
    listCounterparties(),
    listFinancialAccounts(),
    getOrganization(),
  ]);
  const activeFinancialAccounts = financialAccounts.filter((fa) => fa.isActive);

  const periodLabel =
    statement.from || statement.to
      ? `${statement.from ? formatDate(statement.from) : "처음"} ~ ${statement.to ? formatDate(statement.to) : "현재"}`
      : "전체 기간";

  const exportParams = new URLSearchParams();
  if (sp.from) exportParams.set("from", sp.from);
  if (sp.to) exportParams.set("to", sp.to);
  if (sp.projectId) exportParams.set("projectId", sp.projectId);
  if (sp.counterpartyId) exportParams.set("counterpartyId", sp.counterpartyId);
  if (sp.financialAccountId) exportParams.set("financialAccountId", sp.financialAccountId);
  const exportHref = `/api/export/statement${exportParams.toString() ? `?${exportParams}` : ""}`;

  return (
    <div>
      <PageHeader
        title="결산서 (수지계산서)"
        description="기간과 사업 조건에 따라 수입·지출 결산서를 생성합니다."
        action={
          <div className="no-print flex gap-2">
            <a
              href={exportHref}
              className="inline-flex items-center justify-center rounded-md border border-brand-200 bg-white px-4 py-2 text-sm font-semibold text-brand-800 shadow-sm transition-colors hover:bg-brand-50"
            >
              엑셀 다운로드
            </a>
            <PrintButton label="결산서 인쇄" />
          </div>
        }
      />

      <Card className="no-print mb-6">
        <form method="GET" className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-600">시작일</span>
            <input type="date" name="from" defaultValue={sp.from ?? ""} className="input" />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-600">종료일</span>
            <input type="date" name="to" defaultValue={sp.to ?? ""} className="input" />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-600">사업</span>
            <select name="projectId" defaultValue={sp.projectId ?? ""} className="input">
              <option value="">전체 사업</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-600">거래처</span>
            <select name="counterpartyId" defaultValue={sp.counterpartyId ?? ""} className="input">
              <option value="">전체 거래처</option>
              {counterparties.map((cp) => (
                <option key={cp.id} value={cp.id}>
                  {cp.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-600">통장/카드</span>
            <select name="financialAccountId" defaultValue={sp.financialAccountId ?? ""} className="input">
              <option value="">전체</option>
              {activeFinancialAccounts.map((fa) => (
                <option key={fa.id} value={fa.id}>
                  {financialAccountLabel(fa)}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <PrimaryButton type="submit">결산서 생성</PrimaryButton>
          </div>
        </form>
      </Card>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="수입 합계" value={formatWon(statement.totalIncome)} tone="positive" />
        <StatCard label="지출 합계" value={formatWon(statement.totalExpense)} tone="negative" />
        <StatCard
          label="수지 차액"
          value={formatWon(statement.balance)}
          tone={statement.balance >= 0 ? "positive" : "negative"}
        />
      </div>

      <Card className="print-area mx-auto max-w-3xl">
        <div className="mb-6 border-b border-brand-100 pb-4 text-center">
          <p className="text-sm text-brand-500">{org.name}</p>
          <h2 className="mt-1 text-2xl font-bold tracking-wide text-brand-900">수지계산서</h2>
          <p className="mt-1 text-xs text-brand-400">
            대상 기간: {periodLabel}
            {statement.projectName ? ` · 사업: ${statement.projectName}` : ""}
            {statement.counterpartyName ? ` · 거래처: ${statement.counterpartyName}` : ""}
            {statement.financialAccountName ? ` · 통장/카드: ${statement.financialAccountName}` : ""}
          </p>
        </div>

        <StatementSection title="Ⅰ. 수입" lines={statement.incomeLines} total={statement.totalIncome} />
        <StatementSection title="Ⅱ. 지출" lines={statement.expenseLines} total={statement.totalExpense} />

        <div className="mt-6 flex items-center justify-between rounded-lg bg-brand-50 px-4 py-3">
          <span className="text-sm font-semibold text-brand-800">수지 차액 (수입 - 지출)</span>
          <span className={`text-lg font-bold ${statement.balance >= 0 ? "text-brand-700" : "text-rose-600"}`}>
            {formatWon(statement.balance)}
          </span>
        </div>
      </Card>
    </div>
  );
}

function StatementSection({
  title,
  lines,
  total,
}: {
  title: string;
  lines: { accountId: string; code: string; name: string; amount: number }[];
  total: number;
}) {
  return (
    <div className="mb-6">
      <h3 className="mb-2 text-sm font-bold text-brand-900">{title}</h3>
      {lines.length === 0 ? (
        <p className="rounded-md border border-dashed border-brand-200 px-3 py-4 text-center text-xs text-brand-400">
          해당 기간의 내역이 없습니다.
        </p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
              <th className="py-1.5 pr-3">계정과목</th>
              <th className="py-1.5 pr-3 text-right">금액</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.accountId} className="border-b border-brand-50 last:border-0">
                <td className="py-1.5 pr-3 text-brand-700">
                  [{line.code}] {line.name}
                </td>
                <td className="py-1.5 pr-3 text-right text-brand-900">{formatWon(line.amount)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-brand-200">
              <td className="py-2 pr-3 text-sm font-semibold text-brand-900">소계</td>
              <td className="py-2 pr-3 text-right text-sm font-bold text-brand-900">{formatWon(total)}</td>
            </tr>
          </tfoot>
        </table>
      )}
    </div>
  );
}
