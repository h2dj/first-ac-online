-- 멀티테넌시 전환: 단체(Organization)를 여러 개 둘 수 있도록 하고, 기존의
-- 모든 데이터(기존에는 암묵적으로 단일 단체 소유였음)를 하나의 Organization에
-- 귀속시킵니다. Organization.id도 INTEGER에서 다른 모델과 통일된 TEXT로 바꿉니다
-- (기존 정수 id를 문자열로 그대로 재사용해 참조 무결성을 보장합니다).

PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;

-- Organization: id를 TEXT로, isActive 컬럼 추가
CREATE TABLE "new_Organization" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL DEFAULT '우리 공익단체',
    "ceoTitle" TEXT,
    "representative" TEXT,
    "registrationNumber" TEXT,
    "foundedOn" DATETIME,
    "address" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "bankName" TEXT,
    "bankAccount" TEXT,
    "bankAccountHolder" TEXT,
    "fiscalYearStartMonth" INTEGER NOT NULL DEFAULT 1,
    "fiscalYearStartDay" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Organization" ("id", "name", "ceoTitle", "representative", "registrationNumber", "foundedOn", "address", "phone", "email", "bankName", "bankAccount", "bankAccountHolder", "fiscalYearStartMonth", "fiscalYearStartDay", "isActive", "createdAt", "updatedAt")
SELECT CAST("id" AS TEXT), "name", "ceoTitle", "representative", "registrationNumber", "foundedOn", "address", "phone", "email", "bankName", "bankAccount", "bankAccountHolder", "fiscalYearStartMonth", "fiscalYearStartDay", true, "createdAt", "updatedAt" FROM "Organization";
DROP TABLE "Organization";
ALTER TABLE "new_Organization" RENAME TO "Organization";

-- Account: organizationId 추가, code 단일 unique → (organizationId, code) 복합 unique
CREATE TABLE "new_Account" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organizationId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Account_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Account" ("id", "organizationId", "code", "name", "type", "description", "isActive", "sortOrder", "createdAt", "updatedAt")
SELECT "id", (SELECT "id" FROM "Organization" ORDER BY "id" LIMIT 1), "code", "name", "type", "description", "isActive", "sortOrder", "createdAt", "updatedAt" FROM "Account";
DROP TABLE "Account";
ALTER TABLE "new_Account" RENAME TO "Account";
CREATE UNIQUE INDEX "Account_organizationId_code_key" ON "Account"("organizationId", "code");
CREATE INDEX "Account_organizationId_type_sortOrder_idx" ON "Account"("organizationId", "type", "sortOrder");

-- Project: organizationId 추가, code 단일 unique → (organizationId, code) 복합 unique
CREATE TABLE "new_Project" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organizationId" TEXT NOT NULL,
    "code" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "managerName" TEXT,
    "startDate" DATETIME,
    "endDate" DATETIME,
    "budget" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Project_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Project" ("id", "organizationId", "code", "name", "description", "managerName", "startDate", "endDate", "budget", "status", "createdAt", "updatedAt")
SELECT "id", (SELECT "id" FROM "Organization" ORDER BY "id" LIMIT 1), "code", "name", "description", "managerName", "startDate", "endDate", "budget", "status", "createdAt", "updatedAt" FROM "Project";
DROP TABLE "Project";
ALTER TABLE "new_Project" RENAME TO "Project";
CREATE UNIQUE INDEX "Project_organizationId_code_key" ON "Project"("organizationId", "code");
CREATE INDEX "Project_organizationId_idx" ON "Project"("organizationId");

-- FinancialAccount: organizationId 추가, accountNumber 단일 unique → (organizationId, accountNumber) 복합 unique
CREATE TABLE "new_FinancialAccount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organizationId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "bankName" TEXT,
    "accountNumber" TEXT,
    "cardCompany" TEXT,
    "cardNumberMasked" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "memo" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FinancialAccount_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_FinancialAccount" ("id", "organizationId", "type", "name", "bankName", "accountNumber", "cardCompany", "cardNumberMasked", "isActive", "memo", "createdAt", "updatedAt")
SELECT "id", (SELECT "id" FROM "Organization" ORDER BY "id" LIMIT 1), "type", "name", "bankName", "accountNumber", "cardCompany", "cardNumberMasked", "isActive", "memo", "createdAt", "updatedAt" FROM "FinancialAccount";
DROP TABLE "FinancialAccount";
ALTER TABLE "new_FinancialAccount" RENAME TO "FinancialAccount";
CREATE UNIQUE INDEX "FinancialAccount_organizationId_accountNumber_key" ON "FinancialAccount"("organizationId", "accountNumber");
CREATE INDEX "FinancialAccount_organizationId_type_idx" ON "FinancialAccount"("organizationId", "type");

