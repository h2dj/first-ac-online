"use server";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { resolveFinancialAccountFilterIds } from "@/lib/actions/financialAccounts";
import { listLedgerEntries } from "@/lib/actions/ledger";
import { sortAccountsForDisplay } from "@/lib/accountHierarchy";
import { fiscalMonthsOfYear, type FiscalYearConfig } from "@/lib/fiscalYear";
import type { AccountType } from "@/types";

export type StatementFilter = {
  from?: string;
  to?: string;
  projectId?: string;
  counterpartyId?: string;
  financialAccountId?: string;
};

export type StatementEntryRow = {
  id: string;
  voucherNo: string;
  date: string;
  description: string;
  counterpartyName: string | null;
  amount: number;
};

/**
 * 결산서 한 줄. 관(수입/지출)-항-목-세목 계층을 그대로 반영합니다.
 * hasChildren이 true인 행은 "소계" 행으로, amount와 entries에 하위 전체(자신에게
 * 직접 연결된 내역 포함)가 합산되어 있습니다.
 */
export type AccountLine = {
  accountId: string;
  code: string;
  name: string;
  level: string;
  depth: number;
  hasChildren: boolean;
  amount: number;
  entries: StatementEntryRow[];
};

export type Statement = {
  from?: string;
  to?: string;
  projectName?: string;
  counterpartyName?: string;
  financialAccountName?: string;
  incomeLines: AccountLine[];
  expenseLines: AccountLine[];
  totalIncome: number;
  totalExpense: number;
  balance: number;
};

/** 기간/사업 조건에 따른 수지계산서(결산서)를 생성합니다. */
export async function buildStatement(filter: StatementFilter): Promise<Statement> {
  const user = await requireUser();
  const organizationId = user.organizationId ?? "";

  const where: Record<string, unknown> = { organizationId };

  if (filter.from || filter.to) {
    const dateFilter: { gte?: Date; lte?: Date } = {};
    if (filter.from) dateFilter.gte = new Date(filter.from);
    if (filter.to) {
      const to = new Date(filter.to);
      to.setHours(23, 59, 59, 999);
      dateFilter.lte = to;
    }
    where.date = dateFilter;
  }

  if (filter.projectId) where.projectId = filter.projectId;
  if (filter.counterpartyId) where.counterpartyId = filter.counterpartyId;
  if (filter.financialAccountId) {
    // 통장을 선택하면, 그 통장에 연결된 체크카드로 쓴 지출도 함께 집계합니다.
    const ids = await resolveFinancialAccountFilterIds(organizationId, filter.financialAccountId);
    where.financialAccountId = ids.length > 1 ? { in: ids } : filter.financialAccountId;
  }

  const entries = await prisma.ledgerEntry.findMany({
    where,
    include: { account: true, counterparty: true },
    orderBy: [{ date: "asc" }],
  });

  // 계정과목에 직접 연결된 내역을 모읍니다 (관-항-목-세목 중 어느 레벨이든 가능).
  const ownEntriesByAccountId = new Map<string, StatementEntryRow[]>();
  for (const entry of entries) {
    const entryRow: StatementEntryRow = {
      id: entry.id,
      voucherNo: entry.voucherNo,
      date: entry.date.toISOString(),
      description: entry.description,
      counterpartyName: entry.counterparty?.name ?? null,
      amount: entry.amount,
    };
    const list = ownEntriesByAccountId.get(entry.accountId) ?? [];
    list.push(entryRow);
    ownEntriesByAccountId.set(entry.accountId, list);
  }

  const allAccounts = await prisma.account.findMany({ where: { organizationId } });
  const accountById = new Map(allAccounts.map((a) => [a.id, a]));

  /** 거래가 있는 계정과목 + 그 모든 상위 계정과목(소계 표시를 위해)의 id 집합을 만듭니다. */
  function collectIncludedIds(type: AccountType): Set<string> {
    const included = new Set<string>();
    for (const entry of entries) {
      if (entry.type !== type) continue;
      let cur: string | null = entry.accountId;
      while (cur && !included.has(cur)) {
        included.add(cur);
        cur = accountById.get(cur)?.parentId ?? null;
      }
    }
    return included;
  }

  /** 특정 계정과목의 id와 그 하위 전체(자손)의 id를 모읍니다. */
  function subtreeIds(relevant: { id: string; parentId: string | null }[], rootId: string): string[] {
    const childIds = relevant.filter((a) => a.parentId === rootId).map((a) => a.id);
    return [rootId, ...childIds.flatMap((id) => subtreeIds(relevant, id))];
  }

  function buildLines(type: AccountType): AccountLine[] {
    const includedIds = collectIncludedIds(type);
    if (includedIds.size === 0) return [];

    const relevant = allAccounts.filter((a) => a.type === type && includedIds.has(a.id));
    const childParentIds = new Set(relevant.map((a) => a.parentId).filter((id): id is string => !!id));
    const ordered = sortAccountsForDisplay(relevant);

    return ordered.map((a) => {
      const subtreeEntries = subtreeIds(relevant, a.id)
        .flatMap((id) => ownEntriesByAccountId.get(id) ?? [])
        .sort((x, y) => x.date.localeCompare(y.date));
      return {
        accountId: a.id,
        code: a.code,
        name: a.name,
        level: a.level,
        depth: a.depth,
        hasChildren: childParentIds.has(a.id),
        amount: subtreeEntries.reduce((sum, e) => sum + e.amount, 0),
        entries: subtreeEntries,
      };
    });
  }

  const incomeLines = buildLines("INCOME");
  const expenseLines = buildLines("EXPENSE");

  const totalIncome = entries.filter((e) => e.type === "INCOME").reduce((sum, e) => sum + e.amount, 0);
  const totalExpense = entries.filter((e) => e.type === "EXPENSE").reduce((sum, e) => sum + e.amount, 0);

  let projectName: string | undefined;
  if (filter.projectId) {
    const project = await prisma.project.findUnique({ where: { id: filter.projectId } });
    if (project && project.organizationId === organizationId) projectName = project.name;
  }

  let counterpartyName: string | undefined;
  if (filter.counterpartyId) {
    const counterparty = await prisma.counterparty.findUnique({ where: { id: filter.counterpartyId } });
    if (counterparty && counterparty.organizationId === organizationId) counterpartyName = counterparty.name;
  }

  let financialAccountName: string | undefined;
  if (filter.financialAccountId) {
    const financialAccount = await prisma.financialAccount.findUnique({ where: { id: filter.financialAccountId } });
    if (financialAccount && financialAccount.organizationId === organizationId) financialAccountName = financialAccount.name;
  }

  return {
    from: filter.from,
    to: filter.to,
    projectName,
    counterpartyName,
    financialAccountName,
    incomeLines,
    expenseLines,
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
  };
}

