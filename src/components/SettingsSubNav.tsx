"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type SubNavItem = { href: string; label: string };

const ADMIN_ITEMS: SubNavItem[] = [
  { href: "/settings/organization", label: "단체 정보" },
  { href: "/settings/accounts", label: "계정과목" },
  { href: "/settings/financial-accounts", label: "통장/카드 관리" },
  { href: "/settings/legacy-import", label: "처음엑셀회계 가져오기" },
  { href: "/settings/users", label: "사용자 관리" },
];

const PROFILE_ITEM: SubNavItem = { href: "/settings/profile", label: "내 계정" };

export default function SettingsSubNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const items = isAdmin ? [...ADMIN_ITEMS, PROFILE_ITEM] : [PROFILE_ITEM];

  return (
    <div className="mb-6 flex flex-wrap gap-1 border-b border-brand-100 pb-3">
      {items.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              active ? "bg-brand-600 text-white" : "text-brand-700 hover:bg-brand-50"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
