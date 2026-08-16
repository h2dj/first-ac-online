# First AC Online

소규모 공익단체를 위한 온라인 회계관리 프로그램입니다. 로그인 기반 사용자 관리, 원장 입력/조회,
수입·지출 결의서 작성(증빙 파일 첨부 포함), 사업(프로젝트)별 관리, 결산서(수지계산서) 생성 및
엑셀 내보내기, 단체 정보와 계정과목 설정 기능을 제공합니다.

## 주요 기능

- **로그인/사용자 관리**: 이메일·비밀번호 로그인, 세션 쿠키 기반 인증. 관리자(ADMIN)는
  `설정 > 사용자 관리`에서 실무자 계정을 발급·비활성화·삭제할 수 있고, 모든 사용자는
  `설정 > 내 계정`에서 비밀번호를 변경할 수 있습니다.
- **대시보드**: 올해 수입/지출/잔액, 진행중인 사업 수, 최근 원장 내역을 한눈에 확인
- **원장**: 전체 수입/지출 내역을 기간·계정과목·사업·검색어로 조회, 엑셀(xlsx)로 다운로드
- **수입/지출 결의서**: 결의서 번호(예: `EXP-2026-0001`)를 자동 채번하며 작성, 영수증 등
  증빙 파일 첨부(다중 업로드, 파일당 최대 15MB), 인쇄용 양식 제공
- **사업/프로젝트 관리**: 사업별 예산, 기간, 담당자 관리 및 사업별 수입/지출 집행 현황 확인
- **결산서(수지계산서)**: 기간·사업 조건으로 계정과목별 수입/지출 집계와 수지 차액을 생성,
  인쇄 및 엑셀 다운로드 지원
- **설정**: 단체 기본 정보(대표자, 고유번호, 후원계좌, 회계연도 등), 계정과목(수입/지출),
  사용자 계정 관리

## 기술 스택

