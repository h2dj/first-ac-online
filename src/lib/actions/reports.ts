import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { resolveFinancialAccountFilterIds } from "@/lib/actions/financialAccounts";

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

export type AccountLine = {
  accountId: string;
  code: string;
  name: string;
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

  const incomeMap = new Map<string, AccountLine>();
  const expenseMap = new Map<string, AccountLine>();

  for (const entry of entries) {
    const map = entry.type === "INCOME" ? incomeMap : expenseMap;
    const entryRow: StatementEntryRow = {
      id: entry.id,
      voucherNo: entry.voucherNo,
      date: entry.date.toISOString(),
      description: entry.description,
      counterpartyName: entry.counterparty?.name ?? null,
      amount: entry.amount,
    };
    const existing = map.get(entry.accountId);
    if (existing) {
      existing.amount += entry.amount;
      existing.entries.push(entryRow);
    } else {
      map.set(entry.accountId, {
        accountId: entry.accountId,
        code: entry.account.code,
        name: entry.account.name,
        amount: entry.amount,
        entries: [entryRow],
      });
    }
  }

  const sortLines = (lines: AccountLine[]) => lines.sort((a, b) => a.code.localeCompare(b.code));

  const incomeLines = sortLines(Array.from(incomeMap.values()));
  const expenseLines = sortLines(Array.from(expenseMap.values()));

  const totalIncome = incomeLines.reduce((sum, l) => sum + l.amount, 0);
  const totalExpense = expenseLines.reduce((sum, l) => sum + l.amount, 0);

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
