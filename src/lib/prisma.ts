import { PrismaClient } from "@prisma/client";

// Next.js 개발 모드에서 HMR로 인해 PrismaClient가 여러 번 생성되는 것을 방지합니다.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
