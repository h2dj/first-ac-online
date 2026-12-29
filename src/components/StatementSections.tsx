"use client";

import { useState } from "react";
import { formatDate, formatWon } from "@/lib/utils";
import type { AccountLine } from "@/lib/actions/reports";

export default function StatementSections({
  incomeLines,
  expenseLines,
  totalIncome,
  totalExpense,
}: {
  incomeLines: AccountLine[];
  expenseLines: AccountLine[];
  totalIncome: number;
  totalExpense: number;
}) {
  const [hideCode, setHideCode] = useState(true);
  const [selected, setSelected] = useState<{ line: AccountLine; typeLabel: string } | null>(null);

  return (
    <>
      <div className="no-print mb-3 flex justify-end">
        <label className="flex items-center gap-1.5 text-xs text-brand-600">
          <input
            type="checkbox"
            checked={hideCode}
            onChange={(e) => setHideCode(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-brand-300"
          />
          계정코드 숨기기
        </label>
      </div>

      <Section
        title="Ⅰ. 수입"
        lines={incomeLines}
        total={totalIncome}
        hideCode={hideCode}
        onSelect={(line) => setSelected({ line, typeLabel: "수입" })}
      />
      <Section
        title="Ⅱ. 지출"
        lines={expenseLines}
        total={totalExpense}
        hideCode={hideCode}
        onSelect={(line) => setSelected({ line, typeLabel: "지출" })}
      />

      {selected && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-brand-900">
                {selected.typeLabel} ·{" "}
                {hideCode ? selected.line.name : `[${selected.line.code}] ${selected.line.name}`} (
                {selected.line.entries.length}건)
              </h3>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="flex-shrink-0 text-brand-400 hover:text-brand-700"
                aria-label="닫기"
              >
                ✕
              </button>
            </div>

            {selected.line.entries.length === 0 ? (
              <p className="text-sm text-brand-400">내역이 없습니다.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                      <th className="py-1.5 pr-3">날짜</th>
                      <th className="py-1.5 pr-3">결의서번호</th>
                      <th className="py-1.5 pr-3 min-w-[10rem]">적요</th>
                      <th className="py-1.5 pr-3">거래처</th>
                      <th className="py-1.5 pr-3 text-right">금액</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.line.entries.map((e) => (
                      <tr key={e.id} className="border-b border-brand-50 last:border-0">
                        <td className="py-1.5 pr-3 whitespace-nowrap text-brand-700">{formatDate(e.date)}</td>
                        <td className="py-1.5 pr-3 whitespace-nowrap">
                          <a
                            href={`/vouchers/${e.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono text-xs text-brand-600 hover:underline"
                          >
                            {e.voucherNo}
                          </a>
                        </td>
                        <td className="py-1.5 pr-3 text-brand-700">{e.description}</td>
                        <td className="py-1.5 pr-3 whitespace-nowrap text-brand-500">{e.counterpartyName ?? "-"}</td>
                        <td className="py-1.5 pr-3 text-right text-brand-900">{formatWon(e.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Section({
  title,
  lines,
  total,
  hideCode,
  onSelect,
}: {
  title: string;
  lines: AccountLine[];
  total: number;
  hideCode: boolean;
  onSelect: (line: AccountLine) => void;
}) {
  return (
    <div className="mb-6">
      <h3 className="mb-2 text-sm font-bold text-brand-900">{title}</h3>
      {lines.length === 0 ? (
        <p className="rounded-md border border-dashed border-brand-200 px-3 py-4 text-center text-xs text-brand-400">
          해당 기간의 내역이 없습니다.
        </p>
      ) : (
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
              <th className="py-1.5 pr-3">계정과목</th>
              <th className="py-1.5 pr-3 text-right">금액</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => {
              const pct = total > 0 ? (line.amount / total) * 100 : 0;
              return (
                <tr
                  key={line.accountId}
                  className={`border-b border-brand-50 last:border-0 ${line.hasChildren ? "bg-brand-50/60" : ""}`}
                >
                  <td className="py-1.5 pr-3">
                    <button
                      type="button"
                      onClick={() => onSelect(line)}
                      className={`text-left hover:underline ${
                        line.hasChildren ? "font-semibold text-brand-900" : "text-brand-700 hover:text-brand-900"
                      }`}
                      style={{ paddingLeft: `${line.depth * 1.25}rem` }}
                    >
                      {hideCode ? line.name : `[${line.code}] ${line.name}`}
                    </button>
                  </td>
                  <td
                    className={`py-1.5 pr-3 text-right ${
                      line.hasChildren ? "font-semibold text-brand-900" : "text-brand-900"
                    }`}
                  >
                    {formatWon(line.amount)}
                    <span className="ml-1.5 text-xs text-brand-400">
                      ({pct.toFixed(1)}%{line.hasChildren ? " · 소계" : ""})
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-brand-200">
              <td className="py-2 pr-3 text-sm font-semibold text-brand-900">합계</td>
              <td className="py-2 pr-3 text-right text-sm font-bold text-brand-900">{formatWon(total)}</td>
            </tr>
          </tfoot>
        </table>
      )}
    </div>
  );
}
