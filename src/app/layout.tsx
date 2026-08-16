import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { getOrganization } from "@/lib/actions/organization";

export const metadata: Metadata = {
  title: "First AC Online | 공익단체 회계관리",
  description: "소규모 공익단체를 위한 온라인 회계관리 프로그램",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const org = await getOrganization();

  return (
    <html lang="ko">
      <body>
        <div className="flex h-screen w-full overflow-hidden">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <header className="no-print flex h-14 flex-shrink-0 items-center justify-between border-b border-brand-100 bg-white px-6">
              <p className="text-sm font-semibold text-brand-900">{org.name}</p>
              <p className="text-xs text-brand-500">
                회계연도 시작: {org.fiscalYearStartMonth}월 {org.fiscalYearStartDay}일
              </p>
            </header>
            <main className="flex-1 overflow-y-auto px-6 py-6">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
