# First AC Online

소규모 공익단체를 위한 온라인 회계관리 프로그램입니다. 하나의 시스템에 **여러 단체가 각자
격리된 데이터로 함께 사용**할 수 있는 멀티테넌시 구조이며, 로그인 기반 사용자 관리, 원장
입력/조회, 수입·지출 결의서 작성(증빙 파일 첨부 포함), 사업(프로젝트)별 관리,
결산서(수지계산서) 생성 및 엑셀 내보내기, 단체 정보와 계정과목 설정 기능을 제공합니다.

## 역할

- **SYSTEM_ADMIN(시스템 관리자)**: 특정 단체에 속하지 않는 전체 시스템 운영 계정입니다.
  `/system`에서 단체를 직접 등록하거나(초기 관리자 계정 포함) 공개 이용 신청(`/apply`)을
  검토해 승인/거부하고, 단체를 정지/삭제하거나 단체의 회계 기록(원장·가져온 은행거래)을
  초기화할 수 있지만, 각 단체의 원장·결의서 같은 실제 회계 데이터 내용은 볼 수 없습니다.
- **ADMIN(단체 관리자)**: 자신이 속한 단체의 모든 기능 + 단체 정보/계정과목/통장·카드/
  사용자 계정 관리.
- **STAFF(단체 실무자)**: 원장 입력·조회, 결의서 작성, 사업 관리, 결산서 조회/내보내기
  (단체 정보·계정과목·사용자 관리 화면은 접근 불가).

ADMIN/STAFF는 정확히 하나의 단체에 속하며, 다른 단체의 데이터는 전혀 조회·수정할 수
없습니다(계정과목 코드, 사업 코드, 통장 계좌번호, 결의서 번호 등은 모두 단체별로 독립적으로
관리됩니다).

## 주요 기능

- **로그인/사용자 관리**: 이메일·비밀번호 로그인, 세션 쿠키 기반 인증. 단체 관리자(ADMIN)는
  `설정 > 사용자 관리`에서 같은 단체의 실무자 계정을 발급·비활성화·삭제할 수 있고, 모든
  사용자는 `설정 > 내 계정`에서 비밀번호를 변경할 수 있습니다.
- **이용 신청/승인**: 로그인 없이 `/apply`에서 단체명·담당자 정보·로그인 계정을 입력해
  이용을 신청할 수 있고, 시스템 관리자가 `/system`에서 검토해 승인하면 그 즉시 단체와
  초기 관리자 계정이 만들어집니다.
- **대시보드**: 올해 수입/지출/잔액, 진행중인 사업 수, 최근 원장 내역을 한눈에 확인
- **원장**: 전체 수입/지출 내역을 기간·계정과목·사업·거래처·검색어로 조회, 엑셀(xlsx)로 다운로드
- **거래처**: 결의서/원장에 입력한 거래처명은 단체별로 독립된 거래처로 자동 등록되어, 원장과
  결산서를 거래처 기준으로도 필터링할 수 있고 `거래처별 현황`에서 거래처마다 건수·수입/지출
  합계를 확인할 수 있습니다.
- **은행 거래내역 가져오기**: 은행 인터넷뱅킹에서 내려받은 거래내역 엑셀(.xls/.xlsx)을
  업로드하면 대기 목록에 쌓이고, 계정과목(및 사업)을 지정해 "확정"하면 그제서야 결의서
  번호가 채번되어 원장에 기록됩니다. 같은 파일을 다시 올려도 중복 거래는 자동으로
  걸러집니다. (현재 NH농협은행 "입출금거래내역조회" 형식 지원) 대기 목록은 정렬·필터링할
  수 있고, 필터 조건에 맞는 거래 전체에 계정과목·사업·지급방법·통장/카드·적요를 한 번에
  적용해 일괄 확정할 수 있습니다. 또한 거래처·금액·거래내용이 이미 확정된 거래와 일치하면
  그때 썼던 계정과목을 추천값으로 미리 채워줍니다.
- **통장/카드 관리**: 단체가 쓰는 통장(계좌)과 카드를 등록해 수입/지출 결의서, 원장 조회/
  내보내기, 은행 거래내역 가져오기와 연동할 수 있습니다.
