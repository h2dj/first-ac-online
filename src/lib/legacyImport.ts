import "server-only";

import * as XLSX from "xlsx";
import type { AccountType, EntryType, PaymentMethod } from "@/types";

export type LegacyAccountRow = {
  code: string;
  name: string;
  type: AccountType;
};

export type LegacyProjectRow = {
  code: string;
  name: string;
  description: string | null;
  startDate: Date | null;
  endDate: Date | null;
};

export type LegacyBankAccountRow = {
  kind: "BANK";
  accountNumber: string;
  name: string;
  bankName: string | null;
};

export type LegacyCardRow = {
  kind: "CARD";
  /** 매칭에만 쓰이고 저장되지 않는 카드 원본 번호 */
  cardNumberFull: string;
  name: string;
  cardCompany: string | null;
};

export type LegacyFinancialAccountRow = LegacyBankAccountRow | LegacyCardRow;

export type LegacyLedgerRow = {
  legacyKey: string;
  date: Date;
  type: EntryType;
  accountCode: string;
  projectCode: string | null;
  amount: number;
  description: string;
  counterparty: string | null;
  paymentMethod: PaymentMethod;
  /** 금종에 따라 통장 계좌번호 또는 카드 원본 번호. 없으면 null(현금) */
  financialAccountKey: string | null;
};

export type ParsedLegacyWorkbook = {
  accounts: LegacyAccountRow[];
  projects: LegacyProjectRow[];
  financialAccounts: LegacyFinancialAccountRow[];
  ledgerRows: LegacyLedgerRow[];
  skippedTransferRows: number;
};

function maskCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length <= 4) return "*".repeat(digits.length);
  const last4 = digits.slice(-4);
  let remaining = digits.length - 4;
  const groups: string[] = [];
  while (remaining > 0) {
    const take = Math.min(4, remaining);
    groups.push("*".repeat(take));
    remaining -= take;
  }
  groups.push(last4);
  return groups.join(" ");
}

function cellStr(row: unknown[], index: number): string {
  if (index < 0) return "";
  const v = row[index];
  return v === null || v === undefined ? "" : String(v).trim();
}

function cellNullable(row: unknown[], index: number): string | null {
  const v = cellStr(row, index);
  return v === "" ? null : v;
}

function cellNumber(row: unknown[], index: number): number {
  if (index < 0) return 0;
  const v = row[index];
  if (typeof v === "number") return v;
  const n = Number(String(v ?? "").replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : 0;
}

function cellDate(row: unknown[], index: number): Date | null {
  if (index < 0) return null;
  const v = row[index];
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v;
  return null;
}

function sheetRows(workbook: XLSX.WorkBook, sheetName: string): unknown[][] {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: "" }) as unknown[][];
}

function headerIndex(header: unknown[], label: string): number {
  return header.findIndex((h) => String(h ?? "").trim() === label);
}

/** 관항목Table: 관코드/관/항코드/항/목코드/목/세목코드/세목 → 계정과목(수입/지출만) */
function parseAccounts(workbook: XLSX.WorkBook): LegacyAccountRow[] {
  const rows = sheetRows(workbook, "관항목Table");
  if (rows.length < 2) return [];
  const header = rows[0];
  const idx = {
    관: headerIndex(header, "관"),
    세목코드: headerIndex(header, "세목코드"),
    세목: headerIndex(header, "세목"),
  };
  if (idx.관 === -1 || idx.세목코드 === -1 || idx.세목 === -1) {
    throw new Error("관항목Table 형식을 인식할 수 없습니다 ('관'/'세목코드'/'세목' 열을 찾지 못했습니다).");
  }

  const result: LegacyAccountRow[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const gwan = cellStr(row, idx.관);
    const code = cellStr(row, idx.세목코드);
    const name = cellStr(row, idx.세목);
    if (!code || !name) continue;
    if (gwan !== "수입" && gwan !== "지출") continue; // 이체/카드상환 등은 제외
    result.push({ code, name, type: gwan === "수입" ? "INCOME" : "EXPENSE" });
  }
  return result;
}

