import "server-only";

import { headers } from "next/headers";

/**
 * 아주 단순한 인메모리 슬라이딩 윈도우 rate limiter입니다.
 * 프로세스 하나짜리 소규모 배포를 전제로 하며, 서버가 재시작되거나
 * 인스턴스를 여러 개로 수평 확장하면 카운트가 공유되지 않습니다.
 * (여러 인스턴스로 확장할 경우 Redis 등 외부 저장소로 교체하세요.)
 */

export async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const forwardedFor = hdrs.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  return hdrs.get("x-real-ip") ?? "unknown";
}

type Attempt = { count: number; firstAttemptAt: number };

const WINDOW_MS = 15 * 60 * 1000; // 15분
const MAX_ATTEMPTS = 10;

const attempts = new Map<string, Attempt>();

// 메모리가 무한정 자라지 않도록 가끔 만료된 항목을 정리합니다.
let lastSweep = Date.now();
function sweepIfNeeded() {
  const now = Date.now();
  if (now - lastSweep < WINDOW_MS) return;
  lastSweep = now;
  for (const [key, entry] of attempts) {
    if (now - entry.firstAttemptAt > WINDOW_MS) attempts.delete(key);
  }
}

export function isRateLimited(key: string): boolean {
  sweepIfNeeded();
  const entry = attempts.get(key);
  if (!entry) return false;
  if (Date.now() - entry.firstAttemptAt > WINDOW_MS) {
    attempts.delete(key);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

export function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now - entry.firstAttemptAt > WINDOW_MS) {
    attempts.set(key, { count: 1, firstAttemptAt: now });
  } else {
    entry.count += 1;
  }
}

export function resetAttempts(key: string): void {
  attempts.delete(key);
}
