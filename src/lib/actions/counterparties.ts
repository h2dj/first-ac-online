"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser, requireEditor } from "@/lib/auth/session";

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

/**
 * 거래처 관리 화면용 전체 목록. 원장 기록이 없는(미사용) 거래처도 포함해
 * 이름 변경, 통합, 정리(삭제) 대상을 모두 보여줍니다.
 */
export async function listCounterpartiesForManagement(q?: string) {
  const user = await requireUser();
  const organizationId = user.organizationId ?? "";

  const counterparties = await prisma.counterparty.findMany({
    where: {
      organizationId,
      ...(q ? { name: { contains: q } } : {}),
    },
    orderBy: { name: "asc" },
    include: { _count: { select: { entries: true } } },
  });

  return counterparties.map((cp) => ({
    id: cp.id,
    name: cp.name,
    count: cp._count.entries,
    createdAt: cp.createdAt,
  }));
}

async function requireOwnCounterparty(id: string, organizationId: string) {
  const counterparty = await prisma.counterparty.findUnique({ where: { id } });
  if (!counterparty || counterparty.organizationId !== organizationId) {
    throw new Error("거래처를 찾을 수 없습니다.");
  }
  return counterparty;
}

/** 거래처 이름을 변경합니다. 같은 단체 안에 이미 그 이름을 쓰는 다른 거래처가 있으면 거부합니다. */
export async function renameCounterparty(id: string, formData: FormData) {
  const user = await requireEditor();
  const organizationId = user.organizationId as string;
  await requireOwnCounterparty(id, organizationId);

  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("거래처명을 입력하세요.");

  const existing = await prisma.counterparty.findUnique({
    where: { organizationId_name: { organizationId, name } },
  });
  if (existing && existing.id !== id) {
    throw new Error(`이미 같은 이름("${name}")의 거래처가 있습니다. 중복 거래처라면 통합 기능을 사용하세요.`);
  }

  await prisma.counterparty.update({ where: { id }, data: { name } });
  revalidatePath("/counterparties");
}

/**
 * 같은 거래처가 다른 이름으로 중복 입력된 경우, 선택한 거래처들을 하나로 통합합니다.
 * targetId로 지정한 거래처가 살아남고, 나머지(sourceIds)의 원장 기록을 전부 targetId로
 * 옮긴 뒤 나머지 거래처 레코드는 삭제합니다.
 */
export async function mergeCounterparties(formData: FormData) {
  const user = await requireEditor();
  const organizationId = user.organizationId as string;

  const targetId = String(formData.get("targetId") ?? "").trim();
  const sourceIds = formData.getAll("sourceIds").map(String).filter((id) => id && id !== targetId);

  if (!targetId) throw new Error("통합 후 사용할 거래처를 선택하세요.");
  if (sourceIds.length === 0) throw new Error("통합할 거래처를 2개 이상 선택하세요.");

  await requireOwnCounterparty(targetId, organizationId);
  for (const id of sourceIds) {
    await requireOwnCounterparty(id, organizationId);
  }

  await prisma.$transaction([
    prisma.ledgerEntry.updateMany({
      where: { organizationId, counterpartyId: { in: sourceIds } },
      data: { counterpartyId: targetId },
    }),
    prisma.counterparty.deleteMany({ where: { organizationId, id: { in: sourceIds } } }),
  ]);

  revalidatePath("/counterparties");
}

/** 원장 기록이 하나도 없는(미사용) 거래처만 삭제할 수 있습니다. 기록이 있으면 통합을 쓰도록 안내합니다. */
export async function deleteCounterparty(id: string) {
  const user = await requireEditor();
  const organizationId = user.organizationId as string;
  await requireOwnCounterparty(id, organizationId);

  const entryCount = await prisma.ledgerEntry.count({ where: { organizationId, counterpartyId: id } });
  if (entryCount > 0) {
    throw new Error("원장 기록이 있는 거래처는 삭제할 수 없습니다. 중복 거래처라면 통합 기능을 사용하세요.");
  }

  await prisma.counterparty.delete({ where: { id } });
  revalidatePath("/counterparties");
}