-- LedgerEntry: organizationId 추가, voucherNo 단일 unique → (organizationId, voucherNo) 복합 unique
CREATE TABLE "new_LedgerEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organizationId" TEXT NOT NULL,
    "voucherNo" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "accountId" TEXT NOT NULL,
    "projectId" TEXT,
    "financialAccountId" TEXT,
    "amount" INTEGER NOT NULL,
    "counterparty" TEXT,
    "description" TEXT NOT NULL,
    "paymentMethod" TEXT NOT NULL DEFAULT 'TRANSFER',
    "drafterName" TEXT,
    "approverName" TEXT,
    "attachmentNote" TEXT,
    "memo" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "LedgerEntry_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "LedgerEntry_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "LedgerEntry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LedgerEntry_financialAccountId_fkey" FOREIGN KEY ("financialAccountId") REFERENCES "FinancialAccount" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_LedgerEntry" ("id", "organizationId", "voucherNo", "type", "date", "accountId", "projectId", "financialAccountId", "amount", "counterparty", "description", "paymentMethod", "drafterName", "approverName", "attachmentNote", "memo", "createdAt", "updatedAt")
SELECT "id", (SELECT "id" FROM "Organization" ORDER BY "id" LIMIT 1), "voucherNo", "type", "date", "accountId", "projectId", "financialAccountId", "amount", "counterparty", "description", "paymentMethod", "drafterName", "approverName", "attachmentNote", "memo", "createdAt", "updatedAt" FROM "LedgerEntry";
DROP TABLE "LedgerEntry";
ALTER TABLE "new_LedgerEntry" RENAME TO "LedgerEntry";
CREATE UNIQUE INDEX "LedgerEntry_organizationId_voucherNo_key" ON "LedgerEntry"("organizationId", "voucherNo");
CREATE INDEX "LedgerEntry_organizationId_type_date_idx" ON "LedgerEntry"("organizationId", "type", "date");
CREATE INDEX "LedgerEntry_projectId_idx" ON "LedgerEntry"("projectId");
CREATE INDEX "LedgerEntry_accountId_idx" ON "LedgerEntry"("accountId");
CREATE INDEX "LedgerEntry_financialAccountId_idx" ON "LedgerEntry"("financialAccountId");

-- ImportedTransaction: organizationId 추가, dedup unique에 organizationId 포함
CREATE TABLE "new_ImportedTransaction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organizationId" TEXT NOT NULL,
    "bankName" TEXT NOT NULL,
    "accountNumber" TEXT,
    "financialAccountId" TEXT,
    "sourceFileName" TEXT NOT NULL,
    "transactionDate" DATETIME NOT NULL,
    "transactionTime" TEXT,
    "type" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "balanceAfter" INTEGER,
    "description" TEXT,
    "counterparty" TEXT,
    "branch" TEXT,
    "memo" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "ledgerEntryId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ImportedTransaction_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ImportedTransaction_financialAccountId_fkey" FOREIGN KEY ("financialAccountId") REFERENCES "FinancialAccount" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ImportedTransaction_ledgerEntryId_fkey" FOREIGN KEY ("ledgerEntryId") REFERENCES "LedgerEntry" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_ImportedTransaction" ("id", "organizationId", "bankName", "accountNumber", "financialAccountId", "sourceFileName", "transactionDate", "transactionTime", "type", "amount", "balanceAfter", "description", "counterparty", "branch", "memo", "status", "ledgerEntryId", "createdAt", "updatedAt")
SELECT "id", (SELECT "id" FROM "Organization" ORDER BY "id" LIMIT 1), "bankName", "accountNumber", "financialAccountId", "sourceFileName", "transactionDate", "transactionTime", "type", "amount", "balanceAfter", "description", "counterparty", "branch", "memo", "status", "ledgerEntryId", "createdAt", "updatedAt" FROM "ImportedTransaction";
DROP TABLE "ImportedTransaction";
ALTER TABLE "new_ImportedTransaction" RENAME TO "ImportedTransaction";
CREATE UNIQUE INDEX "ImportedTransaction_ledgerEntryId_key" ON "ImportedTransaction"("ledgerEntryId");
CREATE INDEX "ImportedTransaction_organizationId_status_idx" ON "ImportedTransaction"("organizationId", "status");
CREATE INDEX "ImportedTransaction_financialAccountId_idx" ON "ImportedTransaction"("financialAccountId");
CREATE UNIQUE INDEX "ImportedTransaction_organizationId_transactionDate_transactionTime_balanceAfter_key" ON "ImportedTransaction"("organizationId", "transactionDate", "transactionTime", "balanceAfter");

-- User: organizationId 추가 (nullable, SYSTEM_ADMIN은 null). 기존 사용자는 모두
-- 기존 단일 단체 소속으로 귀속시킵니다.
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organizationId" TEXT,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'STAFF',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "User_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_User" ("id", "organizationId", "email", "passwordHash", "name", "role", "isActive", "createdAt", "updatedAt")
SELECT "id", (SELECT "id" FROM "Organization" ORDER BY "id" LIMIT 1), "email", "passwordHash", "name", "role", "isActive", "createdAt", "updatedAt" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "User_organizationId_idx" ON "User"("organizationId");

PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
