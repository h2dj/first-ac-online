-- 거래처(Counterparty)를 별도 객체로 분리: 지금까지 LedgerEntry.counterparty에
-- 자유 입력 문자열로만 저장하던 거래처를, 단체별로 독립된 거래처 레코드로 바꿔
-- 거래처별 원장/결산 조회가 가능하도록 합니다. 기존에 입력된 문자열은 단체별로
-- 중복 없이 거래처 레코드를 만들고, LedgerEntry는 그 레코드를 참조하도록
-- 연결합니다(값이 같은 문자열은 같은 거래처로 합쳐집니다).

PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;

-- CreateTable
CREATE TABLE "Counterparty" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Counterparty_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Counterparty_organizationId_name_key" ON "Counterparty"("organizationId", "name");
CREATE INDEX "Counterparty_organizationId_idx" ON "Counterparty"("organizationId");

-- 기존 LedgerEntry.counterparty 문자열에서 단체별로 중복 없는 거래처 레코드를 만듭니다.
INSERT INTO "Counterparty" ("id", "organizationId", "name", "createdAt", "updatedAt")
SELECT lower(hex(randomblob(16))), "organizationId", "counterparty", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM (
  SELECT DISTINCT "organizationId", "counterparty"
  FROM "LedgerEntry"
  WHERE "counterparty" IS NOT NULL AND trim("counterparty") != ''
);

-- LedgerEntry: counterparty(자유 입력 문자열) → counterpartyId(거래처 FK)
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
    "counterpartyId" TEXT,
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
    CONSTRAINT "LedgerEntry_financialAccountId_fkey" FOREIGN KEY ("financialAccountId") REFERENCES "FinancialAccount" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LedgerEntry_counterpartyId_fkey" FOREIGN KEY ("counterpartyId") REFERENCES "Counterparty" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_LedgerEntry" ("id", "organizationId", "voucherNo", "type", "date", "accountId", "projectId", "financialAccountId", "amount", "counterpartyId", "description", "paymentMethod", "drafterName", "approverName", "attachmentNote", "memo", "createdAt", "updatedAt")
SELECT le."id", le."organizationId", le."voucherNo", le."type", le."date", le."accountId", le."projectId", le."financialAccountId", le."amount",
       cp."id", le."description", le."paymentMethod", le."drafterName", le."approverName", le."attachmentNote", le."memo", le."createdAt", le."updatedAt"
FROM "LedgerEntry" le
LEFT JOIN "Counterparty" cp ON cp."organizationId" = le."organizationId" AND cp."name" = le."counterparty";
DROP TABLE "LedgerEntry";
ALTER TABLE "new_LedgerEntry" RENAME TO "LedgerEntry";
CREATE UNIQUE INDEX "LedgerEntry_organizationId_voucherNo_key" ON "LedgerEntry"("organizationId", "voucherNo");
CREATE INDEX "LedgerEntry_organizationId_type_date_idx" ON "LedgerEntry"("organizationId", "type", "date");
CREATE INDEX "LedgerEntry_projectId_idx" ON "LedgerEntry"("projectId");
CREATE INDEX "LedgerEntry_accountId_idx" ON "LedgerEntry"("accountId");
CREATE INDEX "LedgerEntry_financialAccountId_idx" ON "LedgerEntry"("financialAccountId");
CREATE INDEX "LedgerEntry_counterpartyId_idx" ON "LedgerEntry"("counterpartyId");

PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