/** 프로젝트Table: 코드/프로젝트명/.../시작일/종료일/설명 → 사업/프로젝트 */
function parseProjects(workbook: XLSX.WorkBook): LegacyProjectRow[] {
  const rows = sheetRows(workbook, "프로젝트Table");
  if (rows.length < 2) return [];
  const header = rows[0];
  const idx = {
    코드: headerIndex(header, "코드"),
    프로젝트명: headerIndex(header, "프로젝트명"),
    시작일: headerIndex(header, "시작일"),
    종료일: headerIndex(header, "종료일"),
    설명: headerIndex(header, "설명"),
  };
  if (idx.코드 === -1 || idx.프로젝트명 === -1) {
    throw new Error("프로젝트Table 형식을 인식할 수 없습니다 ('코드'/'프로젝트명' 열을 찾지 못했습니다).");
  }

  const result: LegacyProjectRow[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const code = cellStr(row, idx.코드);
    const name = cellStr(row, idx.프로젝트명);
    if (!code || !name) continue;
    const description = cellNullable(row, idx.설명);
    result.push({
      code,
      name,
      description: description === "-" ? null : description,
      startDate: cellDate(row, idx.시작일),
      endDate: cellDate(row, idx.종료일),
    });
  }
  return result;
}

/** 통장Table/카드Table에서, 실제 원장(회계원장Table)이 참조하는 통장·카드만 골라냅니다. */
function parseFinancialAccounts(
  workbook: XLSX.WorkBook,
  referencedBankNumbers: Set<string>,
  referencedCardNumbers: Set<string>
): LegacyFinancialAccountRow[] {
  const result: LegacyFinancialAccountRow[] = [];

  const bankRows = sheetRows(workbook, "통장Table");
  if (bankRows.length >= 2) {
    const header = bankRows[0];
    const idx = {
      은행명: headerIndex(header, "은행명"),
      관리명: headerIndex(header, "관리명"),
      통장번호: headerIndex(header, "통장번호"),
    };
    for (let i = 1; i < bankRows.length; i++) {
      const row = bankRows[i];
      const accountNumber = cellStr(row, idx.통장번호);
      if (!accountNumber || !referencedBankNumbers.has(accountNumber)) continue;
      result.push({
        kind: "BANK",
        accountNumber,
        name: cellStr(row, idx.관리명) || cellStr(row, idx.은행명) || "통장",
        bankName: cellNullable(row, idx.은행명),
      });
    }
  }

  const cardRows = sheetRows(workbook, "카드Table");
  if (cardRows.length >= 2) {
    const header = cardRows[0];
    const idx = {
      카드번호: headerIndex(header, "카드번호"),
      카드명: headerIndex(header, "카드명"),
      연계통장은행: headerIndex(header, "연계통장은행"),
    };
    for (let i = 1; i < cardRows.length; i++) {
      const row = cardRows[i];
      const cardNumberFull = cellStr(row, idx.카드번호);
      if (!cardNumberFull || !referencedCardNumbers.has(cardNumberFull)) continue;
      result.push({
        kind: "CARD",
        cardNumberFull,
        name: cellStr(row, idx.카드명) || "카드",
        cardCompany: cellNullable(row, idx.연계통장은행),
      });
    }
  }

  return result;
}

const PAYMENT_METHOD_BY_금종: Record<string, PaymentMethod> = {
  현금: "CASH",
  통장: "TRANSFER",
  체크카드: "CARD",
  신용카드: "CARD",
};

