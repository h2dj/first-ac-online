-- CreateTable
CREATE TABLE "ImportedTransaction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bankName" TEXT NOT NULL,
    "accountNumber" TEXT,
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
    CONSTRAINT "ImportedTransaction_ledgerEntryId_fkey" FOREIGN KEY ("ledgerEntryId") REFERENCES "LedgerEntry" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "ImportedTransaction_ledgerEntryId_key" ON "ImportedTransaction"("ledgerEntryId");

-- CreateIndex
CREATE INDEX "ImportedTransaction_status_idx" ON "ImportedTransaction"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ImportedTransaction_transactionDate_transactionTime_balanceAfter_key" ON "ImportedTransaction"("transactionDate", "transactionTime", "balanceAfter");
