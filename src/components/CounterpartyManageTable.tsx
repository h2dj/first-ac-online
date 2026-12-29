"use client";

import { useState } from "react";
import { renameCounterparty, mergeCounterparties, deleteCounterparty } from "@/lib/actions/counterparties";
import DeleteButton from "@/components/DeleteButton";
import { formatDate } from "@/lib/utils";

type CounterpartyRow = { id: string; name: string; count: number; createdAt: Date | string };

export default function CounterpartyManageTable({
  counterparties,
  query,
}: {
  counterparties: CounterpartyRow[];
  query: string;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [targetId, setTargetId] = useState<string>("");

  function toggle(id: string) {
    const isCurrentlySelected = selected.has(id);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      if (next.size < 2) setTargetId("");
      return next;
    });
    if (isCurrentlySelected && targetId === id) {
      setTargetId("");
    }
  }

  const selectedRows = counterparties.filter((cp) => selected.has(cp.id));
  const showMerge = selectedRows.length >= 2;

  return (
    <div>
      <form method="GET" className="mb-3 flex items-end gap-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-brand-700">거래처명 검색</span>
          <input
            id="counterparty-search-q"
            type="text"
            name="q"
            defaultValue={query}
            placeholder="예: 홍길동"
            className="input w-48 py-1.5 text-sm"
          />
        </label>
        <button
          type="submit"
          className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          검색
        </button>
        {query && (
          <a href="/counterparties" className="text-sm text-brand-500 underline">
            초기화
          </a>
        )}
      </form>

      {counterparties.length === 0 ? (
        <p className="py-4 text-sm text-brand-400">
          {query ? "검색 결과가 없습니다." : "등록된 거래처가 없습니다."}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                <th className="py-2 pr-3">통합 선택</th>
                <th className="py-2 pr-3">거래처명</th>
                <th className="py-2 pr-3 text-right">원장 건수</th>
                <th className="py-2 pr-3">등록일</th>
                <th className="py-2 pr-3"></th>
              </tr>
            </thead>
            <tbody>
              {counterparties.map((cp) => (
                <tr key={cp.id} className="border-b border-brand-50 last:border-0">
                  <td className="py-2 pr-3">
                    <input
                      type="checkbox"
                      checked={selected.has(cp.id)}
                      onChange={() => toggle(cp.id)}
                      className="h-4 w-4"
                    />
                  </td>
                  <td className="py-2 pr-3">
                    <form action={renameCounterparty.bind(null, cp.id)} className="flex items-center gap-1.5">
                      <input type="text" name="name" defaultValue={cp.name} className="input w-48 py-1 text-sm" />
                      <button
                        type="submit"
                        className="flex-shrink-0 rounded-md border border-brand-200 px-2 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50"
                      >
                        저장
                      </button>
                    </form>
                  </td>
                  <td className="py-2 pr-3 text-right text-brand-700">
                    {cp.count}건
                    {cp.count === 0 && <span className="ml-1 text-[11px] text-brand-400">(미사용)</span>}
                  </td>
                  <td className="py-2 pr-3 whitespace-nowrap text-brand-500">{formatDate(cp.createdAt)}</td>
                  <td className="py-2 pr-3">
                    {cp.count === 0 && (
                      <DeleteButton
                        action={deleteCounterparty.bind(null, cp.id)}
                        confirmMessage={`'${cp.name}' 거래처를 삭제하시겠습니까?`}
                        label="삭제"
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showMerge && (
        <form
          action={mergeCounterparties}
          onSubmit={(e) => {
            if (!targetId) {
              e.preventDefault();
              alert("통합 후 사용할 거래처 이름을 선택하세요.");
              return;
            }
            if (!confirm("선택한 거래처들을 통합하시겠습니까? 통합되는 거래처의 원장 기록이 모두 옮겨지고, 그 거래처는 삭제됩니다. 되돌릴 수 없습니다.")) {
              e.preventDefault();
            }
          }}
          className="mt-4 rounded-md border border-brand-200 bg-brand-50/60 p-3"
        >
          <p className="mb-2 text-sm font-semibold text-brand-900">
            선택한 거래처 {selectedRows.length}개를 통합합니다
          </p>
          <p className="mb-2 text-xs text-brand-600">통합 후 남길 거래처명을 선택하세요.</p>
          <div className="mb-3 space-y-1">
            {selectedRows.map((cp) => (
              <label key={cp.id} className="flex items-center gap-2 text-sm text-brand-800">
                <input
                  type="radio"
                  name="targetIdRadio"
                  checked={targetId === cp.id}
                  onChange={() => setTargetId(cp.id)}
                  className="h-4 w-4"
                />
                {cp.name} <span className="text-xs text-brand-400">({cp.count}건)</span>
              </label>
            ))}
          </div>
          <input type="hidden" name="targetId" value={targetId} />
          {selectedRows
            .filter((cp) => cp.id !== targetId)
            .map((cp) => (
              <input key={cp.id} type="hidden" name="sourceIds" value={cp.id} />
            ))}
          <button
            type="submit"
            className="rounded-md bg-brand-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            통합하기
          </button>
        </form>
      )}
    </div>
  );
}
