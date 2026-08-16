import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * 배포 환경(컨테이너 헬스체크, 로드밸런서, 업타임 모니터링)에서 사용하는
 * 공개 헬스체크 엔드포인트입니다. 인증이 필요 없고, DB 연결만 확인합니다.
 */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok" });
  } catch {
    return NextResponse.json({ status: "error", message: "database unreachable" }, { status: 503 });
  }
}
