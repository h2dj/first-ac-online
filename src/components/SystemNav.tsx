"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SystemNav({ pendingCount }: { pendingCount: number }) {
  const pathname = usePathname();

  const items = [
    { href: "/system", label: "단체 관리", match: (p: string) => p === "/system" },
    {
      href: "/system/applications",
      label: "이용 신청",
      match: (p: string) => p.startsWith("/system/applications"),
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
  ];

  return (
    <nav className="flex items-center gap-1">
      {items.map((item) => {
        const active = item.match(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              active ? "bg-brand-600 text-white" : "text-brand-700 hover:bg-brand-50"
            }`}
          >
            {item.label}
            {item.badge !== undefined && (
              <span
                className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                  active ? "bg-white text-brand-600" : "bg-rose-500 text-white"
                }`}
              >
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
