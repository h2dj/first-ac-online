-- 체크카드(카드)가 실제로 출금되는 통장을 연결할 수 있도록 FinancialAccount에
-- 자기참조 외래키를 추가합니다. 카드로 지출한 내역을 연결된 통장 기준으로도
-- 조회/집계할 수 있게 됩니다.
ALTER TABLE "FinancialAccount" ADD COLUMN "linkedBankAccountId" TEXT REFERENCES "FinancialAccount" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "FinancialAccount_linkedBankAccountId_idx" ON "FinancialAccount"("linkedBankAccountId");

-- 계좌이체 결의서 작성 시 입력한 은행수수료를 별도의 지출 결의서로 분리해 연결합니다.
ALTER TABLE "LedgerEntry" ADD COLUMN "bankFeeEntryId" TEXT REFERENCES "LedgerEntry" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE UNIQUE INDEX "LedgerEntry_bankFeeEntryId_key" ON "LedgerEntry"("bankFeeEntryId");
