# First AC Online - 프로덕션 이미지
# 소규모 단일 인스턴스 배포를 전제로 devDependencies(tsx 등 시드 스크립트 실행에 필요)를
# 그대로 포함하는 단순한 구성입니다. 이미지 크기보다 운영 단순성을 우선했습니다.

FROM node:22-slim AS build
WORKDIR /app

# Prisma의 SQLite 쿼리 엔진이 Debian 이미지에서 필요로 합니다.
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# prisma generate/next build은 실제 DB에 연결하지 않지만, 스키마의 datasource url이
# 참조하는 DATABASE_URL 환경변수가 정의되어 있어야 합니다. 런타임 값은
# docker-compose/실행 시 -e 로 이 기본값을 덮어씁니다.
ENV DATABASE_URL="file:./dev.db"
RUN npx prisma generate
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build


FROM node:22-slim AS runner
WORKDIR /app

RUN apt-get update -y && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=build /app ./

RUN mkdir -p /app/data /app/storage/uploads \
  && chown -R nextjs:nodejs /app

COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh

USER nextjs

EXPOSE 3000

ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["npm", "run", "start"]
