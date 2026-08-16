"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

/** 단체 정보는 단일 레코드로 관리합니다. 없으면 기본값으로 생성합니다. */
export async function getOrganization() {
  let org = await prisma.organization.findFirst();
  if (!org) {
    org = await prisma.organization.create({ data: {} });
  }
  return org;
}

export async function updateOrganization(formData: FormData) {
  const org = await getOrganization();

  const foundedOnRaw = String(formData.get("foundedOn") ?? "").trim();

  await prisma.organization.update({
    where: { id: org.id },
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
