// SQLite에는 네이티브 enum이 없으므로, 분류값은 문자열 리터럴 유니언 타입으로 관리합니다.
export type AccountType = "INCOME" | "EXPENSE";
export type EntryType = "INCOME" | "EXPENSE";
export type ProjectStatus = "PLANNED" | "ACTIVE" | "CLOSED";
export type PaymentMethod = "CASH" | "TRANSFER" | "CARD" | "OTHER";

export const ACCOUNT_TYPES: AccountType[] = ["INCOME", "EXPENSE"];
export const PROJECT_STATUSES: ProjectStatus[] = ["PLANNED", "ACTIVE", "CLOSED"];
export const PAYMENT_METHODS: PaymentMethod[] = ["CASH", "TRANSFER", "CARD", "OTHER"];

export type UserRole = "ADMIN" | "STAFF";
export const USER_ROLES: UserRole[] = ["ADMIN", "STAFF"];

export type FinancialAccountType = "BANK" | "CARD";
export const FINANCIAL_ACCOUNT_TYPES: FinancialAccountType[] = ["BANK", "CARD"];
