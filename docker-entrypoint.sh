#!/bin/sh
set -e

echo "[entrypoint] 데이터베이스 마이그레이션 적용 중..."
npx prisma migrate deploy

echo "[entrypoint] 기본 데이터 확인/시드 중 (이미 있으면 건너뜁니다)..."
npx prisma db seed

echo "[entrypoint] 서버 시작..."
exec "$@"
