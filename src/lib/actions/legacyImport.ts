"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth/session";
import { parseLegacyWorkbook, maskCardNumber } from "@/lib/legacyImport";
import { resolveCounterpartyId } from "@/lib/actions/counterparties";
import type { EntryType } from "@/types";

type Tx = Prisma.TransactionClient;

/** 같은 거래처명이 여러 행에 반복될 때 매번 다시 조회하지 않도록 이번 가져오기 동안만 캐시합니다. */
function createCounterpartyResolver(tx: Tx, organizationId: string) {
  const cache = new Map<string, string | null>();
  return async (name: string | null): Promise<string | null> => {
    const key = (name ?? "").trim();
    if (!cache.has(key)) {
      cache.set(key, await resolveCounterpartyId(tx, organizationId, name));
    }
    return cache.get(key) ?? null;
  };
}

/**
 * 가져오기 중에는 결의서 번호를 매 행마다 COUNT로 다시 세지 않고, (유형, 연도)별로
 * 한 번만 현재까지의 개수를 읽어온 뒤 메모리에서 순서대로 증가시킵니다.
 * 수백 건을 순차 처리할 때 행당 질의를 2개(COUNT + 중복확인)에서 0개로 줄여줍니다.
 */
function createVoucherNoGenerator(tx: Tx, organizationId: string) {
  const seq = new Map<string, number>();
  return async (type: EntryType, date: Date): Promise<string> => {
    const year = date.getFullYear();
    const key = `${type}-${year}`;
    let current = seq.get(key);
    if (current === undefined) {
      const yearStart = new Date(year, 0, 1);
      const yearEnd = new Date(year + 1, 0, 1);
      current = await tx.ledgerEntry.count({
        where: { organizationId, type, date: { gte: yearStart, lt: yearEnd } },
      });
    }
    current += 1;
    seq.set(key, current);
    const prefix = type === "INCOME" ? "INC" : "EXP";
    return `${prefix}-${year}-${String(current).padStart(4, "0")}`;
  };
}

type ImportSummary = {
  accountsCreated: number;
  accountsSkipped: number;
  projectsCreated: number;
  projectsSkipped: number;
  financialCreated: number;
  financialSkipped: number;
  ledgerCreated: number;
  ledgerSkippedDuplicate: number;
  ledgerSkippedTransfer: number;
  ledgerSkippedOther: number;
};

