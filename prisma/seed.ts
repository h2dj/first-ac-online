import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";

const prisma = new PrismaClient();

const SEED_ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@example.org";
const SEED_ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "changeme123!";
const SEED_ADMIN_NAME = process.env.SEED_ADMIN_NAME ?? "관리자";

const defaultAccounts = [
  // 수입 계정과목
  { code: "411", name: "회비", type: "INCOME" as const, sortOrder: 1, description: "회원이 납부하는 정기/비정기 회비" },
  { code: "412", name: "후원금", type: "INCOME" as const, sortOrder: 2, description: "개인·기업 후원금" },
  { code: "413", name: "보조금", type: "INCOME" as const, sortOrder: 3, description: "정부·지자체 보조금" },
  { code: "414", name: "사업수입", type: "INCOME" as const, sortOrder: 4, description: "수익사업 및 프로그램 참가비 등" },
  { code: "415", name: "이자수익", type: "INCOME" as const, sortOrder: 5, description: "예금 이자 등 금융수익" },
  { code: "419", name: "기타수입", type: "INCOME" as const, sortOrder: 9, description: "기타 잡수입" },
  // 지출 계정과목
  { code: "511", name: "인건비", type: "EXPENSE" as const, sortOrder: 1, description: "급여, 4대보험, 퇴직급여 등" },
  { code: "512", name: "사업비", type: "EXPENSE" as const, sortOrder: 2, description: "사업/프로젝트 직접 집행 비용" },
  { code: "513", name: "관리운영비", type: "EXPENSE" as const, sortOrder: 3, description: "사무실 운영에 필요한 일반관리비" },
  { code: "514", name: "임차료", type: "EXPENSE" as const, sortOrder: 4, description: "사무실/시설 임차료" },
  { code: "515", name: "여비교통비", type: "EXPENSE" as const, sortOrder: 5, description: "출장비, 교통비" },
  { code: "516", name: "회의비", type: "EXPENSE" as const, sortOrder: 6, description: "회의, 워크숍 관련 비용" },
  { code: "517", name: "인쇄홍보비", type: "EXPENSE" as const, sortOrder: 7, description: "인쇄, 홍보, 디자인 비용" },
  { code: "518", name: "수수료", type: "EXPENSE" as const, sortOrder: 8, description: "송금·결제 수수료 등" },
  { code: "519", name: "기타지출", type: "EXPENSE" as const, sortOrder: 9, description: "기타 잡지출" },
];

async function main() {
  const orgCount = await prisma.organization.count();
  if (orgCount === 0) {
    await prisma.organization.create({
      data: {
        name: "우리 공익단체",
        fiscalYearStartMonth: 1,
        fiscalYearStartDay: 1,
      },
    });
    console.log("✔ 기본 단체 정보를 생성했습니다.");
  }

  for (const account of defaultAccounts) {
    await prisma.account.upsert({
      where: { code: account.code },
      update: {},
      create: account,
    });
  }
  console.log(`✔ 기본 계정과목 ${defaultAccounts.length}개를 확인/생성했습니다.`);

  const userCount = await prisma.user.count();
  if (userCount === 0) {
    await prisma.user.create({
      data: {
        email: SEED_ADMIN_EMAIL,
        name: SEED_ADMIN_NAME,
        role: "ADMIN",
        passwordHash: hashPassword(SEED_ADMIN_PASSWORD),
      },
    });
    console.log("✔ 기본 관리자 계정을 생성했습니다.");
    console.log(`  이메일: ${SEED_ADMIN_EMAIL}`);
    console.log(`  비밀번호: ${SEED_ADMIN_PASSWORD}`);
    console.log("  ⚠ 로그인 후 반드시 비밀번호를 변경하세요.");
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