- **처음엑셀회계 가져오기**: 처음엑셀회계(.xlsm)로 기록하던 단체가 이 서비스로 옮겨올 때,
  기존 엑셀 파일을 업로드하면 계정과목, 사업/프로젝트, 통장/카드, 원장 내역을 한 번에
  가져옵니다.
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
- 은행 거래내역 엑셀 파싱: [xlsx (SheetJS)](https://www.npmjs.com/package/xlsx)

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

### 기본 계정

시드 스크립트가 최초 1회 아래 두 계정을 생성합니다(로그인 후 역할에 따라 각각
`/system` 또는 `/`로 이동합니다). `.env`에 아래 환경변수를 지정하지 않으면 기본값이
사용됩니다.

| 역할 | 환경변수 | 기본 이메일 | 기본 비밀번호 |
| --- | --- | --- | --- |
| 시스템 관리자 | `SEED_SYSTEM_ADMIN_EMAIL` / `SEED_SYSTEM_ADMIN_PASSWORD` / `SEED_SYSTEM_ADMIN_NAME` | `root@example.org` | `changeme123!` |
| 기본 단체(우리 공익단체)의 관리자 | `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` / `SEED_ADMIN_NAME` | `admin@example.org` | `changeme123!` |

**로그인 후 `설정 > 내 계정`(시스템 관리자는 로그인 직후 안내)에서 반드시 비밀번호를
변경하세요.** 두 번째 단체부터는 시스템 관리자가 `/system`에서 단체명과 초기 관리자
정보를 직접 입력해 등록하거나, 공익단체가 `/apply`에서 직접 신청한 뒤 시스템
관리자가 승인하는 방식으로 만들 수 있습니다. 각 단체의 실무자 계정은 그 단체의
관리자가 `설정 > 사용자 관리`에서 발급합니다.

### 이용 신청 및 승인

로그인 없이 누구나 `/apply`에서 이용을 신청할 수 있습니다. 신청서에는 다음 정보를
입력합니다.

- 단체명
- 담당자명, 담당자 연락처
- 로그인에 쓸 이메일/비밀번호(승인되면 그대로 관리자 계정이 됩니다)
- 처음엑셀회계 이용 경험 여부(체크박스)

제출된 신청은 비밀번호가 해시된 채로 **대기(PENDING)** 상태로 쌓이며, 시스템 관리자가
`/system` > `이용 신청`에서 내용을 확인해 **승인**하거나 **거부**(사유 입력 가능)할 수
있습니다. 승인하면 그 즉시 단체, 신청서의 이메일/비밀번호로 된 초기 관리자 계정, 기본
계정과목이 함께 만들어지며 신청자는 바로 로그인할 수 있습니다. 거부되면 계정이
만들어지지 않으며, 같은 이메일로 다시 신청할 수 있습니다. 이미 가입된 이메일이거나
심사 대기 중인 이메일로는 중복 신청할 수 없습니다.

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

### 은행 거래내역 가져오기

`원장 > 은행거래 가져오기`(`/ledger/import`)에서 은행 인터넷뱅킹의 거래내역 엑셀을
업로드합니다. 각 행은 `ImportedTransaction`으로 저장되어 **PENDING(대기)** 상태로
쌓이며, 아직 원장에는 반영되지 않습니다. 행마다 계정과목(필수)과 사업(선택)을 지정해
"확정"을 누르면 그제서야 결의서 번호가 채번되고 `LedgerEntry`가 생성됩니다. 날짜·시간·
거래 후 잔액 조합으로 중복을 판별하므로, 조회 기간이 겹치는 파일을 다시 올려도 이미
가져온 거래는 자동으로 건너뜁니다.

현재는 **NH농협은행**의 "입출금거래내역조회" 엑셀 형식만 지원합니다(`src/lib/bankImport.ts`).
다른 은행 형식을 추가하려면 같은 파일에 파서 함수를 추가하고 `parseBankStatement`의
분기만 늘리면 됩니다.

파일에 찍힌 계좌번호가 `설정 > 통장/카드 관리`에 등록된 통장의 계좌번호와 일치하면,
가져온 거래가 자동으로 그 통장과 연결된 채로 대기 목록에 쌓입니다(대기 화면에서
계정과목을 지정할 때 다른 통장/카드로 바꿀 수도 있습니다). 계좌번호가 일치하는 통장이
없으면 대기 화면에 안내 문구가 표시되며, 통장을 먼저 등록해 두면 다음 업로드부터
자동으로 연결됩니다.

대기 목록 위의 "대기 중인 거래 전체 버리기" 버튼을 누르면, 아직 확정하지 않은
(PENDING) 거래를 한 번에 모두 지울 수 있습니다. 잘못된 파일을 올렸거나 처음부터 다시
가져오고 싶을 때 하나씩 지울 필요 없이 바로 비울 수 있으며, 이미 원장에 확정된 거래는
영향받지 않습니다.

대기 목록은 날짜/구분/금액/거래처/메모 컬럼 제목을 눌러 정렬 순서를 바꿀 수 있고,
거래처·금액(최소/최대)·메모로 필터링할 수 있습니다. 필터링한 조건에 맞는 거래 전체에
같은 계정과목(+사업/지급방법/통장·카드/적요)을 한 번에 적용해 바로 원장으로 확정하는
"일괄 적용" 기능도 있습니다(선택한 계정과목의 수입/지출 구분과 다른 거래는 자동으로
건너뜀). 통장/카드는 비워두면 각 거래에 이미 연결된 값을 그대로 쓰고, 선택하면 적용
대상 전체를 그 통장/카드로 덮어씁니다. 적요는 거래에 메모가 있으면 그 메모를 그대로
쓰고, 메모가 없는 거래만 입력한 적요를 쓰는데, 대상 거래 중 메모 없는 거래가 하나라도
있으면 적요 입력이 필수입니다(은행 거래내용이나 안내 문구로 조용히 채워지지 않도록).
또한 거래처·금액·거래내용이 이미 원장에 확정된 거래와 일치하면, 그 때 지정했던
계정과목/사업을 계정과목 선택란에 추천값으로 미리 채워 반복되는 거래를 더 빠르게
입력할 수 있습니다.

> 파싱에 쓰는 [`xlsx`(SheetJS)](https://www.npmjs.com/package/xlsx) 패키지는 npm
> 레지스트리에 공개된 최신 버전(0.18.5)에 알려진 취약점(프로토타입 오염, ReDoS)이
> 있고 SheetJS가 npm에는 더 이상 패치를 올리지 않습니다. 업로드는 로그인한 사용자만
> 가능하고 파일 크기를 10MB로 제한해 두었지만, 더 엄격하게 가져가고 싶다면 SheetJS가
> 자체 배포하는 패치 버전(`https://cdn.sheetjs.com/xlsx-<version>/xlsx-<version>.tgz`)으로
> 교체하는 것을 검토하세요.

### 엑셀 내보내기

- 원장(`/ledger`) 화면: 현재 검색/필터 조건 그대로 `엑셀 다운로드` 버튼으로 xlsx 파일을 받습니다.
- 결산서(`/reports`) 화면: 선택한 기간·사업 조건의 수지계산서를 xlsx로 받습니다.

### 처음엑셀회계 가져오기

`설정 > 처음엑셀회계 가져오기`(관리자 전용, `/settings/legacy-import`)에서 처음엑셀회계
프로그램에서 쓰던 엑셀(.xlsm) 파일을 그대로 업로드하면 아래 내용을 한 번에 가져옵니다.

- **계정과목**: "관항목Table"의 수입/지출 세목 (이체·카드상환 항목은 이 서비스의 모델과
  맞지 않아 제외됩니다)
- **사업/프로젝트**: "프로젝트Table"의 전체 목록
- **통장/카드**: "통장Table"/"카드Table" 중 실제 원장에서 쓰인 것만 (카드는 전체 번호를
  저장하지 않고 마스킹한 뒷자리만 저장합니다)
- **원장**: "회계원장Table"의 수입/지출 내역 전체. 거래에 쓰인 금종(통장/체크카드/현금)에
  따라 통장/카드가 자동으로 연결되고, 사업 코드로 프로젝트도 함께 연결됩니다.

이미 같은 코드/계좌번호로 등록된 계정과목·사업·통장/카드는 덮어쓰지 않고 건너뛰며, 원장도
가져온 거래마다 표식을 남겨 같은 파일을 다시 올려도 중복으로 추가하지 않습니다. 따라서
안심하고 여러 번 시도할 수 있습니다.

> 처음엑셀회계 파일은 보통 수 MB 크기이므로, Server Action의 기본 업로드 제한(1MB)을
> `next.config.js`의 `experimental.serverActions.bodySizeLimit`으로 25MB까지 늘려
> 두었습니다.

### 시스템 관리자 / 단체 관리 (`/system`)

시스템 관리자로 로그인하면 일반 화면 대신 `/system`으로 이동합니다. 여기서:

- **새 단체 등록**: 단체명과 초기 관리자(이름/이메일/비밀번호)를 입력하면 단체와 그
  관리자 계정, 기본 계정과목 15개가 한 번에 만들어집니다.
- **정지/재개**: 정지된 단체의 사용자는 로그인할 수 없게 됩니다(데이터는 그대로
  보존됩니다). 더 이상 쓰지 않는 단체를 완전히 지우지 않고 막아둘 때 사용하세요.
- **삭제**: 원장 데이터가 하나도 없는(실수로 만들었거나 아직 쓰지 않은) 단체만 완전히
  삭제할 수 있습니다. 실제로 쓰인 단체는 삭제 대신 정지를 사용하세요.
- **회계 기록 초기화**: 단체 목록의 "회계 기록 초기화"를 누르면 그 단체의 원장(결의서)·
  첨부파일·가져온 은행거래 내역을 전부 삭제합니다. 계정과목/사업/통장·카드 설정과
  사용자 계정은 그대로 남아, 단체가 설정은 유지한 채 기록만 처음부터 다시 쓸 수
  있습니다. 되돌릴 수 없는 작업이라 단체명을 정확히 입력해야만 실행됩니다.

시스템 관리자는 각 단체의 원장·결의서 등 실제 회계 데이터 내용은 볼 수 없으며, `/ledger`
같은 단체 화면에 직접 접속해도 자동으로 `/system`으로 돌아갑니다.

### 통장/카드 관리

`설정 > 통장/카드 관리`(관리자 전용, `/settings/financial-accounts`)에서 단체가 쓰는
통장(계좌)과 카드를 등록합니다.

- **통장**: 별칭, 은행명, 계좌번호(중복 등록 불가)를 입력합니다.
- **카드**: 별칭, 카드사, 마스킹된 카드번호(예: `**** **** **** 1234`)를 입력합니다.
  **카드 전체 번호는 저장하지 않으며, 폼에도 마스킹된 번호만 입력하도록 안내합니다.**

등록한 통장/카드는 수입/지출 결의서 작성 화면의 "통장/카드" 선택 항목에 나타나고,
원장 조회·엑셀 내보내기에서도 필터/열로 확인할 수 있습니다. 사용하지 않는 통장/카드는
삭제 대신 "사용 안 함"으로 비활성화할 수 있고(선택 목록에서는 빠지지만 기존 내역에는
계속 표시됩니다), 이미 원장이나 대기 중인 가져오기 내역에서 참조 중인 통장/카드는
삭제할 수 없습니다.

통장과 카드는 각각 처음 등록한 것이 자동으로 "기본값"이 되어, 수입/지출 결의서 작성과
은행거래 가져오기 확정 화면에서 통장/카드를 따로 고르지 않아도 자동으로 선택됩니다
(결의서 작성 시 지급방법을 "카드"로 바꾸면 기본 카드로, 그 외에는 기본 통장으로
자동 전환되며, 직접 다른 통장/카드를 고른 뒤에는 더 이상 자동으로 바뀌지 않습니다).
기본값은 목록의 "기본으로 지정"으로 언제든 바꿀 수 있고, 기본으로 지정된 통장/카드를
삭제하거나 "사용 안 함"으로 바꾸면 같은 유형의 다른 활성 통장/카드가 자동으로 새
기본값이 됩니다.

### 거래처별 현황 (`/counterparties`)

결의서/원장이나 은행거래 확정 화면에서 "거래처"에 입력한 이름은 단체별로 하나의
거래처 레코드로 자동 등록됩니다(같은 이름은 같은 거래처로 모이고, 다른 단체의
같은 이름과는 섞이지 않습니다). 별도의 등록 화면 없이 입력만 하면 되며,
`거래처별 현황`에서 거래처마다 원장 건수와 수입/지출 합계를 확인하고, 그 거래처로
원장(`/ledger?counterpartyId=...`)이나 결산서(`/reports?counterpartyId=...`)를
바로 필터링해 볼 수 있습니다.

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

- `Organization`: 단체 정보. 시스템에 여러 행이 존재하며(멀티테넌시), `isActive`가
  false면 그 단체의 사용자는 로그인할 수 없습니다.
- `Account`: 계정과목 (수입/지출 구분, 코드, 이름). `organizationId` + `code`가 단체별로
  고유합니다(서로 다른 단체가 같은 코드를 써도 충돌하지 않습니다).
- `Project`: 사업/프로젝트 (예산, 기간, 담당자, 상태). 코드도 단체별로 고유합니다.
- `FinancialAccount`: 등록된 통장(계좌)/카드. 계좌번호도 단체별로 고유합니다. `isDefault`로
  유형(통장/카드)별 기본값을 표시하며, 단체+유형별로 최대 하나만 기본값일 수 있습니다.
- `Counterparty`: 거래처 (지급처/납부자 등). 결의서/원장에 입력한 이름으로 단체별로
  자동 등록되며, `organizationId` + `name`이 단체별로 고유합니다.
- `LedgerEntry`: 원장 항목 (결의서 번호, 날짜, 계정과목, 사업, 거래처, 금액, 적요 등).
  결의서 번호 채번도 단체별로 독립적입니다.
- `Attachment`: 원장 항목에 첨부된 증빙 파일
- `ImportedTransaction`: 은행 거래내역 엑셀에서 가져온 대기/확정 거래
- `User`: 로그인 계정. `organizationId`가 있으면 ADMIN/STAFF(그 단체 소속), null이면
  SYSTEM_ADMIN(특정 단체에 속하지 않음)입니다.
- `Session`: 로그인 세션
- `OrganizationApplication`: `/apply`로 제출된 이용 신청 (대기/승인/거부). 승인되면
  `createdOrganizationId`에 새로 만들어진 Organization의 id가 기록됩니다.

위 모델 중 `Organization`과 `User`를 제외한 전부가 `organizationId`로 자신이 속한
단체를 가리키며, 모든 조회·수정 액션은 현재 로그인한 사용자의 `organizationId`로
걸러집니다. 처음엑셀회계 가져오기도 이 모델들에 직접 데이터를 채워 넣을 뿐, 별도의
테이블을 추가하지 않습니다.

## 권한

["역할"](#역할) 섹션을 참고하세요.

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

> **이미 운영 중인(멀티테넌시 이전) 배포를 업그레이드하는 경우**: 멀티테넌시 마이그레이션이
> 적용되면 기존에 쓰던 단체 1개의 데이터(계정과목·사업·통장/카드·원장·사용자 전부)는
> 그대로 보존되어 그 단체 하나로 귀속됩니다. 데이터 유실 없이 자동으로 처리되지만,
> 추가로 **시스템 관리자 계정이 새로 하나 생깁니다**(`SEED_SYSTEM_ADMIN_EMAIL` 등으로
> 지정하지 않았다면 기본값 `root@example.org` / `changeme123!`). 배포 후 반드시 이
> 계정으로 로그인해 비밀번호부터 바꾸세요. 기존 `admin@example.org` 계정은 계속 그
> 단체의 관리자로 정상 동작합니다.

### 1) Docker Compose로 배포 (권장)

가장 간단한 방법입니다. `docker-compose.yml`은 기본적으로 GitHub Actions가 빌드해
[GHCR](https://ghcr.io)에 올린 이미지(`ghcr.io/h2dj/first-ac-online:latest`)를
받아서 실행하도록 되어 있습니다. `main` 브랜치에 푸시할 때마다
`.github/workflows/docker-publish.yml`이 자동으로 새 이미지를 빌드/푸시합니다.

```bash
docker compose pull
docker compose up -d
```

- 저장소가 private이면 서버에서 `docker login ghcr.io`를 한 번 해둬야 이미지를 받을
  수 있습니다 (자세한 내용은 아래 "AWS에 배포하기" 5번 참고).
- 컨테이너 시작 시 `docker-entrypoint.sh`가 `prisma migrate deploy`와 `prisma db seed`를
  먼저 실행한 뒤 서버를 기동합니다(이미 데이터가 있으면 시드는 아무 것도 하지 않는
  멱등 동작이라 재배포/재시작해도 안전합니다).
- SQLite 데이터베이스 파일과 첨부파일은 각각 `db-data`, `uploads-data`라는 명명된
  Docker 볼륨에 저장되어 컨테이너를 재생성해도 유지됩니다.
- 최초 배포 시 관리자 계정을 커스터마이즈하려면 `docker-compose.yml`의
  `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` 주석을 해제하세요.
- `/api/health`에 컨테이너 헬스체크가 연결되어 있어 `docker compose ps`로 상태를 바로
  확인할 수 있습니다.

**GitHub Actions 없이 직접 빌드하고 싶다면** (로컬 테스트 등):
```bash
docker build -t first-ac-online:local .
# docker-compose.yml의 image: 줄을 주석 처리하고 build: . 을 추가하거나,
# image: first-ac-online:local 로 바꿔서 사용하세요.
docker compose up -d
```
빌드 자체는 메모리를 꽤 쓰므로, 사양이 작은 서버에서는 이 방법 대신 위의
GHCR pull 방식을 권장합니다.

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
| `SEED_SYSTEM_ADMIN_EMAIL` / `SEED_SYSTEM_ADMIN_PASSWORD` / `SEED_SYSTEM_ADMIN_NAME` | (선택) 최초 시드 시 생성되는 시스템 관리자 계정 커스터마이즈 |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` / `SEED_ADMIN_NAME` | (선택) 최초 시드 시 생성되는 기본 단체 관리자 계정 커스터마이즈 |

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

### 7) AWS에 배포하기

이 앱은 SQLite 파일 + 로컬 디스크 첨부파일 저장을 쓰므로, **영구 디스크가 붙는 단일
인스턴스** 형태가 잘 맞습니다. Lambda/App Runner/Fargate+EFS 같은 서버리스·완전관리형
서비스는 디스크가 영구적이지 않거나(요청마다 초기화) 여러 인스턴스가 같은 파일을
동시에 써서 적합하지 않습니다. 아래는 **EC2 인스턴스 1대 + EBS(루트 볼륨) + Docker
Compose** 기준 전체 과정입니다. (더 간단한 대안으로 Lightsail 인스턴스도 동일한 절차가
그대로 적용됩니다.)

이미지는 **서버에서 직접 빌드하지 않고, GitHub Actions가 빌드해 GHCR에 올린 것을
받아서 실행**합니다(`.github/workflows/docker-publish.yml`, `main` 브랜치에 푸시될
때마다 자동 실행). `next build`는 메모리를 꽤 쓰는데, 서버에서 직접 빌드하면 `t3.micro`
같은 저사양 인스턴스에서 메모리 부족(OOM)으로 빌드가 죽는 경우가 흔합니다. CI에서
빌드하면 이 문제가 아예 사라지고, 서버 사양도 더 작게 가져갈 수 있습니다.

**1. EC2 인스턴스 생성**
- AMI: Ubuntu 24.04 LTS
- 인스턴스 유형: `t3.micro`(프리티어)로 충분 — 빌드를 안 하므로 저사양이어도 됩니다
- 스토리지: 루트 EBS 볼륨 20GB(gp3)면 충분 (데이터·첨부파일 모두 여기 저장)
- 키 페어: SSH 접속용 새 키 페어 생성/선택
- 보안 그룹: 인바운드 `22`(본인 IP만), `80`, `443`(전체 허용) 열기
- 생성 후 **Elastic IP**를 할당해 인스턴스에 연결(재부팅해도 IP 고정)

**2. 도메인 연결 (HTTPS를 쓰려면 필수)**
- 보유한 도메인의 A 레코드를 Elastic IP로 지정 (Route 53이든 다른 DNS든 무관)
- 세션 쿠키가 `secure`이므로 **HTTPS 없이는 로그인이 되지 않습니다.**

**3. 서버 준비 (SSH 접속 후)**
```bash
# Docker 설치
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
# 재로그인 후 적용됩니다. (exit 후 다시 ssh 접속)

# Caddy 설치 (자동 HTTPS 리버스 프록시)
sudo apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
  | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
  | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt-get update && sudo apt-get install -y caddy
```

**4. 코드 배치 및 설정**

서버에는 소스 전체를 빌드용으로 둘 필요가 없지만, `docker-compose.yml`과
`deploy/aws/` 설정 파일을 받아야 하므로 그대로 clone합니다 (빌드는 하지 않고
`docker-compose.yml`만 사용합니다).
```bash
sudo mkdir -p /opt/first-ac-online && sudo chown $USER /opt/first-ac-online
git clone <저장소 URL> /opt/first-ac-online
cd /opt/first-ac-online

# docker-compose.yml의 SEED_ADMIN_* 주석을 해제해 관리자 계정을 원하는 값으로 지정
nano docker-compose.yml
```

**5. GHCR(GitHub Container Registry) 로그인**

저장소가 private이면 이미지도 기본적으로 private으로 올라가서, 서버에서 받으려면
로그인이 한 번 필요합니다. GitHub에서 **Settings → Developer settings → Personal
access tokens → Tokens (classic)**로 `read:packages` 권한만 가진 토큰을 발급하세요.
```bash
echo '<발급받은 PAT>' | docker login ghcr.io -u <GitHub 아이디> --password-stdin
```
한 번만 하면 `~/.docker/config.json`에 저장되어 이후 `docker compose pull`에 계속
쓰입니다. (저장소/패키지를 public으로 바꿔도 되지만, 기본값인 private + 이 로그인
방식을 권장합니다.)

**6. Caddy 설정 (HTTPS 리버스 프록시)**
```bash
sudo cp deploy/aws/Caddyfile /etc/caddy/Caddyfile
sudo nano /etc/caddy/Caddyfile   # accounting.example.org 를 실제 도메인으로 수정
sudo systemctl reload caddy
```

**7. 앱 실행**
```bash
docker compose pull
docker compose up -d
docker compose logs -f app   # 마이그레이션/시드 로그 확인 후 Ctrl+C로 빠져나오기
```
도메인으로 접속해 `/api/health`가 `{"status":"ok"}`를 반환하는지, 로그인 화면이
뜨는지 확인하세요.

**8. 백업을 S3로 자동화**
```bash
aws s3 mb s3://<원하는-버킷이름>   # 로컬에 aws cli가 설정되어 있어야 합니다
# EC2 인스턴스에는 해당 버킷 쓰기 권한이 있는 IAM 역할을 연결하세요(정적 키보다 권장)

crontab -e
# 아래 줄 추가 (매일 새벽 3시 백업):
# S3_BUCKET=s3://<버킷이름> 0 3 * * * /opt/first-ac-online/deploy/aws/backup-to-s3.sh >> /var/log/fac-backup.log 2>&1
```
스크립트는 `deploy/aws/backup-to-s3.sh`에 있으며, SQLite를 서비스 중단 없이
온라인 백업(`VACUUM INTO`)한 뒤 첨부파일과 함께 S3에 업로드하고 오래된 백업을
정리합니다.

**9. 재부팅 대비**
- `docker-compose.yml`의 서비스에 `restart: unless-stopped`가 이미 설정되어 있어
  Docker 데몬이 뜨면 컨테이너도 자동으로 다시 올라옵니다.
- `sudo systemctl enable docker caddy`로 두 서비스 모두 부팅 시 자동 시작되게 하세요.

**10. 배포 업데이트 시**

코드를 변경해 `main`에 푸시하면 GitHub Actions가 자동으로 이미지를 새로 빌드해
GHCR에 올립니다. 서버에서는 새 이미지를 받아 재시작만 하면 됩니다.
```bash
cd /opt/first-ac-online
docker compose pull
docker compose up -d   # 마이그레이션은 entrypoint가 자동 적용
```
GitHub Actions 탭에서 빌드가 끝난 걸 확인한 뒤 실행하세요(보통 몇 분 걸립니다).
특정 커밋으로 롤백하고 싶으면 `docker-compose.yml`의 이미지 태그를
`ghcr.io/h2dj/first-ac-online:<커밋 SHA>`로 바꾸고 다시 `pull && up -d`하면 됩니다.

## 향후 확장 아이디어

- 결재선(다단계 승인) 워크플로
- 예산 대비 집행률 알림
- PDF 내보내기
- 복식부기(대차대조표) 지원
