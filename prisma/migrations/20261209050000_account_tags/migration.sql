-- CreateTable
CREATE TABLE "AccountTag" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AccountTag_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "_AccountTags" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_AccountTags_A_fkey" FOREIGN KEY ("A") REFERENCES "Account" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_AccountTags_B_fkey" FOREIGN KEY ("B") REFERENCES "AccountTag" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "AccountTag_organizationId_idx" ON "AccountTag"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "AccountTag_organizationId_name_key" ON "AccountTag"("organizationId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "_AccountTags_AB_unique" ON "_AccountTags"("A", "B");

-- CreateIndex
CREATE INDEX "_AccountTags_B_index" ON "_AccountTags"("B");
