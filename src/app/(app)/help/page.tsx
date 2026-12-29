import { requireUser } from "@/lib/auth/session";
import { Card, PageHeader } from "@/components/ui";
import { GLOBAL_NAV_SHORTCUTS, ACTION_SHORTCUTS } from "@/lib/shortcuts";

function Key({ children }: { children: string }) {
  return (
    <kbd className="inline-block min-w-[1.75rem] rounded border border-brand-200 bg-brand-50 px-2 py-0.5 text-center font-mono text-xs font-semibold text-brand-800">
      {children}
    </kbd>
  );
}

export default async function HelpPage() {
  const user = await requireUser();
  const canEdit = user.role !== "VIEWER";

  const navShortcuts = GLOBAL_NAV_SHORTCUTS.filter((s) => !s.requiresEdit || canEdit);
  const actionShortcuts = ACTION_SHORTCUTS.filter((s) => !s.requiresEdit || canEdit);

  return (
    <div>
      <PageHeader title="도움말" description="자주 쓰는 키보드 단축키를 모아두었습니다." />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm font-semibold text-brand-900">메뉴 이동 단축키</h2>
          <p className="mb-4 text-xs text-brand-500">
            입력창에 커서가 있지 않을 때, 어느 화면에서나 아래 키를 누르면 해당 메뉴로 바로 이동합니다.
          </p>
          <ul className="space-y-2">
            {navShortcuts.map((s) => (
              <li key={s.key} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-brand-700">{s.label}</span>
                <Key>{s.key}</Key>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold text-brand-900">화면별 동작 단축키</h2>
          <p className="mb-4 text-xs text-brand-500">
            결의서·사업 상세, 목록 화면 등에서 상황에 맞게 동작하는 단축키입니다.
          </p>
          <ul className="space-y-3">
            {actionShortcuts.map((s) => (
              <li key={s.keys} className="flex items-start justify-between gap-3 text-sm">
                <span className="text-brand-700">{s.description}</span>
                <Key>{s.keys}</Key>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-brand-400">
            입력창(글자 입력, 선택 목록 등)에 커서가 있을 때는 Esc를 제외한 단축키가 동작하지
            않습니다.
          </p>
        </Card>
      </div>
    </div>
  );
}