- [Next.js](https://nextjs.org/) 16 (App Router, Server Actions)
- TypeScript, Tailwind CSS
- [Prisma](https://www.prisma.io/) + SQLite (파일 기반 데이터베이스, `prisma/dev.db`)
- 인증: 자체 구현 이메일/비밀번호 로그인 (Node `crypto.scrypt` 해시 + httpOnly 세션 쿠키)
- 파일 업로드: 로컬 디스크 저장(`storage/uploads`, 커밋 대상 아님), 인증된 사용자만 다운로드 가능
- 엑셀 내보내기: [ExcelJS](https://github.com/exceljs/exceljs)

## 시작하기

```bash
npm install

# .env 파일 생성 (DATABASE_URL 설정)
cp .env.example .env

# 데이터베이스 마이그레이션 + 기본 계정과목/단체정보/관리자 계정 시드
npx prisma migrate dev

# 개발 서버 실행
npm run dev
```

브라우저에서 http://localhost:3000 으로 접속하면 로그인 화면으로 이동합니다.

### 기본 관리자 계정

시드 스크립트가 최초 1회 관리자 계정을 생성합니다. `.env`에 `SEED_ADMIN_EMAIL` /
`SEED_ADMIN_PASSWORD` / `SEED_ADMIN_NAME`을 지정하지 않으면 아래 기본값이 사용됩니다.

- 이메일: `admin@example.org`
- 비밀번호: `changeme123!`

**로그인 후 `설정 > 내 계정`에서 반드시 비밀번호를 변경하세요.** 이후 필요한 실무자 계정은
관리자가 `설정 > 사용자 관리`에서 발급합니다.

### 기본 계정과목

시드 스크립트(`prisma/seed.ts`)가 아래 기본 계정과목을 생성합니다. 필요에 따라
`설정 > 계정과목` 메뉴(관리자 전용)에서 추가/수정/비활성화할 수 있습니다.

- 수입: 회비(411), 후원금(412), 보조금(413), 사업수입(414), 이자수익(415), 기타수입(419)
- 지출: 인건비(511), 사업비(512), 관리운영비(513), 임차료(514), 여비교통비(515), 회의비(516),
  인쇄홍보비(517), 수수료(518), 기타지출(519)

### 증빙 파일 업로드

수입/지출 결의서 작성·수정 화면에서 파일을 첨부할 수 있습니다. 업로드된 파일은 저장소
루트의 `storage/uploads/{원장항목ID}/` 아래에 저장되며(Git에는 포함되지 않음), 로그인한
사용자만 `/api/attachments/{id}` 경로로 내려받을 수 있습니다. 실행 스크립트(`.exe`, `.sh`,
`.html` 등) 확장자와 15MB를 초과하는 파일은 업로드가 차단됩니다.

### 엑셀 내보내기

- 원장(`/ledger`) 화면: 현재 검색/필터 조건 그대로 `엑셀 다운로드` 버튼으로 xlsx 파일을 받습니다.
- 결산서(`/reports`) 화면: 선택한 기간·사업 조건의 수지계산서를 xlsx로 받습니다.

## 스크립트

| 명령어 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 프로덕션 빌드 |
| `npm run start` | 빌드된 앱 실행 |
| `npm run typecheck` | TypeScript 타입 검사 |
| `npm run prisma:migrate` | 데이터베이스 마이그레이션 |
| `npm run prisma:seed` | 기본 데이터(계정과목/단체정보/관리자 계정) 시드 |
| `npm run db:reset` | 데이터베이스 초기화 후 재시드 |

## 데이터 모델

- `Organization`: 단체 정보 (단일 레코드)
- `Account`: 계정과목 (수입/지출 구분, 코드, 이름)
- `Project`: 사업/프로젝트 (예산, 기간, 담당자, 상태)
- `LedgerEntry`: 원장 항목 (결의서 번호, 날짜, 계정과목, 사업, 금액, 적요 등)
- `Attachment`: 원장 항목에 첨부된 증빙 파일
- `User` / `Session`: 로그인 계정과 세션

## 권한

- **ADMIN(관리자)**: 모든 기능 + 단체 정보/계정과목/사용자 계정 관리
- **STAFF(실무자)**: 원장 입력·조회, 결의서 작성, 사업 관리, 결산서 조회/내보내기
  (단체 정보·계정과목·사용자 관리 화면은 접근 불가)

## 보안

- 비밀번호는 Node `crypto.scrypt`로 해시하여 저장하며, 평문으로 저장/로그되지 않습니다.
- 로그인은 IP·이메일 기준으로 15분에 10회로 제한되어 무차별 대입(brute-force) 공격을
  완화합니다. (단일 프로세스 배포 기준의 인메모리 제한이며, 인스턴스를 여러 개로 수평
  확장하면 카운트가 공유되지 않으니 그 경우 Redis 등으로 교체하세요.)
- 세션 쿠키는 `httpOnly`이며, `NODE_ENV=production`일 때 `secure` 플래그가 자동으로
  붙습니다. **따라서 프로덕션은 반드시 HTTPS로 서비스해야 로그인이 정상 동작합니다.**
- 모든 응답에 `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`,
  `Strict-Transport-Security` 등 기본 보안 헤더가 적용됩니다(`next.config.js`).
- 첨부파일 업로드는 실행/스크립트 확장자를 차단하고 15MB 제한을 두며, 다운로드는
  로그인한 사용자만 가능합니다.

## 프로덕션 배포

### 1) Docker Compose로 배포 (권장)

가장 간단한 방법입니다. 저장소에 포함된 `Dockerfile`, `docker-compose.yml`이 빌드 →
마이그레이션 → 시드 → 서버 기동까지 자동으로 처리합니다.

```bash
docker compose up -d --build
```

- 컨테이너 시작 시 `docker-entrypoint.sh`가 `prisma migrate deploy`와 `prisma db seed`를
  먼저 실행한 뒤 서버를 기동합니다(이미 데이터가 있으면 시드는 아무 것도 하지 않는
  멱등 동작이라 재배포/재시작해도 안전합니다).
- SQLite 데이터베이스 파일과 첨부파일은 각각 `db-data`, `uploads-data`라는 명명된
  Docker 볼륨에 저장되어 컨테이너를 재생성해도 유지됩니다.
- 최초 배포 시 관리자 계정을 커스터마이즈하려면 `docker-compose.yml`의
  `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` 주석을 해제하세요.
- `/api/health`에 컨테이너 헬스체크가 연결되어 있어 `docker compose ps`로 상태를 바로
  확인할 수 있습니다.

> 이 컨테이너는 앱 서버만 담당합니다. HTTPS 종료는 앞단의 리버스 프록시(아래 3번)에서
> 처리하세요.

### 2) Node로 직접 배포 (Docker 미사용)

```bash
npm ci
cp .env.example .env   # DATABASE_URL, SEED_ADMIN_* 등 실제 값으로 수정
npx prisma migrate deploy
npx prisma db seed
npm run build
NODE_ENV=production npm run start
```

systemd/pm2 같은 프로세스 매니저로 `npm run start`(내부적으로 `next start`)를 상시
실행하고, 배포할 때마다 `git pull` → `npm ci` → `npx prisma migrate deploy` →
`npm run build` → 프로세스 재시작 순서를 거치면 됩니다.

### 3) HTTPS / 리버스 프록시

세션 쿠키가 `secure`이므로 프로덕션은 반드시 HTTPS 뒤에서 서비스해야 합니다. 자동
인증서 발급이 가장 쉬운 [Caddy](https://caddyserver.com/) 예시:

```
# Caddyfile
accounting.example.org {
    reverse_proxy localhost:3000
}
```

nginx를 쓴다면 `proxy_pass http://127.0.0.1:3000;`에 `X-Forwarded-For`/`X-Forwarded-Proto`
헤더를 전달하도록 설정하세요(로그인 실패 제한이 실제 클라이언트 IP를 인식하려면
`X-Forwarded-For`가 필요합니다).

### 4) 필수 환경변수

| 변수 | 설명 |
| --- | --- |
| `DATABASE_URL` | SQLite 파일 경로 (예: `file:./dev.db`, Docker에서는 `file:/app/data/dev.db`) |
| `NODE_ENV` | `production`으로 설정해야 세션 쿠키에 `secure` 플래그가 붙습니다 |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` / `SEED_ADMIN_NAME` | (선택) 최초 시드 시 생성되는 관리자 계정 커스터마이즈 |

### 5) 백업

정기적으로 아래 두 가지를 백업하세요. 서비스 중인 SQLite 파일을 그냥 복사하면 쓰기 중
손상될 수 있으므로 `sqlite3 dev.db ".backup backup.db"`처럼 온라인 백업 명령을 쓰거나,
잠깐 컨테이너를 멈추고 볼륨을 복사하는 방식을 권장합니다.

- 데이터베이스 파일 (`prisma/dev.db` 또는 Docker의 `db-data` 볼륨)
- 첨부파일 (`storage/uploads` 또는 Docker의 `uploads-data` 볼륨)

### 6) 확장성 참고

SQLite는 파일 하나에 쓰기가 직렬화되는 구조라(WAL 모드로 동시성을 개선해 두었습니다)
소규모 단체가 단일 인스턴스로 운영하기엔 충분하지만, 사용자·트래픽이 크게 늘거나
여러 서버 인스턴스로 수평 확장해야 한다면 PostgreSQL 등으로 전환을 검토하세요.
`prisma/schema.prisma`의 `datasource` provider를 `postgresql`로 바꾸고
`DATABASE_URL`을 연결 문자열로 지정한 뒤 `prisma migrate dev`로 마이그레이션을
재생성하면 됩니다(기존 SQLite 데이터는 별도 이관 스크립트가 필요합니다).

## 향후 확장 아이디어

- 결재선(다단계 승인) 워크플로
- 예산 대비 집행률 알림
- PDF 내보내기
- 복식부기(대차대조표) 지원
