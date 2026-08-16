import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "First AC Online | 공익단체 회계관리",
  description: "소규모 공익단체를 위한 온라인 회계관리 프로그램",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