/** 대시보드용 이번 회계연도 요약 */
export async function getDashboardSummary() {
  const user = await requireUser();
  const organizationId = user.organizationId ?? "";

  const now = new Date();
  const yearStart = new Date(now.getFullYear(), 0, 1);
  const yearEnd = new Date(now.getFullYear() + 1, 0, 1);

  const [incomeAgg, expenseAgg, projectCount, recentEntries] = await Promise.all([
    prisma.ledgerEntry.aggregate({
      where: { organizationId, type: "INCOME", date: { gte: yearStart, lt: yearEnd } },
      _sum: { amount: true },
    }),
    prisma.ledgerEntry.aggregate({
      where: { organizationId, type: "EXPENSE", date: { gte: yearStart, lt: yearEnd } },
      _sum: { amount: true },
    }),
    prisma.project.count({ where: { organizationId, status: "ACTIVE" } }),
    prisma.ledgerEntry.findMany({
      where: { organizationId },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 8,
      include: { account: true, project: true },
    }),
  ]);

  return {
    year: now.getFullYear(),
    totalIncome: incomeAgg._sum.amount ?? 0,
    totalExpense: expenseAgg._sum.amount ?? 0,
    activeProjects: projectCount,
    recentEntries,
  };
}

/** 거래처별 현황 팝업에서 쓰는, 해당 거래처만으로 필터링한 결산서. */
export async function getCounterpartyStatement(counterpartyId: string): Promise<Statement> {
  return buildStatement({ counterpartyId });
}

export type CounterpartyLedgerRow = {
  id: string;
  date: string;
  voucherNo: string;
  accountName: string;
  description: string;
  amount: number;
};

/** 거래처별 현황 팝업에서 쓰는, 해당 거래처 + 수입/지출 구분으로 필터링한 원장 내역. */
export async function getCounterpartyLedgerEntries(
  counterpartyId: string,
  type: "INCOME" | "EXPENSE"
): Promise<CounterpartyLedgerRow[]> {
  const entries = await listLedgerEntries({ counterpartyId, type });
  return entries.map((e) => ({
    id: e.id,
    date: e.date.toISOString(),
    voucherNo: e.voucherNo,
    accountName: e.account.name,
    description: e.description,
    amount: e.amount,
  }));
}

export type MonthlyFlowFilter = {
  fiscalYearStartYear: number;
  fiscalConfig: FiscalYearConfig;
  projectId?: string;
  counterpartyId?: string;
  financialAccountId?: string;
};

export type MonthlyFlowRow = {
  calendarMonth: number;
  from: string;
  to: string;
  totalIncome: number;
  totalExpense: number;
};

/** 회계연도 한 해(12개월)의 달별 수입/지출 합계 흐름. */
export async function getMonthlyFlow(filter: MonthlyFlowFilter): Promise<MonthlyFlowRow[]> {
  const user = await requireUser();
  const organizationId = user.organizationId ?? "";

  const months = fiscalMonthsOfYear(filter.fiscalConfig, filter.fiscalYearStartYear);

  const where: Record<string, unknown> = {
    organizationId,
    date: { gte: new Date(months[0].from), lt: new Date(new Date(months[11].to).getTime() + 24 * 60 * 60 * 1000) },
  };
  if (filter.projectId) where.projectId = filter.projectId;
  if (filter.counterpartyId) where.counterpartyId = filter.counterpartyId;
  if (filter.financialAccountId) {
    const ids = await resolveFinancialAccountFilterIds(organizationId, filter.financialAccountId);
    where.financialAccountId = ids.length > 1 ? { in: ids } : filter.financialAccountId;
  }

  const entries = await prisma.ledgerEntry.findMany({
    where,
    select: { type: true, amount: true, date: true },
  });

  return months.map((m) => {
    const from = new Date(m.from);
    const to = new Date(m.to);
    to.setHours(23, 59, 59, 999);
    const inRange = entries.filter((e) => e.date >= from && e.date <= to);
    return {
      calendarMonth: m.calendarMonth,
      from: m.from,
      to: m.to,
      totalIncome: inRange.filter((e) => e.type === "INCOME").reduce((sum, e) => sum + e.amount, 0),
      totalExpense: inRange.filter((e) => e.type === "EXPENSE").reduce((sum, e) => sum + e.amount, 0),
    };
  });
}
