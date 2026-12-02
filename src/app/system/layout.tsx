import { requireSystemAdmin } from "@/lib/auth/session";
import { logout } from "@/lib/actions/auth";
import { pendingApplicationCount } from "@/lib/actions/applications";
import SystemNav from "@/components/SystemNav";

export default async function SystemLayout({ children }: { children: React.ReactNode }) {
  const user = await requireSystemAdmin();
  const pendingCount = await pendingApplicationCount();

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden">
      <header className="no-print flex h-14 flex-shrink-0 items-center justify-between border-b border-brand-100 bg-white px-6">
        <div className="flex items-center gap-6">
          <p className="text-sm font-semibold text-brand-900">First AC Online · 시스템 관리</p>
          <SystemNav pendingCount={pendingCount} />
        </div>
        <div className="flex items-center gap-4">
          <p className="text-xs text-brand-600">
            {user.name} <span className="text-brand-400">(시스템 관리자)</span>
          </p>
          <form action={logout}>
            <button
              type="submit"
              className="text-xs font-medium text-brand-500 hover:text-brand-700 hover:underline"
            >
              로그아웃
            </button>
          </form>
        </div>
      </header>
      <main className="flex-1 overflow-y-auto px-6 py-6">{children}</main>
    </div>
  );
}
