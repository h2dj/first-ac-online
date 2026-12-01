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
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });
}

export async function getProject(id: string) {
  const user = await requireUser();
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project || project.organizationId !== user.organizationId) return null;
  return project;
}

function emptyToNull(value: FormDataEntryValue | null): string | null {
  const str = String(value ?? "").trim();
  return str === "" ? null : str;
}

export async function createProject(formData: FormData) {
  const user = await requireUser();

  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("사업명은 필수입니다.");

  const startDateRaw = String(formData.get("startDate") ?? "").trim();
  const endDateRaw = String(formData.get("endDate") ?? "").trim();
  const budgetRaw = String(formData.get("budget") ?? "").trim();

  await prisma.project.create({
    data: {
      organizationId: user.organizationId as string,
      name,
      code: emptyToNull(formData.get("code")),
      description: emptyToNull(formData.get("description")),
      managerName: emptyToNull(formData.get("managerName")),
      startDate: startDateRaw ? new Date(startDateRaw) : null,
      endDate: endDateRaw ? new Date(endDateRaw) : null,
      budget: budgetRaw ? Number(budgetRaw.replace(/,/g, "")) : null,
      status: (String(formData.get("status") ?? "ACTIVE") as ProjectStatus),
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
  const budgetRaw = String(formData.get("budget") ?? "").trim();

  await prisma.project.update({
    where: { id },
    data: {
      name,
      code: emptyToNull(formData.get("code")),
      description: emptyToNull(formData.get("description")),
      managerName: emptyToNull(formData.get("managerName")),
      startDate: startDateRaw ? new Date(startDateRaw) : null,
      endDate: endDateRaw ? new Date(endDateRaw) : null,
      budget: budgetRaw ? Number(budgetRaw.replace(/,/g, "")) : null,
      status: (String(formData.get("status") ?? "ACTIVE") as ProjectStatus),
    },
  });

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
