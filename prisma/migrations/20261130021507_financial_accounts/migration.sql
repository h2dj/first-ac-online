-- CreateTable
CREATE TABLE "FinancialAccount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "bankName" TEXT,
    "accountNumber" TEXT,
    "cardCompany" TEXT,
    "cardNumberMasked" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "memo" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ImportedTransaction" (
    "id" TEXT NOT NULL PRIMARY KEY,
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
    CONSTRAINT "ImportedTransaction_financialAccountId_fkey" FOREIGN KEY ("financialAccountId") REFERENCES "FinancialAccount" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ImportedTransaction_ledgerEntryId_fkey" FOREIGN KEY ("ledgerEntryId") REFERENCES "LedgerEntry" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_ImportedTransaction" ("accountNumber", "amount", "balanceAfter", "bankName", "branch", "counterparty", "createdAt", "description", "id", "ledgerEntryId", "memo", "sourceFileName", "status", "transactionDate", "transactionTime", "type", "updatedAt") SELECT "accountNumber", "amount", "balanceAfter", "bankName", "branch", "counterparty", "createdAt", "description", "id", "ledgerEntryId", "memo", "sourceFileName", "status", "transactionDate", "transactionTime", "type", "updatedAt" FROM "ImportedTransaction";
DROP TABLE "ImportedTransaction";
ALTER TABLE "new_ImportedTransaction" RENAME TO "ImportedTransaction";
CREATE UNIQUE INDEX "ImportedTransaction_ledgerEntryId_key" ON "ImportedTransaction"("ledgerEntryId");
CREATE INDEX "ImportedTransaction_status_idx" ON "ImportedTransaction"("status");
CREATE INDEX "ImportedTransaction_financialAccountId_idx" ON "ImportedTransaction"("financialAccountId");
CREATE UNIQUE INDEX "ImportedTransaction_transactionDate_transactionTime_balanceAfter_key" ON "ImportedTransaction"("transactionDate", "transactionTime", "balanceAfter");
CREATE TABLE "new_LedgerEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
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
    CONSTRAINT "LedgerEntry_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "LedgerEntry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LedgerEntry_financialAccountId_fkey" FOREIGN KEY ("financialAccountId") REFERENCES "FinancialAccount" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_LedgerEntry" ("accountId", "amount", "approverName", "attachmentNote", "counterparty", "createdAt", "date", "description", "drafterName", "id", "memo", "paymentMethod", "projectId", "type", "updatedAt", "voucherNo") SELECT "accountId", "amount", "approverName", "attachmentNote", "counterparty", "createdAt", "date", "description", "drafterName", "id", "memo", "paymentMethod", "projectId", "type", "updatedAt", "voucherNo" FROM "LedgerEntry";
DROP TABLE "LedgerEntry";
ALTER TABLE "new_LedgerEntry" RENAME TO "LedgerEntry";
CREATE UNIQUE INDEX "LedgerEntry_voucherNo_key" ON "LedgerEntry"("voucherNo");
CREATE INDEX "LedgerEntry_type_date_idx" ON "LedgerEntry"("type", "date");
CREATE INDEX "LedgerEntry_projectId_idx" ON "LedgerEntry"("projectId");
CREATE INDEX "LedgerEntry_accountId_idx" ON "LedgerEntry"("accountId");
CREATE INDEX "LedgerEntry_financialAccountId_idx" ON "LedgerEntry"("financialAccountId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "FinancialAccount_accountNumber_key" ON "FinancialAccount"("accountNumber");

-- CreateIndex
CREATE INDEX "FinancialAccount_type_idx" ON "FinancialAccount"("type");
