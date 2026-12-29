"use client";

import { Fragment, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { deleteAccount, moveAccount } from "@/lib/actions/accounts";
import { sortAccountsForDisplay } from "@/lib/accountHierarchy";
import { ACCOUNT_LEVEL_LABEL } from "@/lib/utils";
import DeleteButton from "@/components/DeleteButton";

type AccountRow = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  level: string;
  parentId: string | null;
  sortOrder: number;
  tags?: { name: string }[];
};

export default function AccountTree({ accounts }: { accounts: AccountRow[] }) {
  const router = useRouter();
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();

  const rows = sortAccountsForDisplay(accounts);
  const childIds = new Set(accounts.map((a) => a.parentId).filter((id): id is string => !!id));
  const parentById = new Map(accounts.map((a) => [a.id, a.parentId]));

  function hasAncestorCollapsed(id: string): boolean {
    let cur = parentById.get(id) ?? null;
    while (cur) {
      if (collapsedIds.has(cur)) return true;
      cur = parentById.get(cur) ?? null;
    }
    return false;
  }
  const visibleRows = rows.filter((a) => !hasAncestorCollapsed(a.id));

  function toggleCollapse(id: string) {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function move(newParentId: string | null, beforeSiblingId: string | null) {
    const id = draggedId;
    setDraggedId(null);
    setOverKey(null);
    if (!id || id === beforeSiblingId || id === newParentId) return;

    // 폼이 아닌 이벤트 핸들러에서 서버 액션을 직접 호출하므로 트랜지션으로 감싼다.
    // moveAccount는 검증 실패를 throw가 아니라 { ok: false, error } 로 돌려준다 —
    // 프로덕션 빌드에서는 서버 액션이 던진 에러의 실제 메시지가 클라이언트로
    // 전달되지 않고 알 수 없는 에러로 가려지기 때문.
    startTransition(async () => {
      try {
        const result = await moveAccount(id, newParentId, beforeSiblingId);
        if (!result.ok) {
          alert(result.error);
          return;
        }
        router.refresh();
      } catch {
        alert("이동 중 오류가 발생했습니다. 새로고침 후 다시 시도하세요.");
      }
    });
  }

  function renderGap(key: string, parentId: string | null, beforeSiblingId: string | null) {
    const isOver = overKey === key;
    return (
      <tr key={key}>
        <td colSpan={6} className="p-0">
          <div
            onDragOver={(e) => {
              if (!draggedId) return;
              e.preventDefault();
              setOverKey(key);
            }}
            onDragLeave={() => setOverKey((t) => (t === key ? null : t))}
            onDrop={(e) => {
              e.preventDefault();
              move(parentId, beforeSiblingId);
            }}
            className={`h-2 transition-colors ${isOver ? "bg-brand-400" : ""}`}
          />
        </td>
      </tr>
    );
  }

  return (
    <div className={pending ? "pointer-events-none opacity-50" : ""}>
      <p className="mb-2 text-xs text-brand-400">
        ⠿ 핸들을 드래그해 순서를 바꾸거나, 다른 계정과목 위에 놓으면 그 하위로 이동합니다. ▼/▶를 눌러 하위 계정과목을 접거나 펼 수 있습니다.
      </p>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
              <th className="py-2 pr-3 w-6"></th>
              <th className="whitespace-nowrap py-2 pr-3">레벨</th>
              <th className="whitespace-nowrap py-2 pr-3">코드</th>
              <th className="whitespace-nowrap py-2 pr-3">계정명</th>
              <th className="py-2 pr-3 min-w-[10rem]">설명</th>
              <th className="whitespace-nowrap py-2 pr-3">상태</th>
              <th className="whitespace-nowrap py-2 pr-3 text-right">관리</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((a) => (
              <Fragment key={a.id}>
                {renderGap(`gap:${a.id}`, a.parentId, a.id)}
                <tr
                  draggable
                  onDragStart={() => setDraggedId(a.id)}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setOverKey(null);
                  }}
                  onDragOver={(e) => {
                    if (!draggedId || draggedId === a.id || a.level === "SEMOK") return;
                    e.preventDefault();
                    setOverKey(`row:${a.id}`);
                  }}
                  onDragLeave={() => setOverKey((t) => (t === `row:${a.id}` ? null : t))}
                  onDrop={(e) => {
                    e.preventDefault();
                    move(a.id, null);
                  }}
                  className={`border-b border-brand-50 last:border-0 ${
                    overKey === `row:${a.id}` ? "bg-brand-50 ring-1 ring-inset ring-brand-300" : ""
                  }`}
                >
                  <td className="cursor-grab py-2 pl-2 text-brand-300 active:cursor-grabbing">⠿</td>
                  <td className="whitespace-nowrap py-2 pr-3 text-xs text-brand-400">{ACCOUNT_LEVEL_LABEL[a.level]}</td>
                  <td className="whitespace-nowrap py-2 pr-3 font-mono text-xs text-brand-600">{a.code}</td>
                  <td className="whitespace-nowrap py-2 pr-3 text-brand-800">
                    <span className="inline-flex items-center" style={{ paddingLeft: `${a.depth * 1.25}rem` }}>
                      {childIds.has(a.id) ? (
                        <button
                          type="button"
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCollapse(a.id);
                          }}
                          className="mr-1 inline-flex w-4 shrink-0 items-center justify-center text-brand-400 hover:text-brand-700"
                          aria-label={collapsedIds.has(a.id) ? "펼치기" : "접기"}
                        >
                          {collapsedIds.has(a.id) ? "▶" : "▼"}
                        </button>
                      ) : (
                        <span className="mr-1 inline-block w-4 shrink-0" />
                      )}
                      {a.name}
                      {a.tags && a.tags.length > 0 && (
                        <span className="ml-2 flex gap-1">
                          {a.tags.map((t) => (
                            <span
                              key={t.name}
                              className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-medium text-brand-600"
                            >
                              {t.name}
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-brand-500">{a.description ?? "-"}</td>
                  <td className="whitespace-nowrap py-2 pr-3">
                    {a.isActive ? (
                      <span className="text-xs font-medium text-brand-600">사용함</span>
                    ) : (
                      <span className="text-xs font-medium text-brand-300">사용 안 함</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap py-2 pr-3">
                    <div className="flex justify-end gap-2">
                      {a.level !== "SEMOK" && (
                        <Link
                          href={`/settings/accounts/new?parentId=${a.id}`}
                          className="text-xs font-medium text-brand-600 hover:underline"
                        >
                          + 하위 추가
                        </Link>
                      )}
                      <Link
                        href={`/settings/accounts/${a.id}/edit`}
                        className="text-xs font-medium text-brand-600 hover:underline"
                      >
                        수정
                      </Link>
                      <DeleteButton
                        action={deleteAccount.bind(null, a.id)}
                        confirmMessage={`'${a.name}' 계정과목을 삭제하시겠습니까?`}
                        label="삭제"
                      />
                    </div>
                  </td>
                </tr>
              </Fragment>
            ))}
            {renderGap("gap:end", null, null)}
          </tbody>
        </table>
      </div>
    </div>
  );
}
