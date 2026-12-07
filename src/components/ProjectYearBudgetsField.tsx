"use client";

import { useState } from "react";

type Row = { key: number; year: string; budget: string };

let keySeq = 0;
function nextKey() {
  keySeq += 1;
  return keySeq;
}

export default function ProjectYearBudgetsField({
  defaults,
}: {
  defaults: { year: number; budget: number }[];
}) {
  const [rows, setRows] = useState<Row[]>(() =>
    defaults.length > 0
      ? defaults.map((d) => ({ key: nextKey(), year: String(d.year), budget: String(d.budget) }))
      : [{ key: nextKey(), year: String(new Date().getFullYear()), budget: "" }]
  );

  function updateRow(key: number, patch: Partial<Row>) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function addRow() {
    const usedYears = rows.map((r) => Number(r.year)).filter((y) => Number.isInteger(y));
    const nextYear = usedYears.length > 0 ? Math.max(...usedYears) + 1 : new Date().getFullYear();
    setRows((prev) => [...prev, { key: nextKey(), year: String(nextYear), budget: "" }]);
  }

  function removeRow(key: number) {
    setRows((prev) => prev.filter((r) => r.key !== key));
  }

  return (
    <div>
      <span className="mb-1 block text-sm font-medium text-brand-800">연도별 예산 (원)</span>
      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row.key} className="flex items-center gap-2">
            <input
              type="number"
              name="budgetYear"
              value={row.year}
              onChange={(e) => updateRow(row.key, { year: e.target.value })}
              placeholder="연도"
              className="input w-24"
            />
            <input
              type="number"
              name="budgetAmount"
              min={0}
              step={1}
              value={row.budget}
              onChange={(e) => updateRow(row.key, { budget: e.target.value })}
              placeholder="예산 금액"
              className="input flex-1"
            />
            <button
              type="button"
              onClick={() => removeRow(row.key)}
              className="text-xs font-medium text-rose-600 hover:underline"
            >
              삭제
            </button>
          </div>
        ))}
      </div>
      <button type="button" onClick={addRow} className="mt-2 text-xs font-medium text-brand-600 hover:underline">
        + 연도 추가
      </button>
    </div>
  );
}