/** 회계원장Table: 실제 수입/지출 거래 내역 → 원장 가져오기 대상 행 */
function parseLedgerRows(workbook: XLSX.WorkBook): {
  rows: LegacyLedgerRow[];
  skippedTransferRows: number;
  referencedBankNumbers: Set<string>;
  referencedCardNumbers: Set<string>;
} {
  const rows = sheetRows(workbook, "회계원장Table");
  const referencedBankNumbers = new Set<string>();
  const referencedCardNumbers = new Set<string>();
  if (rows.length < 2) {
    return { rows: [], skippedTransferRows: 0, referencedBankNumbers, referencedCardNumbers };
  }

  const header = rows[0];
  const idx = {
    Primarykey: headerIndex(header, "Primarykey"),
    날짜: headerIndex(header, "날짜"),
    관: headerIndex(header, "관"),
    세목코드: headerIndex(header, "세목코드"),
    적요: headerIndex(header, "적요"),
    수입액: headerIndex(header, "수입액"),
    수입부가세: headerIndex(header, "수입부가세"),
    지출액: headerIndex(header, "지출액"),
    지출부가세: headerIndex(header, "지출부가세"),
    금종: headerIndex(header, "금종"),
    카드번호: headerIndex(header, "카드번호"),
    사업자번호: headerIndex(header, "사업자번호"),
    협력처명: headerIndex(header, "협력처명"),
    프로젝트코드: headerIndex(header, "프로젝트코드"),
    Bigo1: headerIndex(header, "Bigo1"),
  };

  if (idx.날짜 === -1 || idx.관 === -1 || idx.세목코드 === -1) {
    throw new Error("회계원장Table 형식을 인식할 수 없습니다 ('날짜'/'관'/'세목코드' 열을 찾지 못했습니다).");
  }

  const result: LegacyLedgerRow[] = [];
  let skippedTransferRows = 0;

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const gwan = cellStr(row, idx.관);
    const date = cellDate(row, idx.날짜);
    if (!date) continue; // 빈 행

    if (gwan !== "수입" && gwan !== "지출") {
      skippedTransferRows += 1; // 이체/카드상환 등 내부 이동 항목은 가져오지 않음
      continue;
    }

    const type: EntryType = gwan === "수입" ? "INCOME" : "EXPENSE";
    const amount =
      type === "INCOME"
        ? cellNumber(row, idx.수입액) + cellNumber(row, idx.수입부가세)
        : cellNumber(row, idx.지출액) + cellNumber(row, idx.지출부가세);
    if (!amount || amount <= 0) continue;

    const accountCode = cellStr(row, idx.세목코드);
    if (!accountCode) continue;

    const 금종 = cellStr(row, idx.금종);
    const paymentMethod = PAYMENT_METHOD_BY_금종[금종] ?? "OTHER";

    const bankNumber = cellNullable(row, idx.카드번호);
    const cardNumber = cellNullable(row, idx.Bigo1);
    let financialAccountKey: string | null = null;
    if (paymentMethod === "CARD" && cardNumber && cardNumber !== "-") {
      financialAccountKey = cardNumber;
      referencedCardNumbers.add(cardNumber);
    } else if ((paymentMethod === "TRANSFER" || paymentMethod === "CARD") && bankNumber && bankNumber !== "0") {
      financialAccountKey = bankNumber;
      referencedBankNumbers.add(bankNumber);
    }

    const counterpartyRaw = cellNullable(row, idx.협력처명);
    const counterparty = !counterpartyRaw || counterpartyRaw === "일반" || counterpartyRaw === "-" ? null : counterpartyRaw;

    const projectCodeRaw = cellNullable(row, idx.프로젝트코드);
    const projectCode = !projectCodeRaw || projectCodeRaw === "-" ? null : projectCodeRaw;

    const primaryKey = cellStr(row, idx.Primarykey) || String(i);
    const description = cellNullable(row, idx.적요) ?? "처음엑셀회계에서 가져온 거래";

    result.push({
      legacyKey: `처음엑셀회계#${primaryKey}`,
      date,
      type,
      accountCode,
      projectCode,
      amount,
      description,
      counterparty,
      paymentMethod,
      financialAccountKey,
    });
  }

  result.sort((a, b) => a.date.getTime() - b.date.getTime());

  return { rows: result, skippedTransferRows, referencedBankNumbers, referencedCardNumbers };
}

const MAX_FILE_SIZE = 25 * 1024 * 1024;

/** 처음엑셀회계(.xlsm/.xlsx) 파일을 파싱해 계정과목/프로젝트/통장·카드/원장 데이터를 추출합니다. */
export function parseLegacyWorkbook(buffer: Buffer): ParsedLegacyWorkbook {
  if (buffer.length > MAX_FILE_SIZE) {
    throw new Error("파일이 너무 큽니다. 최대 25MB까지 업로드할 수 있습니다.");
  }

  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: "buffer", cellDates: true, bookVBA: false });
  } catch {
    throw new Error("엑셀 파일을 읽을 수 없습니다. 파일이 손상되지 않았는지 확인하세요.");
  }

  const requiredSheets = ["관항목Table", "회계원장Table"];
  for (const name of requiredSheets) {
    if (!workbook.SheetNames.includes(name)) {
      throw new Error(`처음엑셀회계 파일 형식을 인식할 수 없습니다 ('${name}' 시트를 찾지 못했습니다).`);
    }
  }

  const accounts = parseAccounts(workbook);
  const projects = parseProjects(workbook);
  const { rows: ledgerRows, skippedTransferRows, referencedBankNumbers, referencedCardNumbers } =
    parseLedgerRows(workbook);
  const financialAccounts = parseFinancialAccounts(workbook, referencedBankNumbers, referencedCardNumbers);

  return { accounts, projects, financialAccounts, ledgerRows, skippedTransferRows };
}

export { maskCardNumber };
