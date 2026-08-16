export function formatWon(amount: number): string {
  return new Intl.NumberFormat("ko-KR").format(amount) + "원";
}

export function formatNumber(amount: number): string {
  return new Intl.NumberFormat("ko-KR").format(amount);
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function toDateInputValue(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const tzOffset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tzOffset).toISOString().slice(0, 10);
}

export function todayInputValue(): string {
  return toDateInputValue(new Date());
}

export const ENTRY_TYPE_LABEL: Record<string, string> = {
  INCOME: "수입",
  EXPENSE: "지출",
};

export const ACCOUNT_TYPE_LABEL: Record<string, string> = {
  INCOME: "수입",
  EXPENSE: "지출",
};

export const PROJECT_STATUS_LABEL: Record<string, string> = {
  PLANNED: "예정",
  ACTIVE: "진행중",
  CLOSED: "종료",
};

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  CASH: "현금",
  TRANSFER: "계좌이체",
  CARD: "카드",
  OTHER: "기타",
};
