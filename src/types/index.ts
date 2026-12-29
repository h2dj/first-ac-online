// SQLite에는 네이티브 enum이 없으므로, 분류값은 문자열 리터럴 유니언 타입으로 관리합니다.
export type AccountType = "INCOME" | "EXPENSE";
export type EntryType = "INCOME" | "EXPENSE";
export type ProjectStatus = "PLANNED" | "ACTIVE" | "CLOSED";
export type PaymentMethod = "CASH" | "TRANSFER" | "CARD" | "OTHER";

export const ACCOUNT_TYPES: AccountType[] = ["INCOME", "EXPENSE"];

// 계정과목 계층: 관(수입/지출, type 필드로 표현) - 항 - 목 - 세목
export type AccountLevel = "HANG" | "MOK" | "SEMOK";
export const ACCOUNT_LEVELS: AccountLevel[] = ["HANG", "MOK", "SEMOK"];
export const PROJECT_STATUSES: ProjectStatus[] = ["PLANNED", "ACTIVE", "CLOSED"];
export const PAYMENT_METHODS: PaymentMethod[] = ["CASH", "TRANSFER", "CARD", "OTHER"];

export type UserRole = "SYSTEM_ADMIN" | "ADMIN" | "STAFF" | "VIEWER";
export const USER_ROLES: UserRole[] = ["SYSTEM_ADMIN", "ADMIN", "STAFF", "VIEWER"];
// 단체 관리자가 "사용자 관리"에서 새 사용자를 만들 때 고를 수 있는 역할 (SYSTEM_ADMIN 제외)
export type OrgUserRole = "ADMIN" | "STAFF" | "VIEWER";
export const ORG_USER_ROLES: OrgUserRole[] = ["ADMIN", "STAFF", "VIEWER"];
export const ORG_ROLE_LABEL: Record<OrgUserRole, string> = {
  ADMIN: "관리자",
  STAFF: "실무자",
  VIEWER: "열람자",
};

export type FinancialAccountType = "BANK" | "CARD";
export const FINANCIAL_ACCOUNT_TYPES: FinancialAccountType[] = ["BANK", "CARD"];
