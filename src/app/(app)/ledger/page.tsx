import Link from "next/link";
import { listLedgerEntries, ledgerTotals, type LedgerFilter } from "@/lib/actions/ledger";
import { listAccounts } from "@/lib/actions/accounts";
import { sortAccountsForDisplay } from "@/lib/accountHierarchy";
import { listProjects } from "@/lib/actions/projects";
import { listFinancialAccounts } from "@/lib/actions/financialAccounts";
import { listCounterparties } from "@/lib/actions/counterparties";
import { getOrganization } from "@/lib/actions/organization";
import { currentFiscalYearStartYear, fiscalYearRange, type FiscalYearConfig } from "@/lib/fiscalYear";
import { requireUser } from "@/lib/auth/session";
import KeyboardShortcuts, { type Shortcut } from "@/components/KeyboardShortcuts";
import { Badge, Card, EmptyState, PageHeader, PrimaryButton, SecondaryButton, StatCard } from "@/components/ui";
import { financialAccountLabel, formatDate, formatWon } from "@/lib/utils";

type SearchParams = {
  type?: string;
  accountId?: string;
  projectId?: string;
  financialAccountId?: string;
  counterpartyId?: string;
  from?: string;
  to?: string;
  q?: string;
  dir?: string;
};

export default async function LedgerPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const user = await requireUser();
  const canEdit = user.role !== "VIEWER";
  const org = await getOrganization();
  const fiscalConfig: FiscalYearConfig = {
    startMonth: org.fiscalYearStartMonth,
    startDay: org.fiscalYearStartDay,
  };

  // from/to 파라미터가 전혀 없는 첫 방문(메뉴 클릭 등)은 당해 회계연도를 기본으로
  // 보여줍니다. 사용자가 날짜 입력을 비워 명시적으로 제출한 경우(전체 기간
  // 조회)는 그 선택을 그대로 존중합니다.
  const hasExplicitDateParams = sp.from !== undefined || sp.to !== undefined;
  const defaultRange = fiscalYearRange(fiscalConfig, currentFiscalYearStartYear(fiscalConfig));
  const effectiveFrom = hasExplicitDateParams ? sp.from || undefined : defaultRange.from;
  const effectiveTo = hasExplicitDateParams ? sp.to || undefined : defaultRange.to;

  const dateDir = sp.dir === "asc" ? "asc" : "desc";

  const filter: LedgerFilter = {
    type: sp.type === "INCOME" || sp.type === "EXPENSE" ? sp.type : undefined,
    accountId: sp.accountId || undefined,
    projectId: sp.projectId || undefined,
    financialAccountId: sp.financialAccountId || undefined,
    counterpartyId: sp.counterpartyId || undefined,
    from: effectiveFrom,
    to: effectiveTo,
    q: sp.q || undefined,
    dateDir,
  };

  const [entries, totals, accounts, projects, financialAccounts, counterparties] = await Promise.all([
    listLedgerEntries(filter),
    ledgerTotals(filter),
    listAccounts(),
    listProjects(),
    listFinancialAccounts(),
    listCounterparties(),
  ]);

  const sortedAccounts = sortAccountsForDisplay(accounts);

  // 현재 적용된 필터/정렬을 담은 쿼리 파라미터. 엑셀 다운로드와, 결의서를 열람/수정한
  // 뒤 "목록으로" 돌아올 때 그대로 복원하는 returnTo 링크에 함께 씁니다.
  const currentParams = new URLSearchParams();
  if (filter.type) currentParams.set("type", filter.type);
  if (filter.accountId) currentParams.set("accountId", filter.accountId);
  if (filter.projectId) currentParams.set("projectId", filter.projectId);
  if (filter.financialAccountId) currentParams.set("financialAccountId", filter.financialAccountId);
  if (filter.counterpartyId) currentParams.set("counterpartyId", filter.counterpartyId);
  if (filter.from) currentParams.set("from", filter.from);
  if (filter.to) currentParams.set("to", filter.to);
  if (filter.q) currentParams.set("q", filter.q);
  if (dateDir === "asc") currentParams.set("dir", "asc");

  const exportHref = `/api/export/ledger${currentParams.toString() ? `?${currentParams}` : ""}`;
  const returnTo = encodeURIComponent(`/ledger${currentParams.toString() ? `?${currentParams}` : ""}`);

  const dateSortParams = new URLSearchParams(currentParams);
  dateSortParams.set("dir", dateDir === "asc" ? "desc" : "asc");
  const dateSortHref = `/ledger?${dateSortParams.toString()}`;

  const shortcuts: Shortcut[] = [{ key: "/", type: "focus", targetId: "ledger-search-q" }];

  return (
    <div>
      <KeyboardShortcuts shortcuts={shortcuts} />
      <PageHeader
        title="원장"
        description="모든 수입/지출 결의 내역을 확인하고 검색할 수 있습니다."
        action={
          <div className="flex flex-wrap gap-2">
            <a
              href={exportHref}
              className="inline-flex items-center justify-center rounded-md border border-brand-200 bg-white px-4 py-2 text-sm font-semibold text-brand-800 shadow-sm transition-colors hover:bg-brand-50"
            >
              엑셀 다운로드
            </a>
            {canEdit && (
              <>
                <SecondaryButton href="/ledger/import">은행거래 가져오기</SecondaryButton>
                <SecondaryButton href="/vouchers/income/new">+ 수입 결의</SecondaryButton>
                <PrimaryButton href="/vouchers/expense/new">+ 지출 결의</PrimaryButton>
              </>
            )}
          </div>
        }
      />

      <p className="mb-2 text-xs text-brand-400">
        기준 기간: {effectiveFrom || effectiveTo ? `${effectiveFrom ? formatDate(effectiveFrom) : "처음"} ~ ${effectiveTo ? formatDate(effectiveTo) : "현재"}` : "전체 기간"}
      </p>
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="검색 결과 수입 합계" value={formatWon(totals.totalIncome)} tone="positive" />
        <StatCard label="검색 결과 지출 합계" value={formatWon(totals.totalExpense)} tone="negative" />
        <StatCard
          label="차액"
          value={formatWon(totals.balance)}
          tone={totals.balance >= 0 ? "positive" : "negative"}
          hint={`총 ${totals.count}건`}
        />
      </div>

      <Card className="mb-6">
        <form method="GET" className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {dateDir === "asc" && <input type="hidden" name="dir" value="asc" />}
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-600">구분</span>
            <select name="type" defaultValue={sp.type ?? ""} className="input">
              <option value="">전체</option>
              <option value="INCOME">수입</option>
              <option value="EXPENSE">지출</option>
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-600">계정과목</span>
            <select name="accountId" defaultValue={sp.accountId ?? ""} className="input">
              <option value="">전체</option>
              {sortedAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {"　".repeat(a.depth)}[{a.code}] {a.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-600">사업</span>
            <select name="projectId" defaultValue={sp.projectId ?? ""} className="input">
              <option value="">전체</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-600">통장/카드</span>
            <select name="financialAccountId" defaultValue={sp.financialAccountId ?? ""} className="input">
              <option value="">전체</option>
              {financialAccounts.map((fa) => (
                <option key={fa.id} value={fa.id}>
                  {financialAccountLabel(fa)}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-600">거래처</span>
            <select name="counterpartyId" defaultValue={sp.counterpartyId ?? ""} className="input">
              <option value="">전체</option>
              {counterparties.map((cp) => (
                <option key={cp.id} value={cp.id}>
                  {cp.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-600">시작일</span>
            <input type="date" name="from" defaultValue={effectiveFrom ?? ""} className="input" />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-600">종료일</span>
            <input type="date" name="to" defaultValue={effectiveTo ?? ""} className="input" />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-600">검색어</span>
            <input
              id="ledger-search-q"
              type="text"
              name="q"
              defaultValue={sp.q ?? ""}
              placeholder="적요, 거래처, 결의서번호"
              className="input"
            />
          </label>

          <div className="flex items-end gap-2 sm:col-span-3 lg:col-span-6">
            <PrimaryButton type="submit">검색</PrimaryButton>
            <SecondaryButton href="/ledger">초기화</SecondaryButton>
          </div>
        </form>
      </Card>

      <Card>
        {entries.length === 0 ? (
          <EmptyState message="조건에 맞는 원장 내역이 없습니다." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                  <th className="py-2 pr-3">
                    <Link href={dateSortHref} className="inline-flex items-center gap-0.5 hover:text-brand-700">
                      날짜
                      <span className="text-[10px]">{dateDir === "asc" ? "▲" : "▼"}</span>
                    </Link>
                  </th>
                  <th className="py-2 pr-3">결의서번호</th>
                  <th className="py-2 pr-3">구분</th>
                  <th className="py-2 pr-3">계정과목</th>
                  <th className="py-2 pr-3">사업</th>
                  <th className="py-2 pr-3">통장/카드</th>
                  <th className="py-2 pr-3 min-w-[10rem]">적요</th>
                  <th className="py-2 pr-3">거래처</th>
                  <th className="py-2 pr-3 text-right">금액</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="border-b border-brand-50 last:border-0 hover:bg-brand-50/40">
                    <td className="py-2 pr-3 whitespace-nowrap text-brand-700">{formatDate(entry.date)}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">
                      <Link
                        href={`/vouchers/${entry.id}?returnTo=${returnTo}`}
                        className="font-mono text-xs text-brand-600 hover:underline"
                      >
                        {entry.voucherNo}
                      </Link>
                    </td>
                    <td className="py-2 pr-3">
                      <Badge type={entry.type as "INCOME" | "EXPENSE"} />
                    </td>
                    <td className="py-2 pr-3 whitespace-nowrap text-brand-700">{entry.account.name}</td>
                    <td className="py-2 pr-3 whitespace-nowrap text-brand-500">{entry.project?.name ?? "-"}</td>
                    <td className="py-2 pr-3 whitespace-nowrap text-brand-500">
                      {entry.financialAccount ? financialAccountLabel(entry.financialAccount) : "-"}
                    </td>
                    <td className="py-2 pr-3 text-brand-700">{entry.description}</td>
                    <td className="py-2 pr-3 whitespace-nowrap text-brand-500">{entry.counterparty?.name ?? "-"}</td>
                    <td className="py-2 pr-3 whitespace-nowrap text-right font-medium text-brand-900">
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
  );
}
