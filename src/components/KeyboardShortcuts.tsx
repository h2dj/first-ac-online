"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export type Shortcut =
  | { key: string; type: "href"; href: string }
  | { key: string; type: "focus"; targetId: string };

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

/**
 * 페이지에서 자주 쓰는 동작에 키보드 단축키를 연결합니다. 입력 필드에 포커스가 있을 때는
 * (실제 입력을 방해하지 않도록) Escape를 제외한 단축키를 비활성화합니다.
 */
export default function KeyboardShortcuts({ shortcuts }: { shortcuts: Shortcut[] }) {
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== "Escape" && isTypingTarget(e.target)) return;

      const match = shortcuts.find((s) => s.key === e.key);
      if (!match) return;

      if (match.type === "href") {
        e.preventDefault();
        router.push(match.href);
      } else {
        const el = document.getElementById(match.targetId);
        if (el) {
          e.preventDefault();
          el.focus();
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(shortcuts), router]);

  return null;
}
