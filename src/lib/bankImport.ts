import "server-only";

import * as XLSX from "xlsx";

export type ParsedBankRow = {
  transactionDate: Date;
  transactionTime: string | null;
  type: "INCOME" | "EXPENSE";
  amount: number;
  balanceAfter: number | null;
  description: string | null;
  counterparty: string | null;
  branch: string | null;
  memo: string | null;
};

export type ParsedBankStatement = {
  bankName: string;
  accountNumber: string | null;
  accountHolder: string | null;
  rows: ParsedBankRow[];
};

export type BankType = "NH";

export const BANK_LABEL: Record<BankType, string> = {
  NH: "NH농협은행",
};

function toAmount(value: string | undefined): number | null {
  const cleaned = String(value ?? "")
    .replace(/,/g, "")
    .trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function toDate(value: string | undefined): Date | null {
  const m = String(value ?? "")
    .trim()
    .match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
  if (!m) return null;
  const [, y, mo, d] = m;
  return new Date(Number(y), Number(mo) - 1, Number(d));
}

function cell(row: string[], index: number): string | null {
  if (index < 0) return null;
  const v = row[index]?.trim();
  return v ? v : null;
}

/** NH농협은행 인터넷뱅킹 "입출금거래내역조회" 엑셀(.xls/.xlsx) 내보내기 형식을 파싱합니다. */
function parseNHBank(rows: string[][]): ParsedBankStatement {
  let accountNumber: string | null = null;
  let accountHolder: string | null = null;
  let headerRowIndex = -1;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!accountNumber && row[0]?.includes("계좌번호")) {
      accountNumber = cell(row, 2);
    }
    if (!accountHolder && row[0]?.includes("예금주명")) {
      accountHolder = cell(row, 2);
    }
    if (row.some((c) => c?.trim() === "거래일자")) {
      headerRowIndex = i;
      break;
    }
  }

  if (headerRowIndex === -1) {
    throw new Error(
      "NH농협은행 거래내역 형식을 인식할 수 없습니다 ('거래일자' 헤더를 찾지 못했습니다)."
    );
  }

  const header = rows[headerRowIndex].map((h) => h?.trim() ?? "");
  const col = (label: string) => header.indexOf(label);

  const idx = {
    date: col("거래일자"),
    withdraw: col("출금금액(원)"),
    deposit: col("입금금액(원)"),
    balance: col("거래 후 잔액(원)"),
    description: col("거래내용"),
    counterparty: col("거래기록사항"),
    branch: col("거래점"),
    time: col("거래시간"),
    memo: col("이체메모"),
  };

  if (idx.date === -1 || idx.withdraw === -1 || idx.deposit === -1) {
    throw new Error("NH농협은행 거래내역 형식의 열 구성을 인식할 수 없습니다.");
  }

  const parsedRows: ParsedBankRow[] = [];

  for (let i = headerRowIndex + 1; i < rows.length; i++) {
    const row = rows[i];
    const date = toDate(row[idx.date]);
    if (!date) continue; // 빈 행, 합계 행 등은 건너뜀

    const deposit = toAmount(row[idx.deposit]);
    const withdraw = toAmount(row[idx.withdraw]);
    const amount = deposit ?? withdraw;
    if (!amount || amount <= 0) continue;

    parsedRows.push({
      transactionDate: date,
      transactionTime: cell(row, idx.time),
      type: deposit ? "INCOME" : "EXPENSE",
      amount,
      balanceAfter: toAmount(row[idx.balance]),
      description: cell(row, idx.description),
      counterparty: cell(row, idx.counterparty),
      branch: cell(row, idx.branch),
      memo: cell(row, idx.memo),
    });
  }

  return {
    bankName: BANK_LABEL.NH,
    accountNumber,
    accountHolder,
    rows: parsedRows,
  };
}

const MAX_FILE_SIZE = 10 * 1024 * 1024;

/** 은행 거래내역 엑셀 파일(.xls/.xlsx)을 파싱합니다. */
export function parseBankStatement(buffer: Buffer, bankType: BankType): ParsedBankStatement {
  if (buffer.length > MAX_FILE_SIZE) {
    throw new Error("파일이 너무 큽니다. 최대 10MB까지 업로드할 수 있습니다.");
  }

  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: "buffer", cellDates: false });
  } catch {
    throw new Error("엑셀 파일을 읽을 수 없습니다. 파일이 손상되지 않았는지 확인하세요.");
  }

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) throw new Error("엑셀 파일에 시트가 없습니다.");

  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: false,
    defval: "",
  }) as string[][];

  switch (bankType) {
    case "NH":
      return parseNHBank(rows);
    default:
      throw new Error("지원하지 않는 은행 형식입니다.");
  }
}
