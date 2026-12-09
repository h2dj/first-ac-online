"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AccountLevel, AccountType } from "@/types";
import { requireAdmin, requireUser } from "@/lib/auth/session";
import { descendantIds, subtreeMaxDepth } from "@/lib/accountHierarchy";
import { resolveAccountTagIds } from "@/lib/actions/accountTags";

export async function listAccounts() {
  const user = await requireUser();

  return prisma.account.findMany({
    where: { organizationId: user.organizationId ?? "" },
    include: { tags: true },
    orderBy: [{ type: "asc" }, { sortOrder: "asc" }, { code: "asc" }],
  });
}

async function requireOwnAccount(id: string, organizationId: string | null) {
  const account = await prisma.account.findUnique({ where: { id } });
  if (!account || account.organizationId !== organizationId) {
    throw new Error("계정과목을 찾을 수 없습니다.");
  }
  return account;
}

function nextLevel(level: string): AccountLevel {
  if (level === "HANG") return "MOK";
  if (level === "MOK") return "SEMOK";
  throw new Error("세목 아래에는 하위 계정과목을 추가할 수 없습니다.");
}

/**
 * 상위 계정과목 선택값을 검증하고, 그로부터 파생되는 level/type을 돌려줍니다.
 * (관은 상위 계정과목의 type을 그대로 물려받고, level은 한 단계 아래로 내려갑니다.)
 * excludeId를 주면 그 계정과목 자신 및 그 하위 계정과목은 상위로 선택할 수 없습니다(순환 방지).
 */
async function resolveParent(
  organizationId: string,
  parentIdRaw: string | null,
  fallbackType: AccountType,
  excludeId?: string
): Promise<{ parentId: string | null; level: AccountLevel; type: AccountType }> {
  if (!parentIdRaw) {
    return { parentId: null, level: "HANG", type: fallbackType };
  }

  const parent = await prisma.account.findUnique({ where: { id: parentIdRaw } });
  if (!parent || parent.organizationId !== organizationId) {
    throw new Error("상위 계정과목을 찾을 수 없습니다.");
  }

  if (excludeId) {
    if (parent.id === excludeId) {
      throw new Error("계정과목 자신을 상위 계정과목으로 지정할 수 없습니다.");
    }
    let cursor: { id: string; parentId: string | null } | null = parent;
    while (cursor?.parentId) {
      if (cursor.parentId === excludeId) {
        throw new Error("하위 계정과목을 상위 계정과목으로 지정할 수 없습니다.");
      }
      cursor = await prisma.account.findUnique({ where: { id: cursor.parentId }, select: { id: true, parentId: true } });
    }
  }

  return { parentId: parent.id, level: nextLevel(parent.level), type: parent.type as AccountType };
}

function emptyToNull(value: FormDataEntryValue | null): string | null {
  const str = String(value ?? "").trim();
  return str === "" ? null : str;
}

