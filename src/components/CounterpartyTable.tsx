"use client";

import { useEffect, useState, useTransition } from "react";
import {
  getCounterpartyStatement,
  getCounterpartyLedgerEntries,
  type Statement,
  type CounterpartyLedgerRow,
} from "@/lib/actions/reports";
import StatementSections from "@/components/StatementSections";
import { formatDate, formatWon } from "@/lib/utils";

type CounterpartyRow = { id: string; name: string; count: number; incomeTotal: number; expenseTotal: number };

type Popup =
  | { kind: "loading"; name: string }
  | { kind: "statement"; name: string; data: Statement }
  | { kind: "ledger"; name: string; type: "INCOME" | "EXPENSE"; data: CounterpartyLedgerRow[] };

type SortKey = "name" | "count" | "incomeTotal" | "expenseTotal";
type SortDir = "asc" | "desc";

export default function CounterpartyTable({ totals }: { totals: CounterpartyRow[] }) {
  const [popup, setPopup] = useState<Popup | null>(null);
  const [, startTransition] = useTransition();
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "desc");
    }
  }

  const sortedTotals = [...totals].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    if (sortKey === "name") return a.name.localeCompare(b.name, "ko") * dir;
    return (a[sortKey] - b[sortKey]) * dir;
  });

  function SortButton({ label, sortKeyValue }: { label: string; sortKeyValue: SortKey }) {
    const active = sortKey === sortKeyValue;
    return (
      <button
        type="button"
        onClick={() => toggleSort(sortKeyValue)}
        className={`inline-flex items-center gap-1 hover:text-brand-700 ${active ? "font-semibold text-brand-700" : ""}`}
      >
        {label}
        {active && <span>{sortDir === "asc" ? "▲" : "▼"}</span>}
      </button>
    );
  }

  useEffect(() => {
    if (!popup) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setPopup(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [popup]);

  function openStatement(cp: CounterpartyRow) {
    setPopup({ kind: "loading", name: cp.name });
    startTransition(async () => {
      try {
        const data = await getCounterpartyStatement(cp.id);
        setPopup({ kind: "statement", name: cp.name, data });
      } catch {
        alert("결산서를 불러오지 못했습니다.");
        setPopup(null);
      }
    });
  }

  function openLedger(cp: CounterpartyRow, type: "INCOME" | "EXPENSE") {
    setPopup({ kind: "loading", name: cp.name });
    startTransition(async () => {
      try {
        const data = await getCounterpartyLedgerEntries(cp.id, type);
        setPopup({ kind: "ledger", name: cp.name, type, data });
      } catch {
        alert("원장 내역을 불러오지 못했습니다.");
        setPopup(null);
      }
    });
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
              <th className="py-2 pr-3">
                <SortButton label="거래처" sortKeyValue="name" />
              </th>
              <th className="py-2 pr-3 text-right">
                <SortButton label="건수" sortKeyValue="count" />
              </th>
              <th className="py-2 pr-3 text-right">
                <SortButton label="수입 합계" sortKeyValue="incomeTotal" />
              </th>
              <th className="py-2 pr-3 text-right">
                <SortButton label="지출 합계" sortKeyValue="expenseTotal" />
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedTotals.map((cp) => (
              <tr key={cp.id} className="border-b border-brand-50 last:border-0">
                <td className="py-2 pr-3">
                  <button
                    type="button"
                    onClick={() => openStatement(cp)}
                    className="text-left font-medium text-brand-900 hover:underline"
                  >
                    {cp.name}
                  </button>
                </td>
                <td className="py-2 pr-3 text-right text-brand-700">{cp.count}건</td>
                <td className="py-2 pr-3 text-right">
                  <button
                    type="button"
                    onClick={() => openLedger(cp, "INCOME")}
                    className="text-brand-700 hover:underline"
                  >
                    {formatWon(cp.incomeTotal)}
                  </button>
                </td>
                <td className="py-2 pr-3 text-right">
                  <button
                    type="button"
                    onClick={() => openLedger(cp, "EXPENSE")}
                    className="text-brand-700 hover:underline"
                  >
                    {formatWon(cp.expenseTotal)}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {popup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setPopup(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-lg bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-brand-900">
                {popup.name}
                {popup.kind === "statement" && " · 결산서"}
                {popup.kind === "ledger" && ` · ${popup.type === "INCOME" ? "수입" : "지출"} 원장`}
              </h3>
              <button
                type="button"
                onClick={() => setPopup(null)}
                className="flex-shrink-0 text-brand-400 hover:text-brand-700"
                aria-label="닫기"
              >
                ✕
              </button>
            </div>

            {popup.kind === "loading" && <p className="text-sm text-brand-400">불러오는 중...</p>}

            {popup.kind === "statement" && (
              <StatementSections
                incomeLines={popup.data.incomeLines}
                expenseLines={popup.data.expenseLines}
                totalIncome={popup.data.totalIncome}
                totalExpense={popup.data.totalExpense}
              />
            )}

            {popup.kind === "ledger" &&
              (popup.data.length === 0 ? (
                <p className="text-sm text-brand-400">내역이 없습니다.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                        <th className="py-1.5 pr-3">날짜</th>
                        <th className="py-1.5 pr-3">결의서번호</th>
                        <th className="py-1.5 pr-3">계정과목</th>
                        <th className="py-1.5 pr-3 min-w-[10rem]">적요</th>
                        <th className="py-1.5 pr-3 text-right">금액</th>
                      </tr>
                    </thead>
                    <tbody>
                      {popup.data.map((e) => (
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
                          <td className="py-1.5 pr-3 whitespace-nowrap text-brand-700">{e.accountName}</td>
                          <td className="py-1.5 pr-3 text-brand-700">{e.description}</td>
                          <td className="py-1.5 pr-3 text-right text-brand-900">{formatWon(e.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
          </div>
        </div>
      )}
    </>
  );
}
