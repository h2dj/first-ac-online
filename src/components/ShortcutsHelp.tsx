"use client";

import { useEffect, useState } from "react";

const SHORTCUTS: { keys: string; description: string }[] = [
  { keys: "e", description: "결의서/사업 상세 화면에서 수정 화면 열기" },
  { keys: "Esc", description: "목록으로 돌아가기 / 팝업 닫기" },
  { keys: "/", description: "검색·필터 입력창으로 커서 이동" },
  { keys: "n", description: "새 항목 등록 (등록 화면이 있는 목록 화면에서)" },
  { keys: "?", description: "이 단축키 안내 열기/닫기" },
];

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

/** 어디서나 '?'를 누르면 자주 쓰는 단축키 목록을 보여주는 전역 안내 모달입니다. */
export default function ShortcutsHelp() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape" && open) {
        setOpen(false);
        return;
      }
      if (e.key === "?" && !isTypingTarget(e.target)) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold text-brand-900">단축키 안내</h3>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-brand-400 hover:text-brand-700"
            aria-label="닫기"
          >
            ✕
          </button>
        </div>
        <ul className="space-y-2">
          {SHORTCUTS.map((s) => (
            <li key={s.keys} className="flex items-center gap-3 text-sm">
              <kbd className="flex-shrink-0 rounded border border-brand-200 bg-brand-50 px-2 py-0.5 font-mono text-xs text-brand-700">
                {s.keys}
              </kbd>
              <span className="text-brand-700">{s.description}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-brand-400">입력창에 커서가 있을 때는 단축키가 동작하지 않습니다.</p>
      </div>
    </div>
  );
}