export async function createAccount(formData: FormData) {
  const admin = await requireAdmin();
  const organizationId = admin.organizationId as string;

  const code = String(formData.get("code") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const formType = String(formData.get("type") ?? "INCOME") as AccountType;
  const description = String(formData.get("description") ?? "").trim() || null;
  const sortOrder = Number(formData.get("sortOrder") ?? 0) || 0;
  const parentIdRaw = emptyToNull(formData.get("parentId"));
  const tagIds = await resolveAccountTagIds(organizationId, String(formData.get("tags") ?? ""));

  if (!code || !name) {
    throw new Error("계정코드와 계정명은 필수입니다.");
  }

  const { parentId, level, type } = await resolveParent(organizationId, parentIdRaw, formType);

  await prisma.account.create({
    data: { organizationId, code, name, type, level, parentId, description, sortOrder, tags: { connect: tagIds } },
  });

  revalidatePath("/settings/accounts");
  redirect("/settings/accounts");
}

export async function updateAccount(id: string, formData: FormData) {
  const admin = await requireAdmin();
  const organizationId = admin.organizationId as string;
  const existing = await requireOwnAccount(id, organizationId);

  const code = String(formData.get("code") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const formType = String(formData.get("type") ?? "INCOME") as AccountType;
  const description = String(formData.get("description") ?? "").trim() || null;
  const sortOrder = Number(formData.get("sortOrder") ?? 0) || 0;
  const isActive = formData.get("isActive") === "on";
  const parentIdRaw = emptyToNull(formData.get("parentId"));
  const tagIds = await resolveAccountTagIds(organizationId, String(formData.get("tags") ?? ""));

  if (parentIdRaw !== existing.parentId) {
    const childCount = await prisma.account.count({ where: { parentId: id } });
    if (childCount > 0) {
      throw new Error("하위 계정과목이 있는 계정과목은 상위 계정과목을 변경할 수 없습니다. 먼저 하위 계정과목을 정리하세요.");
    }
  }

  const { parentId, level, type } = await resolveParent(organizationId, parentIdRaw, formType, id);

  await prisma.account.update({
    where: { id },
    data: { code, name, type, level, parentId, description, sortOrder, isActive, tags: { set: tagIds } },
  });

  revalidatePath("/settings/accounts");
  redirect("/settings/accounts");
}

/** level별로 더 내려갈 수 있는 단계 수 (세목이 가장 깊은 레벨이므로 0단계). */
function levelsRemaining(level: AccountLevel): number {
  if (level === "HANG") return 2;
  if (level === "MOK") return 1;
  return 0;
}

export type MoveAccountResult = { ok: true } | { ok: false; error: string };

/**
 * 드래그앤드롭으로 계정과목을 다른 상위/순서로 옮깁니다.
 * - newParentIdRaw가 null이면 최상위(항)로, 아니면 그 계정과목의 바로 하위로 옮깁니다.
 * - beforeSiblingId를 주면 그 형제 바로 앞에 삽입하고, null이면 맨 뒤에 추가합니다.
 * - 상위가 바뀌어 level이 바뀌면, 하위 트리 전체의 level도 함께 다시 계산합니다.
 *
 * 검증 실패는 throw 대신 { ok: false, error } 형태로 돌려줍니다. 프로덕션 빌드에서는
 * 서버 액션이 던진 에러의 실제 메시지가 클라이언트로 전달되지 않고 알 수 없는
 * 에러로 가려지므로, 사용자에게 보여줄 안내 문구는 반드시 반환값으로 전달해야 합니다.
 */
export async function moveAccount(
  id: string,
  newParentIdRaw: string | null,
  beforeSiblingId: string | null
): Promise<MoveAccountResult> {
  const admin = await requireAdmin();
  const organizationId = admin.organizationId as string;

  // 검증/이동 로직에서 예상치 못한 오류가 나더라도(계정과목이 이미 삭제됨 등)
  // throw 대신 항상 { ok: false, error } 로 돌려준다. 프로덕션 빌드에서는 서버
  // 액션이 던진 에러가 클라이언트에 전달되지 않고 "서버 오류" 화면으로만
  // 보이므로, 이동이 불가능한 경우는 반드시 반환값으로 안내해야 한다.
  try {
    const account = await prisma.account.findUnique({ where: { id } });
    if (!account || account.organizationId !== organizationId) {
      return { ok: false, error: "계정과목을 찾을 수 없습니다. 새로고침 후 다시 시도하세요." };
    }

    const allAccounts = await prisma.account.findMany({ where: { organizationId } });

    let newParentId: string | null = null;
    let newLevel: AccountLevel = "HANG";

    if (newParentIdRaw) {
      if (newParentIdRaw === id) {
        return { ok: false, error: "계정과목 자신의 하위로 이동할 수 없습니다." };
      }
      const parent = allAccounts.find((a) => a.id === newParentIdRaw);
      if (!parent) return { ok: false, error: "상위 계정과목을 찾을 수 없습니다. 새로고침 후 다시 시도하세요." };
      if (parent.type !== account.type) {
        return { ok: false, error: "다른 구분(수입/지출)의 계정과목 하위로 이동할 수 없습니다." };
      }
      if (descendantIds(allAccounts, id).has(parent.id)) {
        return { ok: false, error: "하위 계정과목의 하위로 이동할 수 없습니다." };
      }
      if (parent.level === "SEMOK") {
        return { ok: false, error: "세목 아래에는 하위 계정과목을 추가할 수 없습니다." };
      }
      newParentId = parent.id;
      newLevel = nextLevel(parent.level);
    }

    const maxDepth = subtreeMaxDepth(allAccounts, id);
    if (maxDepth > levelsRemaining(newLevel)) {
      return {
        ok: false,
        error: "이동하면 세목보다 깊은 계층이 생겨 이동할 수 없습니다. 하위 계정과목을 먼저 정리한 뒤 이동하세요.",
      };
    }

    const siblings = allAccounts
      .filter((a) => a.parentId === newParentId && a.id !== id)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code));
    const insertAt = beforeSiblingId ? siblings.findIndex((s) => s.id === beforeSiblingId) : -1;
    const orderedIds =
      insertAt === -1
        ? [...siblings.map((s) => s.id), id]
        : [...siblings.slice(0, insertAt).map((s) => s.id), id, ...siblings.slice(insertAt).map((s) => s.id)];

    const levelUpdates: { id: string; level: AccountLevel }[] = [];
    if (newLevel !== account.level) {
      const walk = (parentId: string, parentLevel: AccountLevel) => {
        const children = allAccounts.filter((a) => a.parentId === parentId);
        if (children.length === 0) return;
        // 위에서 maxDepth > levelsRemaining(newLevel) 를 이미 검증했으므로, 자식이
        // 있는 경우에만 호출되는 이 지점에서는 parentLevel이 SEMOK일 수 없다.
        const level = nextLevel(parentLevel);
        for (const child of children) {
          levelUpdates.push({ id: child.id, level });
          walk(child.id, level);
        }
      };
      walk(id, newLevel);
    }

    await prisma.$transaction([
      prisma.account.update({ where: { id }, data: { parentId: newParentId, level: newLevel } }),
      ...orderedIds.map((accId, idx) => prisma.account.update({ where: { id: accId }, data: { sortOrder: idx } })),
      ...levelUpdates.map((u) => prisma.account.update({ where: { id: u.id }, data: { level: u.level } })),
    ]);

    revalidatePath("/settings/accounts");
    return { ok: true };
  } catch (err) {
    console.error("moveAccount 실패:", err);
    return { ok: false, error: "이동 중 오류가 발생했습니다. 새로고침 후 다시 시도하세요." };
  }
}

export async function deleteAccount(id: string) {
  const admin = await requireAdmin();
  await requireOwnAccount(id, admin.organizationId);

  const childCount = await prisma.account.count({ where: { parentId: id } });
  if (childCount > 0) {
    throw new Error("하위 계정과목이 있는 계정과목은 삭제할 수 없습니다. 먼저 하위 계정과목을 삭제하세요.");
  }

  const inUse = await prisma.ledgerEntry.count({ where: { accountId: id } });
  if (inUse > 0) {
    throw new Error("이미 원장에서 사용 중인 계정과목은 삭제할 수 없습니다. 대신 '사용 안 함'으로 비활성화하세요.");
  }
  await prisma.account.delete({ where: { id } });
  revalidatePath("/settings/accounts");
}
