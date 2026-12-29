import { redirect } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import ShortcutsHelp from "@/components/ShortcutsHelp";
import { getOrganization } from "@/lib/actions/organization";
import { requireUser } from "@/lib/auth/session";
import { logout } from "@/lib/actions/auth";
import { ORG_ROLE_LABEL, type OrgUserRole } from "@/types";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  if (user.role === "SYSTEM_ADMIN") redirect("/system");
  const org = await getOrganization();

  return (
    <div className="print-reset-scroll flex h-screen w-full overflow-hidden">
      <Sidebar canEdit={user.role !== "VIEWER"} />
      <div className="print-reset-scroll flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="no-print flex h-14 flex-shrink-0 items-center justify-between border-b border-brand-100 bg-white px-6">
          <p className="text-sm font-semibold text-brand-900">{org.name}</p>
          <div className="flex items-center gap-4">
            <p className="text-xs text-brand-500">
              회계연도 시작: {org.fiscalYearStartMonth}월 {org.fiscalYearStartDay}일
            </p>
            <span className="h-4 w-px bg-brand-100" />
            <p className="text-xs text-brand-600">
              {user.name}{" "}
              <span className="text-brand-400">({ORG_ROLE_LABEL[user.role as OrgUserRole] ?? user.role})</span>
            </p>
            <form action={logout}>
              <button type="submit" className="text-xs font-medium text-brand-500 hover:text-brand-700 hover:underline">
                로그아웃
              </button>
            </form>
          </div>
        </header>
        <main className="print-reset-scroll flex-1 overflow-y-auto px-6 py-6">{children}</main>
      </div>
      <ShortcutsHelp />
    </div>
  );
}
