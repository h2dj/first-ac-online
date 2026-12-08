import Link from "next/link";
import { buildStatement } from "@/lib/actions/reports";
import { listProjects } from "@/lib/actions/projects";
import { listCounterparties } from "@/lib/actions/counterparties";
import { listFinancialAccounts } from "@/lib/actions/financialAccounts";
import { getOrganization } from "@/lib/actions/organization";
import { Card, PageHeader, PrimaryButton, StatCard } from "@/components/ui";
import PrintButton from "@/components/PrintButton";
import StatementSections from "@/components/StatementSections";
import { financialAccountLabel, formatDate, formatWon } from "@/lib/utils";
import {
  currentFiscalYearStartYear,
  fiscalHalfRange,
  fiscalQuarterRange,
  fiscalYearRange,
  type FiscalYearConfig,
} from "@/lib/fiscalYear";

type SearchParams = {
  from?: string;
  to?: string;
  projectId?: string;
  counterpartyId?: string;
  financialAccountId?: string;
};

/** "올해/작년/분기/반기" 간편 기간 선택지를 회계연도(시작월/일) 기준으로 계산합니다. */
function buildQuickPeriods(config: FiscalYearConfig, currentFYStartYear: number): { label: string; from: string; to: string }[] {
  return [
    { label: "올해", ...fiscalYearRange(config, currentFYStartYear) },
    { label: "작년", ...fiscalYearRange(config, currentFYStartYear - 1) },
    { label: "1분기", ...fiscalQuarterRange(config, currentFYStartYear, 1) },
    { label: "2분기", ...fiscalQuarterRange(config, currentFYStartYear, 2) },
    { label: "3분기", ...fiscalQuarterRange(config, currentFYStartYear, 3) },
    { label: "4분기", ...fiscalQuarterRange(config, currentFYStartYear, 4) },
    { label: "상반기", ...fiscalHalfRange(config, currentFYStartYear, 1) },
    { label: "하반기", ...fiscalHalfRange(config, currentFYStartYear, 2) },
  ];
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const org = await getOrganization();

  const fiscalConfig: FiscalYearConfig = {
    startMonth: org.fiscalYearStartMonth,
    startDay: org.fiscalYearStartDay,
  };
  const currentFYStartYear = currentFiscalYearStartYear(fiscalConfig);

  // from/to 파라미터 자체가 없는 첫 방문(즐겨찾기, 메뉴 클릭 등)이면 기본값으로
  // 이번 회계연도를 보여줍니다. 사용자가 날짜 입력을 비워서 명시적으로 제출한
  // 경우(전체 기간 조회)에는 그 선택을 그대로 존중합니다.
  const hasExplicitDateParams = sp.from !== undefined || sp.to !== undefined;
  const defaultRange = fiscalYearRange(fiscalConfig, currentFYStartYear);
  const effectiveFrom = hasExplicitDateParams ? sp.from || undefined : defaultRange.from;
  const effectiveTo = hasExplicitDateParams ? sp.to || undefined : defaultRange.to;

  const [statement, projects, counterparties, financialAccounts] = await Promise.all([
    buildStatement({
      from: effectiveFrom,
      to: effectiveTo,
      projectId: sp.projectId || undefined,
      counterpartyId: sp.counterpartyId || undefined,
      financialAccountId: sp.financialAccountId || undefined,
    }),
    listProjects(),
    listCounterparties(),
    listFinancialAccounts(),
  ]);
  const activeFinancialAccounts = financialAccounts.filter((fa) => fa.isActive);

  const quickPeriods = buildQuickPeriods(fiscalConfig, currentFYStartYear).map((period) => {
    const params = new URLSearchParams();
    params.set("from", period.from);
    params.set("to", period.to);
    if (sp.projectId) params.set("projectId", sp.projectId);
    if (sp.counterpartyId) params.set("counterpartyId", sp.counterpartyId);
    if (sp.financialAccountId) params.set("financialAccountId", sp.financialAccountId);
    return {
      ...period,
      href: `/reports?${params.toString()}`,
      active: effectiveFrom === period.from && effectiveTo === period.to,
    };
  });

  const periodLabel =
    statement.from || statement.to
      ? `${statement.from ? formatDate(statement.from) : "처음"} ~ ${statement.to ? formatDate(statement.to) : "현재"}`
      : "전체 기간";

  const exportParams = new URLSearchParams();
  if (effectiveFrom) exportParams.set("from", effectiveFrom);
  if (effectiveTo) exportParams.set("to", effectiveTo);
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
        <div className="mb-4 flex flex-wrap gap-1.5">
          {quickPeriods.map((period) => (
            <Link
              key={period.label}
              href={period.href}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                period.active
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "border-brand-200 text-brand-700 hover:bg-brand-50"
              }`}
            >
              {period.label}
            </Link>
          ))}
        </div>
        <form method="GET" className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-600">시작일</span>
            <input type="date" name="from" defaultValue={effectiveFrom ?? ""} className="input" />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-600">종료일</span>
            <input type="date" name="to" defaultValue={effectiveTo ?? ""} className="input" />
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

      <div className="no-print mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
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

        <StatementSections
          incomeLines={statement.incomeLines}
          expenseLines={statement.expenseLines}
          totalIncome={statement.totalIncome}
          totalExpense={statement.totalExpense}
        />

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
