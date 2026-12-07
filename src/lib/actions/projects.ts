"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProjectStatus } from "@/types";
import { requireUser } from "@/lib/auth/session";

export async function listProjects() {
  const user = await requireUser();

  return prisma.project.findMany({
    where: { organizationId: user.organizationId ?? "" },
    include: { yearBudgets: true },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });
}

export async function getProject(id: string) {
  const user = await requireUser();
  const project = await prisma.project.findUnique({
    where: { id },
    include: { yearBudgets: { orderBy: { year: "asc" } } },
  });
  if (!project || project.organizationId !== user.organizationId) return null;
  return project;
}

function emptyToNull(value: FormDataEntryValue | null): string | null {
  const str = String(value ?? "").trim();
  return str === "" ? null : str;
}

/** "연도별 예산" 입력 필드(budgetYear[] / budgetAmount[] 병렬 배열)를 파싱합니다. 같은 연도가 중복되면 마지막 값이 적용됩니다. */
function parseYearBudgets(formData: FormData): { year: number; budget: number }[] {
  const years = formData.getAll("budgetYear");
  const amounts = formData.getAll("budgetAmount");
  const byYear = new Map<number, number>();

  for (let i = 0; i < years.length; i++) {
    const year = Number(String(years[i]).trim());
    const amountRaw = String(amounts[i] ?? "").replace(/,/g, "").trim();
    if (!Number.isInteger(year) || year < 1900 || year > 2999) continue;
    if (amountRaw === "") continue;
    const budget = Number(amountRaw);
    if (!Number.isFinite(budget) || budget < 0) continue;
    byYear.set(year, Math.round(budget));
  }

  return [...byYear.entries()].map(([year, budget]) => ({ year, budget }));
}

export async function createProject(formData: FormData) {
  const user = await requireUser();

  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("사업명은 필수입니다.");

  const startDateRaw = String(formData.get("startDate") ?? "").trim();
  const endDateRaw = String(formData.get("endDate") ?? "").trim();
  const yearBudgets = parseYearBudgets(formData);

  await prisma.project.create({
    data: {
      organizationId: user.organizationId as string,
      name,
      code: emptyToNull(formData.get("code")),
      description: emptyToNull(formData.get("description")),
      managerName: emptyToNull(formData.get("managerName")),
      startDate: startDateRaw ? new Date(startDateRaw) : null,
      endDate: endDateRaw ? new Date(endDateRaw) : null,
      status: (String(formData.get("status") ?? "ACTIVE") as ProjectStatus),
      yearBudgets: { create: yearBudgets },
    },
  });

  revalidatePath("/projects");
  redirect("/projects");
}

async function requireOwnProject(id: string, organizationId: string | null) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project || project.organizationId !== organizationId) {
    throw new Error("사업을 찾을 수 없습니다.");
  }
  return project;
}

export async function updateProject(id: string, formData: FormData) {
  const user = await requireUser();
  await requireOwnProject(id, user.organizationId);

  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("사업명은 필수입니다.");

  const startDateRaw = String(formData.get("startDate") ?? "").trim();
  const endDateRaw = String(formData.get("endDate") ?? "").trim();
  const yearBudgets = parseYearBudgets(formData);

  await prisma.$transaction([
    prisma.projectYearBudget.deleteMany({ where: { projectId: id } }),
    prisma.project.update({
      where: { id },
      data: {
        name,
        code: emptyToNull(formData.get("code")),
        description: emptyToNull(formData.get("description")),
        managerName: emptyToNull(formData.get("managerName")),
        startDate: startDateRaw ? new Date(startDateRaw) : null,
        endDate: endDateRaw ? new Date(endDateRaw) : null,
        status: (String(formData.get("status") ?? "ACTIVE") as ProjectStatus),
        yearBudgets: { create: yearBudgets },
      },
    }),
  ]);

  revalidatePath("/projects");
  revalidatePath(`/projects/${id}`);
  redirect(`/projects/${id}`);
}

export async function deleteProject(id: string) {
  const user = await requireUser();
  await requireOwnProject(id, user.organizationId);

  const inUse = await prisma.ledgerEntry.count({ where: { projectId: id } });
  if (inUse > 0) {
    throw new Error("이미 원장에서 사용 중인 사업은 삭제할 수 없습니다. 대신 '종료' 상태로 변경하세요.");
  }
  await prisma.project.delete({ where: { id } });
  revalidatePath("/projects");
}

/** 사업별 수입/지출 집계 (사업 상세 및 예산 대비 집행 현황에 사용) */
export async function getProjectSummary(id: string) {
  const user = await requireUser();
  await requireOwnProject(id, user.organizationId);

  const [incomeAgg, expenseAgg] = await Promise.all([
    prisma.ledgerEntry.aggregate({
      where: { projectId: id, type: "INCOME" },
      _sum: { amount: true },
    }),
    prisma.ledgerEntry.aggregate({
      where: { projectId: id, type: "EXPENSE" },
      _sum: { amount: true },
    }),
  ]);

  return {
    totalIncome: incomeAgg._sum.amount ?? 0,
    totalExpense: expenseAgg._sum.amount ?? 0,
  };
}

export type ProjectYearlySummary = {
  year: number;
  budget: number | null;
  totalIncome: number;
  totalExpense: number;
};

/** 사업의 연도별 예산 대비 수입/지출 집계 (달력 연도 기준) */
export async function getProjectYearlySummary(id: string): Promise<ProjectYearlySummary[]> {
  const user = await requireUser();
  await requireOwnProject(id, user.organizationId);

  const [entries, yearBudgets] = await Promise.all([
    prisma.ledgerEntry.findMany({
      where: { projectId: id },
      select: { type: true, amount: true, date: true },
    }),
    prisma.projectYearBudget.findMany({ where: { projectId: id } }),
  ]);

  const totalsByYear = new Map<number, { totalIncome: number; totalExpense: number }>();
  for (const entry of entries) {
    const year = entry.date.getFullYear();
    const totals = totalsByYear.get(year) ?? { totalIncome: 0, totalExpense: 0 };
    if (entry.type === "INCOME") totals.totalIncome += entry.amount;
    else totals.totalExpense += entry.amount;
    totalsByYear.set(year, totals);
  }

  const budgetByYear = new Map(yearBudgets.map((b) => [b.year, b.budget]));
  const years = new Set<number>([...totalsByYear.keys(), ...budgetByYear.keys()]);

  return [...years]
    .sort((a, b) => a - b)
    .map((year) => ({
      year,
      budget: budgetByYear.get(year) ?? null,
      totalIncome: totalsByYear.get(year)?.totalIncome ?? 0,
      totalExpense: totalsByYear.get(year)?.totalExpense ?? 0,
    }));
}
