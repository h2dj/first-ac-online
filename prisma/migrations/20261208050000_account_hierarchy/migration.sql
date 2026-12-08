-- 계정과목에 관(수입/지출)-항-목-세목 계층 구조를 추가합니다. 관은 기존 type
-- 필드로 이미 표현되어 있으므로, 항(최상위)-목-세목을 자기참조(parentId)와
-- level 컬럼으로 표현합니다. 기존에 등록된 계정과목은 모두 "항"(최상위) 레벨로
-- 간주하며, 단체별 관리자가 그 아래에 목/세목을 추가해 더 세분화할 수 있습니다.

ALTER TABLE "Account" ADD COLUMN "level" TEXT NOT NULL DEFAULT 'HANG';
ALTER TABLE "Account" ADD COLUMN "parentId" TEXT REFERENCES "Account" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "Account_parentId_idx" ON "Account"("parentId");
