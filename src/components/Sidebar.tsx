"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = {
  href: string;
  label: string;
  match?: (pathname: string) => boolean;
};

type NavGroup = {
  title: string;
  items: NavItem[];
};

const WRITE_ONLY_NAV_ITEMS: NavItem[] = [
  {
    href: "/vouchers/income/new",
    label: "수입 결의",
    match: (p) => p.startsWith("/vouchers/income"),
  },
  {
    href: "/vouchers/expense/new",
    label: "지출 결의",
    match: (p) => p.startsWith("/vouchers/expense"),
  },
];

function baseNavGroups(canEdit: boolean): NavGroup[] {
  return [
    {
      title: "회계",
      items: [
        { href: "/", label: "대시보드", match: (p) => p === "/" },
        {
          href: "/ledger",
          label: "원장",
          match: (p) => p.startsWith("/ledger") && !p.startsWith("/ledger/import"),
        },
        {
          href: "/ledger/import",
          label: "은행거래 가져오기",
          match: (p) => p.startsWith("/ledger/import"),
        },
        ...(canEdit ? WRITE_ONLY_NAV_ITEMS : []),
      ],
    },
    {
      title: "사업 관리",
      items: [{ href: "/projects", label: "사업/프로젝트", match: (p) => p.startsWith("/projects") }],
    },
    {
      title: "보고서",
      items: [
        { href: "/reports", label: "결산서", match: (p) => p.startsWith("/reports") },
        { href: "/counterparties", label: "거래처별 현황", match: (p) => p.startsWith("/counterparties") },
      ],
    },
  ];
}

const SETTINGS_ITEMS: NavItem[] = [
  {
    href: "/settings/organization",
    label: "단체 정보",
    match: (p) => p.startsWith("/settings/organization"),
  },
  {
    href: "/settings/accounts",
    label: "계정과목",
    match: (p) => p.startsWith("/settings/accounts"),
  },
  {
    href: "/settings/profile",
    label: "내 계정",
    match: (p) => p.startsWith("/settings/profile"),
  },
];

const ADMIN_SETTINGS_ITEM: NavItem = {
  href: "/settings/users",
  label: "사용자 관리",
  match: (p) => p.startsWith("/settings/users"),
};

const ADMIN_FINANCIAL_ACCOUNTS_ITEM: NavItem = {
  href: "/settings/financial-accounts",
  label: "통장/카드 관리",
  match: (p) => p.startsWith("/settings/financial-accounts"),
};

const ADMIN_LEGACY_IMPORT_ITEM: NavItem = {
  href: "/settings/legacy-import",
  label: "처음엑셀회계 가져오기",
  match: (p) => p.startsWith("/settings/legacy-import"),
};

export default function Sidebar({ isAdmin, canEdit }: { isAdmin: boolean; canEdit: boolean }) {
  const pathname = usePathname();
  const navGroups: NavGroup[] = [
    ...baseNavGroups(canEdit),
    {
      title: "설정",
      items: isAdmin
        ? [...SETTINGS_ITEMS, ADMIN_FINANCIAL_ACCOUNTS_ITEM, ADMIN_LEGACY_IMPORT_ITEM, ADMIN_SETTINGS_ITEM]
        : SETTINGS_ITEMS,
    },
  ];

  return (
    <aside className="no-print flex h-full w-60 flex-shrink-0 flex-col border-r border-brand-100 bg-white">
      <div className="flex items-center gap-2 border-b border-brand-100 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
          회
        </div>
        <div>
          <p className="text-sm font-bold text-brand-900">First AC Online</p>
          <p className="text-xs text-brand-600">공익단체 회계관리</p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {navGroups.map((group) => (
          <div key={group.title}>
            <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-brand-400">
              {group.title}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active = item.match ? item.match(pathname) : pathname === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`block rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                        active
                          ? "bg-brand-600 text-white"
                          : "text-brand-800 hover:bg-brand-50"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
