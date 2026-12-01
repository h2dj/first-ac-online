"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireUser } from "@/lib/auth/session";

/** 현재 로그인한 사용자가 속한 단체의 정보를 가져옵니다. */
export async function getOrganization() {
  const user = await requireUser();

  const org = await prisma.organization.findUnique({ where: { id: user.organizationId ?? "" } });
  if (!org) throw new Error("단체 정보를 찾을 수 없습니다.");
  return org;
}

export async function updateOrganization(formData: FormData) {
  const admin = await requireAdmin();

  const foundedOnRaw = String(formData.get("foundedOn") ?? "").trim();

  await prisma.organization.update({
    where: { id: admin.organizationId ?? "" },
    data: {
      name: String(formData.get("name") ?? "").trim() || "우리 공익단체",
      ceoTitle: emptyToNull(formData.get("ceoTitle")),
      representative: emptyToNull(formData.get("representative")),
      registrationNumber: emptyToNull(formData.get("registrationNumber")),
      foundedOn: foundedOnRaw ? new Date(foundedOnRaw) : null,
      address: emptyToNull(formData.get("address")),
      phone: emptyToNull(formData.get("phone")),
      email: emptyToNull(formData.get("email")),
      bankName: emptyToNull(formData.get("bankName")),
      bankAccount: emptyToNull(formData.get("bankAccount")),
      bankAccountHolder: emptyToNull(formData.get("bankAccountHolder")),
      fiscalYearStartMonth: Number(formData.get("fiscalYearStartMonth") ?? 1) || 1,
      fiscalYearStartDay: Number(formData.get("fiscalYearStartDay") ?? 1) || 1,
    },
  });

  revalidatePath("/settings/organization");
}

function emptyToNull(value: FormDataEntryValue | null): string | null {
  const str = String(value ?? "").trim();
  return str === "" ? null : str;
}
