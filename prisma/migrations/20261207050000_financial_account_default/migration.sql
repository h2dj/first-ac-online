-- 통장/카드에 "기본값" 개념을 추가합니다. 유형(통장/카드)별로 단체마다 하나씩
-- 기본값을 둘 수 있고, 결의서/은행거래 가져오기에서 자동으로 선택됩니다.

-- AlterTable
ALTER TABLE "FinancialAccount" ADD COLUMN "isDefault" BOOLEAN NOT NULL DEFAULT false;

-- 기존에 등록된 통장/카드가 있으면, 단체+유형별로 가장 먼저 등록된 것을 기본값으로 지정합니다.
UPDATE "FinancialAccount"
SET "isDefault" = true
WHERE "id" IN (
  SELECT fa."id"
  FROM "FinancialAccount" fa
  WHERE fa."id" = (
    SELECT fa2."id"
    FROM "FinancialAccount" fa2
    WHERE fa2."organizationId" = fa."organizationId" AND fa2."type" = fa."type"
    ORDER BY fa2."createdAt" ASC, fa2."id" ASC
    LIMIT 1
  )
);
