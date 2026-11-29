#!/usr/bin/env bash
set -euo pipefail

# First AC Online - SQLite + 첨부파일을 S3로 백업하는 스크립트
# AWS EC2 호스트에서 cron으로 주기 실행하는 것을 전제로 합니다.
#
# 사전 준비:
#   1. S3 버킷 생성: aws s3 mb s3://<버킷이름>
#   2. 이 EC2 인스턴스에 해당 버킷 쓰기 권한이 있는 IAM 역할을 연결하거나
#      (권장: 정적 키 대신 인스턴스 프로파일 사용) aws configure로 자격증명 설정
#   3. S3_BUCKET, PROJECT_DIR 값을 환경에 맞게 아래에서 수정하거나 환경변수로 전달
#
# crontab -e 에 추가하는 예시 (매일 새벽 3시 실행):
#   0 3 * * * /opt/first-ac-online/deploy/aws/backup-to-s3.sh >> /var/log/fac-backup.log 2>&1

S3_BUCKET="${S3_BUCKET:?S3_BUCKET 환경변수를 설정하세요 (예: s3://my-org-fac-backups)}"
PROJECT_DIR="${PROJECT_DIR:-/opt/first-ac-online}"
RETAIN_DAYS="${RETAIN_DAYS:-30}"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
WORK_DIR="$(mktemp -d)"

cleanup() {
  rm -rf "$WORK_DIR"
  docker compose exec -T app rm -f /tmp/dev-backup.db /tmp/uploads.tar.gz 2>/dev/null || true
}
trap cleanup EXIT

cd "$PROJECT_DIR"

echo "[backup] SQLite 온라인 백업 생성 중 (VACUUM INTO, 서비스 중단 없이 안전)..."
docker compose exec -T app node -e "
  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();
  prisma.\$executeRawUnsafe(\"VACUUM INTO '/tmp/dev-backup.db'\")
    .then(() => prisma.\$disconnect())
    .catch((e) => { console.error(e); process.exit(1); });
"
docker compose cp app:/tmp/dev-backup.db "$WORK_DIR/dev.db"

echo "[backup] 첨부파일 아카이브 생성 중..."
docker compose exec -T app tar -C /app/storage -czf /tmp/uploads.tar.gz uploads
docker compose cp app:/tmp/uploads.tar.gz "$WORK_DIR/uploads.tar.gz"

echo "[backup] S3로 업로드 중 (${S3_BUCKET})..."
aws s3 cp "$WORK_DIR/dev.db" "$S3_BUCKET/db/${TIMESTAMP}-dev.db"
aws s3 cp "$WORK_DIR/uploads.tar.gz" "$S3_BUCKET/uploads/${TIMESTAMP}-uploads.tar.gz"

echo "[backup] ${RETAIN_DAYS}일보다 오래된 백업 정리 중..."
CUTOFF="$(date -d "-${RETAIN_DAYS} days" +%Y%m%d)"
for prefix in db uploads; do
  aws s3 ls "$S3_BUCKET/$prefix/" | awk '{print $4}' | while read -r key; do
    [ -z "$key" ] && continue
    file_date="${key:0:8}"
    if [[ "$file_date" < "$CUTOFF" ]]; then
      aws s3 rm "$S3_BUCKET/$prefix/$key"
    fi
  done
done

echo "[backup] 완료: ${TIMESTAMP}"
