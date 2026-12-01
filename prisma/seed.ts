import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { DEFAULT_ACCOUNTS } from "../src/lib/defaultAccounts";

const prisma = new PrismaClient();

const SEED_ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@example.org";
const SEED_ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "changeme123!";
const SEED_ADMIN_NAME = process.env.SEED_ADMIN_NAME ?? "관리자";

const SEED_SYSTEM_ADMIN_EMAIL = process.env.SEED_SYSTEM_ADMIN_EMAIL ?? "root@example.org";
const SEED_SYSTEM_ADMIN_PASSWORD = process.env.SEED_SYSTEM_ADMIN_PASSWORD ?? "changeme123!";
const SEED_SYSTEM_ADMIN_NAME = process.env.SEED_SYSTEM_ADMIN_NAME ?? "시스템 관리자";

async function main() {
  // 시스템 관리자(공동체IT 계정): 특정 단체에 속하지 않고, 단체 생성/정지만 담당합니다.
  const systemAdminCount = await prisma.user.count({ where: { role: "SYSTEM_ADMIN" } });
  if (systemAdminCount === 0) {
    await prisma.user.create({
      data: {
        email: SEED_SYSTEM_ADMIN_EMAIL,
        name: SEED_SYSTEM_ADMIN_NAME,
        role: "SYSTEM_ADMIN",
        passwordHash: hashPassword(SEED_SYSTEM_ADMIN_PASSWORD),
      },
    });
    console.log("✔ 시스템 관리자 계정을 생성했습니다.");
    console.log(`  이메일: ${SEED_SYSTEM_ADMIN_EMAIL}`);
    console.log(`  비밀번호: ${SEED_SYSTEM_ADMIN_PASSWORD}`);
    console.log("  ⚠ 로그인 후 반드시 비밀번호를 변경하세요. (단체 생성은 /system 에서 합니다)");
  }

  // 처음 설치 시 둘러볼 수 있도록 기본 단체 1개 + 그 소속 관리자/계정과목을 만듭니다.
  // 이미 단체가 있으면(기존 설치를 마이그레이션한 경우 포함) 아무 것도 하지 않습니다.
  const orgCount = await prisma.organization.count();
  if (orgCount === 0) {
    const org = await prisma.organization.create({
      data: { name: "우리 공익단체", fiscalYearStartMonth: 1, fiscalYearStartDay: 1 },
    });
    console.log("✔ 기본 단체를 생성했습니다.");

    await prisma.user.create({
      data: {
        organizationId: org.id,
        email: SEED_ADMIN_EMAIL,
        name: SEED_ADMIN_NAME,
        role: "ADMIN",
        passwordHash: hashPassword(SEED_ADMIN_PASSWORD),
      },
    });
    console.log("✔ 기본 단체의 관리자 계정을 생성했습니다.");
    console.log(`  이메일: ${SEED_ADMIN_EMAIL}`);
    console.log(`  비밀번호: ${SEED_ADMIN_PASSWORD}`);
    console.log("  ⚠ 로그인 후 반드시 비밀번호를 변경하세요.");

    for (const account of DEFAULT_ACCOUNTS) {
      await prisma.account.upsert({
        where: { organizationId_code: { organizationId: org.id, code: account.code } },
        update: {},
        create: { ...account, organizationId: org.id },
      });
    }
    console.log(`✔ 기본 단체에 기본 계정과목 ${DEFAULT_ACCOUNTS.length}개를 생성했습니다.`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
