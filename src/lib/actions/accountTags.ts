"use server";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";

/** 단체의 계정과목 태그 전체 목록 (이름순). */
export async function listAccountTags() {
  const user = await requireUser();
  return prisma.accountTag.findMany({
    where: { organizationId: user.organizationId ?? "" },
    orderBy: { name: "asc" },
  });
}

/**
 * 쉼표로 구분된 태그 이름 문자열을 파싱해, 단체 안에 없으면 새로 만들고
 * {id}[] (Prisma의 tags: { set: [...] }에 바로 쓸 수 있는 형태)를 돌려줍니다.
 */
export async function resolveAccountTagIds(organizationId: string, namesCsv: string): Promise<{ id: string }[]> {
  const names = [...new Set(namesCsv.split(",").map((s) => s.trim()).filter(Boolean))];
  if (names.length === 0) return [];

  const ids: { id: string }[] = [];
  for (const name of names) {
    const tag = await prisma.accountTag.upsert({
      where: { organizationId_name: { organizationId, name } },
      update: {},
      create: { organizationId, name },
    });
    ids.push({ id: tag.id });
  }
  return ids;
}
