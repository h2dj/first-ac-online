"use server";

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";

type Db = typeof prisma | Prisma.TransactionClient;

/**
 * 입력한 거래처 이름으로 레코드를 찾거나 없으면 새로 만들어 id를 돌려줍니다.
 * 이름이 비어 있으면(공백만 있어도) null을 돌려줍니다. 원장 작성/가져오기에서
 * 자유 입력한 거래처명을 단체별로 하나의 거래처 객체로 모으는 데 씁니다.
 */
export async function resolveCounterpartyId(
  client: Db,
  organizationId: string,
  name: string | null | undefined
): Promise<string | null> {
  const trimmed = (name ?? "").trim();
  if (!trimmed) return null;

  const existing = await client.counterparty.findUnique({
    where: { organizationId_name: { organizationId, name: trimmed } },
  });
  if (existing) return existing.id;

  const created = await client.counterparty.create({ data: { organizationId, name: trimmed } });
  return created.id;
}

/** 필터 드롭다운 등에 쓰는 거래처 목록 (이름순). */
export async function listCounterparties() {
  const user = await requireUser();
  return prisma.counterparty.findMany({
    where: { organizationId: user.organizationId ?? "" },
    orderBy: { name: "asc" },
  });
}

/** 거래처별 원장 건수와 수입/지출 합계. 원장 기록이 하나라도 있는 거래처만 돌려줍니다. */
export async function counterpartyTotals() {
  const user = await requireUser();
  const organizationId = user.organizationId ?? "";

  const counterparties = await prisma.counterparty.findMany({
    where: { organizationId },
    orderBy: { name: "asc" },
  });

  const totals = await Promise.all(
    counterparties.map(async (cp) => {
      const [incomeAgg, expenseAgg] = await Promise.all([
        prisma.ledgerEntry.aggregate({
          where: { organizationId, counterpartyId: cp.id, type: "INCOME" },
          _sum: { amount: true },
          _count: true,
        }),
        prisma.ledgerEntry.aggregate({
          where: { organizationId, counterpartyId: cp.id, type: "EXPENSE" },
          _sum: { amount: true },
          _count: true,
        }),
      ]);
      return {
        id: cp.id,
        name: cp.name,
        count: incomeAgg._count + expenseAgg._count,
        incomeTotal: incomeAgg._sum.amount ?? 0,
        expenseTotal: expenseAgg._sum.amount ?? 0,
      };
    })
  );

  return totals.filter((t) => t.count > 0).sort((a, b) => b.count - a.count);
}
