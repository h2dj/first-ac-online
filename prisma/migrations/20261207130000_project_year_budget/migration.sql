-- 사업 예산을 연도별로 관리하도록 변경: 지금까지 사업(Project) 하나당 하나였던
-- 전체 예산(budget)을 ProjectYearBudget으로 분리해, 여러 해에 걸친 사업도
-- 해마다 예산/집행 실적을 따로 설정·비교할 수 있도록 합니다. 기존에 입력된
-- 단일 예산 값은 사업 시작연도(없으면 등록일 연도) 예산으로 이전합니다.

PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;

-- CreateTable
CREATE TABLE "ProjectYearBudget" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "budget" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ProjectYearBudget_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "ProjectYearBudget_projectId_year_key" ON "ProjectYearBudget"("projectId", "year");
CREATE INDEX "ProjectYearBudget_projectId_idx" ON "ProjectYearBudget"("projectId");

-- 기존 Project.budget(전체 기간 단일 예산)을 연도별 예산으로 이전합니다.
INSERT INTO "ProjectYearBudget" ("id", "projectId", "year", "budget", "createdAt", "updatedAt")
SELECT lower(hex(randomblob(16))), "id",
       CAST(strftime('%Y', COALESCE("startDate", "createdAt") / 1000, 'unixepoch') AS INTEGER),
       "budget", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Project"
WHERE "budget" IS NOT NULL;

-- Project: 단일 budget 컬럼 제거 (연도별 예산으로 대체)
CREATE TABLE "new_Project" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organizationId" TEXT NOT NULL,
    "code" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "managerName" TEXT,
    "startDate" DATETIME,
    "endDate" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Project_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Project" ("id", "organizationId", "code", "name", "description", "managerName", "startDate", "endDate", "status", "createdAt", "updatedAt")
SELECT "id", "organizationId", "code", "name", "description", "managerName", "startDate", "endDate", "status", "createdAt", "updatedAt" FROM "Project";
DROP TABLE "Project";
ALTER TABLE "new_Project" RENAME TO "Project";
CREATE UNIQUE INDEX "Project_organizationId_code_key" ON "Project"("organizationId", "code");
CREATE INDEX "Project_organizationId_idx" ON "Project"("organizationId");

PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
