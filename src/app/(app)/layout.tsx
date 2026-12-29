import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import KeyboardShortcuts, { type Shortcut } from "@/components/KeyboardShortcuts";
import { getOrganization } from "@/lib/actions/organization";
import { requireUser } from "@/lib/auth/session";
import { logout } from "@/lib/actions/auth";
import { ORG_ROLE_LABEL, type OrgUserRole } from "@/types";
import { GLOBAL_NAV_SHORTCUTS } from "@/lib/shortcuts";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  if (user.role === "SYSTEM_ADMIN") redirect("/system");
  const org = await getOrganization();
  const canEdit = user.role !== "VIEWER";

  const navShortcuts: Shortcut[] = GLOBAL_NAV_SHORTCUTS.filter((s) => !s.requiresEdit || canEdit).map((s) => ({
    key: s.key,
    type: "href" as const,
    href: s.href,
  }));

  const headerRight = (
    <div className="flex flex-shrink-0 items-center gap-2 sm:gap-4">
      <p className="hidden text-xs text-brand-500 sm:block">
        회계연도 시작: {org.fiscalYearStartMonth}월 {org.fiscalYearStartDay}일
      </p>
      <span className="hidden h-4 w-px bg-brand-100 sm:block" />
      <p className="hidden truncate text-xs text-brand-600 sm:block">
        {user.name} <span className="text-brand-400">({ORG_ROLE_LABEL[user.role as OrgUserRole] ?? user.role})</span>
      </p>
      <form action={logout}>
        <button type="submit" className="text-xs font-medium text-brand-500 hover:text-brand-700 hover:underline">
          로그아웃
        </button>
      </form>
    </div>
  );

  return (
    <AppShell canEdit={canEdit} orgName={org.name} headerRight={headerRight}>
      {children}
      <KeyboardShortcuts shortcuts={navShortcuts} />
    </AppShell>
  );
}