export async function importLegacyWorkbook(formData: FormData) {
  const admin = await requireAdmin();
  const organizationId = admin.organizationId as string;

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("업로드할 처음엑셀회계 파일을 선택하세요.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const parsed = parseLegacyWorkbook(buffer);

  const summary: ImportSummary = {
    accountsCreated: 0,
    accountsSkipped: 0,
    projectsCreated: 0,
    projectsSkipped: 0,
    financialCreated: 0,
    financialSkipped: 0,
    ledgerCreated: 0,
    ledgerSkippedDuplicate: 0,
    ledgerSkippedTransfer: parsed.skippedTransferRows,
    ledgerSkippedOther: 0,
  };

  await prisma.$transaction(
    async (tx) => {
      // 1) 계정과목: 이미 같은 코드가 있으면 건드리지 않습니다 (비파괴적).
      for (const a of parsed.accounts) {
        const existing = await tx.account.findUnique({
          where: { organizationId_code: { organizationId, code: a.code } },
        });
        if (existing) {
          summary.accountsSkipped += 1;
          continue;
        }
        await tx.account.create({
          data: { organizationId, code: a.code, name: a.name, type: a.type },
        });
        summary.accountsCreated += 1;
      }

      // 2) 프로젝트/사업: 이미 같은 코드가 있으면 건드리지 않습니다.
      for (const p of parsed.projects) {
        const existing = await tx.project.findUnique({
          where: { organizationId_code: { organizationId, code: p.code } },
        });
        if (existing) {
          summary.projectsSkipped += 1;
          continue;
        }
        await tx.project.create({
          data: {
            organizationId,
            code: p.code,
            name: p.name,
            description: p.description,
            startDate: p.startDate,
            endDate: p.endDate,
          },
        });
        summary.projectsCreated += 1;
      }

      // 3) 통장/카드: 통장은 계좌번호로, 카드는 카드사+명칭으로 중복을 판단합니다
      //    (카드 전체번호는 저장하지 않으므로 고유 식별자로 쓸 수 없습니다).
      const bankNumberToId = new Map<string, string>();
      const cardNumberToId = new Map<string, string>();

      for (const fa of parsed.financialAccounts) {
        if (fa.kind === "BANK") {
          const existing = await tx.financialAccount.findUnique({
            where: { organizationId_accountNumber: { organizationId, accountNumber: fa.accountNumber } },
          });
          if (existing) {
            bankNumberToId.set(fa.accountNumber, existing.id);
            summary.financialSkipped += 1;
            continue;
          }
          const created = await tx.financialAccount.create({
            data: {
              organizationId,
              type: "BANK",
              name: fa.name,
              bankName: fa.bankName,
              accountNumber: fa.accountNumber,
            },
          });
          bankNumberToId.set(fa.accountNumber, created.id);
          summary.financialCreated += 1;
        } else {
          const existing = await tx.financialAccount.findFirst({
            where: { organizationId, type: "CARD", name: fa.name, cardCompany: fa.cardCompany },
          });
          if (existing) {
            cardNumberToId.set(fa.cardNumberFull, existing.id);
            summary.financialSkipped += 1;
            continue;
          }
          const created = await tx.financialAccount.create({
            data: {
              organizationId,
              type: "CARD",
              name: fa.name,
              cardCompany: fa.cardCompany,
              cardNumberMasked: maskCardNumber(fa.cardNumberFull),
            },
          });
          cardNumberToId.set(fa.cardNumberFull, created.id);
          summary.financialCreated += 1;
        }
      }

      // 코드 → id 조회용 맵 (원장 가져오기에 사용)
      const accountCodeToId = new Map(
        (await tx.account.findMany({ where: { organizationId }, select: { id: true, code: true } })).map((a) => [
          a.code,
          a.id,
        ])
      );
      const projectCodeToId = new Map(
        (
          await tx.project.findMany({
            where: { organizationId, code: { not: null } },
            select: { id: true, code: true },
          })
        ).map((p) => [p.code as string, p.id])
      );

      // 4) 원장: memo의 [처음엑셀회계#N] 마커로 재실행 시 중복 생성을 막습니다.
      const existingKeys = new Set(
        (
          await tx.ledgerEntry.findMany({
            where: { organizationId, memo: { contains: "처음엑셀회계#" } },
            select: { memo: true },
          })
        ).map((e) => e.memo)
      );

      const nextVoucherNo = createVoucherNoGenerator(tx, organizationId);
      const resolveCounterparty = createCounterpartyResolver(tx, organizationId);

      for (const row of parsed.ledgerRows) {
        const memo = `[${row.legacyKey}]`;
        if (existingKeys.has(memo)) {
          summary.ledgerSkippedDuplicate += 1;
          continue;
        }

        const accountId = accountCodeToId.get(row.accountCode);
        if (!accountId) {
          summary.ledgerSkippedOther += 1; // 계정과목을 찾지 못한 행 (정상 데이터라면 발생하지 않음)
          continue;
        }

        const projectId = row.projectCode ? projectCodeToId.get(row.projectCode) ?? null : null;
        const financialAccountId = row.financialAccountKey
          ? bankNumberToId.get(row.financialAccountKey) ?? cardNumberToId.get(row.financialAccountKey) ?? null
          : null;

        const voucherNo = await nextVoucherNo(row.type, row.date);
        const counterpartyId = await resolveCounterparty(row.counterparty);

        await tx.ledgerEntry.create({
          data: {
            organizationId,
            voucherNo,
            type: row.type,
            date: row.date,
            accountId,
            projectId,
            financialAccountId,
            amount: row.amount,
            counterpartyId,
            description: row.description,
            paymentMethod: row.paymentMethod,
            memo,
          },
        });
        summary.ledgerCreated += 1;
      }
    },
    { maxWait: 10_000, timeout: 120_000 }
  );

  revalidatePath("/ledger");
  revalidatePath("/settings/accounts");
  revalidatePath("/projects");
  revalidatePath("/settings/financial-accounts");

  const params = new URLSearchParams(
    Object.entries(summary).map(([k, v]) => [k, String(v)])
  ).toString();
  redirect(`/settings/legacy-import?${params}`);
}
