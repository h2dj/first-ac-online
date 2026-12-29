"use client";

import { useState } from "react";
import Sidebar from "@/components/Sidebar";

export default function AppShell({
  canEdit,
  orgName,
  headerRight,
  children,
}: {
  canEdit: boolean;
  orgName: string;
  headerRight: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="print-reset-scroll flex h-screen w-full overflow-hidden">
      {open && (
        <div
          className="no-print fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}
      <div
        className={`no-print fixed inset-y-0 left-0 z-50 w-60 transform transition-transform duration-200 md:static md:z-auto md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Sidebar canEdit={canEdit} onNavigate={() => setOpen(false)} />
      </div>

      <div className="print-reset-scroll flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="no-print flex h-14 flex-shrink-0 items-center justify-between gap-3 border-b border-brand-100 bg-white px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex-shrink-0 rounded-md p-1.5 text-brand-700 hover:bg-brand-50 md:hidden"
              aria-label="메뉴 열기"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6h18M3 12h18M3 18h18" strokeLinecap="round" />
              </svg>
            </button>
            <p className="truncate text-sm font-semibold text-brand-900">{orgName}</p>
          </div>
          {headerRight}
        </header>
        <main className="print-reset-scroll flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-6">{children}</main>
      </div>
    </div>
  );
}
