import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";

export type StatementFilter = {
  from?: string;
  to?: string;
  projectId?: string;
  counterpartyId?: string;
};

export type AccountLine = {
  accountId: string;
  code: string;
  name: string;
  amount: number;
};

export type Statement = {
  from?: string;
  to?: string;
  projectName?: string;
  counterpartyName?: string;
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

  const entries = await prisma.ledgerEntry.findMany({
    where,
    include: { account: true },
  });

  const incomeMap = new Map<string, AccountLine>();
  const expenseMap = new Map<string, AccountLine>();

  for (const entry of entries) {
    const map = entry.type === "INCOME" ? incomeMap : expenseMap;
    const existing = map.get(entry.accountId);
    if (existing) {
      existing.amount += entry.amount;
    } else {
      map.set(entry.accountId, {
        accountId: entry.accountId,
        code: entry.account.code,
        name: entry.account.name,
        amount: entry.amount,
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

  return {
    from: filter.from,
    to: filter.to,
    projectName,
    counterpartyName,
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
