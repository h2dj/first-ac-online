// 회계연도(Organization.fiscalYearStartMonth/Day) 기준 기간 계산 유틸리티.
// 회계연도는 시작 연도로 이름 붙입니다 (예: 4월 1일 시작일 경우, 2026년 4월에
// 시작하는 회계연도는 "2026 회계연도"이며 2027년 3월 31일에 끝납니다).

export type FiscalYearConfig = { startMonth: number; startDay: number };

function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addMonths(d: Date, months: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + months, d.getDate());
}

function dayBefore(d: Date): Date {
  const r = new Date(d);
  r.setDate(r.getDate() - 1);
  return r;
}

/** 기준일(today)이 속한 회계연도의 시작 연도를 돌려줍니다. */
export function currentFiscalYearStartYear(config: FiscalYearConfig, today: Date = new Date()): number {
  const y = today.getFullYear();
  const thisYearStart = new Date(y, config.startMonth - 1, config.startDay);
  return today >= thisYearStart ? y : y - 1;
}

/** startYear에 시작하는 회계연도 전체의 기간을 돌려줍니다. */
export function fiscalYearRange(config: FiscalYearConfig, startYear: number): { from: string; to: string } {
  const start = new Date(startYear, config.startMonth - 1, config.startDay);
  const end = dayBefore(addMonths(start, 12));
  return { from: ymd(start), to: ymd(end) };
}

/** startYear에 시작하는 회계연도의 1~4분기(회계연도 시작월 기준 3개월 단위) 기간을 돌려줍니다. */
export function fiscalQuarterRange(
  config: FiscalYearConfig,
  startYear: number,
  quarter: 1 | 2 | 3 | 4
): { from: string; to: string } {
  const yearStart = new Date(startYear, config.startMonth - 1, config.startDay);
  const start = addMonths(yearStart, (quarter - 1) * 3);
  const end = dayBefore(addMonths(start, 3));
  return { from: ymd(start), to: ymd(end) };
}

/** startYear에 시작하는 회계연도의 상/하반기(회계연도 시작월 기준 6개월 단위) 기간을 돌려줍니다. */
export function fiscalHalfRange(
  config: FiscalYearConfig,
  startYear: number,
  half: 1 | 2
): { from: string; to: string } {
  const yearStart = new Date(startYear, config.startMonth - 1, config.startDay);
  const start = addMonths(yearStart, (half - 1) * 6);
  const end = dayBefore(addMonths(start, 6));
  return { from: ymd(start), to: ymd(end) };
}

/**
 * startYear에 시작하는 회계연도의 monthIndex번째(0~11, 회계연도 시작월부터 순서) 달의
 * 기간을 돌려줍니다. 달력상 몇 월인지는 반환값의 from으로 알 수 있습니다.
 */
export function fiscalMonthRange(
  config: FiscalYearConfig,
  startYear: number,
  monthIndex: number
): { from: string; to: string } {
  const yearStart = new Date(startYear, config.startMonth - 1, config.startDay);
  const start = addMonths(yearStart, monthIndex);
  const end = dayBefore(addMonths(start, 1));
  return { from: ymd(start), to: ymd(end) };
}

/** startYear에 시작하는 회계연도의 12개 달을 순서대로(회계연도 시작월부터) 돌려줍니다. */
export function fiscalMonthsOfYear(
  config: FiscalYearConfig,
  startYear: number
): { calendarMonth: number; from: string; to: string }[] {
  return Array.from({ length: 12 }, (_, i) => {
    const range = fiscalMonthRange(config, startYear, i);
    const calendarMonth = Number(range.from.slice(5, 7));
    return { calendarMonth, ...range };
  });
}
