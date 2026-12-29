import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold text-brand-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-brand-600">{description}</p>}
      </div>
      {action && <div className="w-full sm:w-auto sm:flex-shrink-0">{action}</div>}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-brand-100 bg-white p-5 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

export function Badge({ type }: { type: "INCOME" | "EXPENSE" }) {
  const isIncome = type === "INCOME";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        isIncome ? "bg-brand-100 text-brand-700" : "bg-rose-100 text-rose-700"
      }`}
    >
      {isIncome ? "수입" : "지출"}
    </span>
  );
}

const PROJECT_STATUS_STYLE: Record<string, string> = {
  PLANNED: "bg-amber-100 text-amber-700",
  ACTIVE: "bg-brand-100 text-brand-700",
  CLOSED: "bg-brand-50 text-brand-400",
};

const PROJECT_STATUS_TEXT: Record<string, string> = {
  PLANNED: "예정",
  ACTIVE: "진행중",
  CLOSED: "종료",
};

export function ProjectStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        PROJECT_STATUS_STYLE[status] ?? "bg-brand-50 text-brand-400"
      }`}
    >
      {PROJECT_STATUS_TEXT[status] ?? status}
    </span>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "positive" | "negative";
}) {
  const toneClass =
    tone === "positive" ? "text-brand-700" : tone === "negative" ? "text-rose-600" : "text-brand-900";
  return (
    <Card>
      <p className="text-xs font-medium text-brand-500">{label}</p>
      <p className={`mt-2 text-2xl font-bold ${toneClass}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-brand-400">{hint}</p>}
    </Card>
  );
}

export function PrimaryButton({
  href,
  children,
  type = "button",
}: {
  href?: string;
  children: ReactNode;
  type?: "button" | "submit";
}) {
  const className =
    "inline-flex items-center justify-center rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700";
  if (href) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={className}>
      {children}
    </button>
  );
}

export function SecondaryButton({
  href,
  children,
  type = "button",
}: {
  href?: string;
  children: ReactNode;
  type?: "button" | "submit";
}) {
  const className =
    "inline-flex items-center justify-center rounded-md border border-brand-200 bg-white px-4 py-2 text-sm font-semibold text-brand-800 shadow-sm transition-colors hover:bg-brand-50";
  if (href) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={className}>
      {children}
    </button>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-brand-200 bg-brand-50/40 py-12 text-sm text-brand-500">
      {message}
    </div>
  );
}
