// 계정과목 계층(관-항-목-세목) 관련 순수 유틸리티. "use server" 액션 파일(accounts.ts)은
// export하는 모든 함수가 비동기 서버 액션이어야 하므로, 동기 헬퍼는 이 파일에 둡니다.
import type { AccountType } from "@/types";

type AccountLike = { id: string; parentId: string | null; sortOrder: number; code: string };

/** 계정과목을 트리 순서(부모 다음에 자식)로 정렬하고, 각 항목에 들여쓰기용 depth를 붙입니다. */
export function sortAccountsForDisplay<T extends AccountLike>(accounts: T[]): (T & { depth: number })[] {
  const byParent = new Map<string | null, T[]>();
  for (const a of accounts) {
    const key = a.parentId;
    const list = byParent.get(key) ?? [];
    list.push(a);
    byParent.set(key, list);
  }
  for (const list of byParent.values()) {
    list.sort((x, y) => x.sortOrder - y.sortOrder || x.code.localeCompare(y.code));
  }

  const result: (T & { depth: number })[] = [];
  function walk(parentId: string | null, depth: number) {
    for (const a of byParent.get(parentId) ?? []) {
      result.push({ ...a, depth });
      walk(a.id, depth + 1);
    }
  }
  walk(null, 0);
  return result;
}

/** rootId를 상위로 하는 모든 하위 계정과목(자식, 손자, ...)의 id 집합을 돌려줍니다 (rootId 자신은 제외). */
export function descendantIds(accounts: { id: string; parentId: string | null }[], rootId: string): Set<string> {
  const ids = new Set<string>([rootId]);
  let added = true;
  while (added) {
    added = false;
    for (const a of accounts) {
      if (a.parentId && ids.has(a.parentId) && !ids.has(a.id)) {
        ids.add(a.id);
        added = true;
      }
    }
  }
  ids.delete(rootId);
  return ids;
}

export type ParentOption = { id: string; code: string; name: string; level: string; type: string; depth: number };

/**
 * 상위 계정과목으로 선택 가능한 후보 목록. 세목(SEMOK)은 더 이상 하위를 가질 수
 * 없으므로 제외하고, excludeId를 주면 그 계정과목 자신과 모든 하위 계정과목도
 * 제외합니다(수정 시 자기 자신/하위를 상위로 지정하는 것을 막기 위함).
 */
export function parentCandidates(
  accounts: { id: string; parentId: string | null; sortOrder: number; code: string; name: string; level: string; type: string }[],
  excludeId?: string
): ParentOption[] {
  const excluded = excludeId ? new Set([excludeId, ...descendantIds(accounts, excludeId)]) : new Set<string>();
  const eligible = accounts.filter((a) => a.level !== "SEMOK" && !excluded.has(a.id));
  return sortAccountsForDisplay(eligible).map((a) => ({
    id: a.id,
    code: a.code,
    name: a.name,
    level: a.level,
    type: a.type,
    depth: a.depth,
  }));
}

/** rootId를 루트로 하는 하위 트리의 최대 깊이(자기 자신 0, 자식까지 있으면 1, 손자까지 있으면 2 ...). */
export function subtreeMaxDepth(accounts: { id: string; parentId: string | null }[], rootId: string): number {
  const children = accounts.filter((a) => a.parentId === rootId);
  if (children.length === 0) return 0;
  return 1 + Math.max(...children.map((c) => subtreeMaxDepth(accounts, c.id)));
}

export type AccountOption = { id: string; code: string; name: string; label: string; tagNames: string[] };

/**
 * 결의서 등에서 실제로 선택 가능한 "말단" 계정과목만, 계층 들여쓰기가 적용된
 * 라벨과 함께 돌려줍니다. 하위 계정과목이 있는 항/목은 집계용 상위 분류일 뿐이므로
 * 결의서에서 직접 선택할 수 없습니다 (하위 계정과목에 기록하도록 안내).
 */
export function accountOptionsFor(
  accounts: {
    id: string;
    parentId: string | null;
    sortOrder: number;
    code: string;
    name: string;
    type: string;
    isActive: boolean;
    tags?: { name: string }[];
  }[],
  type: AccountType,
  keepId?: string | null
): AccountOption[] {
  const ofType = accounts.filter((a) => a.type === type && (a.isActive || a.id === keepId));
  const hasChildren = new Set(ofType.map((a) => a.parentId).filter((id): id is string => !!id));

  return sortAccountsForDisplay(ofType)
    .filter((a) => !hasChildren.has(a.id) || a.id === keepId)
    .map((a) => ({
      id: a.id,
      code: a.code,
      name: a.name,
      label: `${"　".repeat(a.depth)}[${a.code}] ${a.name}`,
      tagNames: (a.tags ?? []).map((t) => t.name),
    }));
}
