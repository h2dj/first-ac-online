import { PrismaClient } from "@prisma/client";

// Next.js 개발 모드에서 HMR로 인해 PrismaClient가 여러 번 생성되는 것을 방지합니다.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const isNewClient = !globalForPrisma.prisma;

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// SQLite는 기본적으로 쓰기 도중 다른 요청이 즉시 "database is locked" 오류를 받을 수 있습니다.
// WAL 모드는 읽기가 쓰기를 막지 않게 하고, busy_timeout은 잠시 대기 후 재시도하게 해
// 여러 사용자가 동시에 접속하는 프로덕션 환경에서 안정성을 크게 높여줍니다.
// PRAGMA는 현재 설정값을 결과 행으로 반환하므로 $executeRaw가 아닌 $queryRaw를 사용합니다.
if (isNewClient) {
  prisma
    .$queryRawUnsafe("PRAGMA journal_mode = WAL;")
    .then(() => prisma.$queryRawUnsafe("PRAGMA busy_timeout = 5000;"))
    .catch((err) => {
      console.error("[prisma] SQLite PRAGMA 설정 실패:", err);
    });
}
