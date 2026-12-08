import "server-only";

import ExcelJS from "exceljs";
import type { Statement } from "@/lib/actions/reports";
import { ENTRY_TYPE_LABEL, financialAccountLabel, PAYMENT_METHOD_LABEL } from "@/lib/utils";

type LedgerEntryRow = {
  voucherNo: string;
  type: string;
  date: Date;
  account: { code: string; name: string };
  project: { name: string } | null;
  financialAccount: {
    type: string;
    name: string;
    bankName: string | null;
    accountNumber: string | null;
    cardCompany: string | null;
    cardNumberMasked: string | null;
  } | null;
  amount: number;
  counterparty: { name: string } | null;
  description: string;
  paymentMethod: string;
  drafterName: string | null;
  approverName: string | null;
};

const HEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FF277957" },
};

function styleHeaderRow(row: ExcelJS.Row) {
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = HEADER_FILL;
    cell.alignment = { vertical: "middle", horizontal: "center" };
  });
}

export async function buildLedgerWorkbookBuffer(entries: LedgerEntryRow[], orgName: string) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "First AC Online";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("원장");

  sheet.columns = [
    { header: "날짜", key: "date", width: 12 },
    { header: "결의서번호", key: "voucherNo", width: 18 },
    { header: "구분", key: "type", width: 8 },
    { header: "계정코드", key: "accountCode", width: 10 },
    { header: "계정과목", key: "accountName", width: 16 },
    { header: "사업", key: "project", width: 20 },
    { header: "통장/카드", key: "financialAccount", width: 22 },
    { header: "적요", key: "description", width: 30 },
    { header: "거래처", key: "counterparty", width: 16 },
    { header: "결제수단", key: "paymentMethod", width: 10 },
    { header: "금액", key: "amount", width: 14 },
    { header: "결의자", key: "drafterName", width: 10 },
    { header: "승인자", key: "approverName", width: 10 },
  ];

  styleHeaderRow(sheet.getRow(1));

  let totalIncome = 0;
  let totalExpense = 0;

  for (const entry of entries) {
    sheet.addRow({
      date: entry.date.toISOString().slice(0, 10),
      voucherNo: entry.voucherNo,
      type: ENTRY_TYPE_LABEL[entry.type] ?? entry.type,
      accountCode: entry.account.code,
      accountName: entry.account.name,
      project: entry.project?.name ?? "",
      financialAccount: entry.financialAccount ? financialAccountLabel(entry.financialAccount) : "",
      description: entry.description,
      counterparty: entry.counterparty?.name ?? "",
      paymentMethod: PAYMENT_METHOD_LABEL[entry.paymentMethod] ?? entry.paymentMethod,
      amount: entry.amount,
      drafterName: entry.drafterName ?? "",
      approverName: entry.approverName ?? "",
    });

    if (entry.type === "INCOME") totalIncome += entry.amount;
    else totalExpense += entry.amount;
  }

  sheet.getColumn("amount").numFmt = "#,##0";

  const summarySheet = workbook.addWorksheet("요약");
  summarySheet.columns = [
    { header: "항목", key: "label", width: 20 },
    { header: "금액", key: "value", width: 18 },
  ];
  styleHeaderRow(summarySheet.getRow(1));
  summarySheet.addRow({ label: "단체명", value: orgName });
  summarySheet.addRow({ label: "수입 합계", value: totalIncome });
  summarySheet.addRow({ label: "지출 합계", value: totalExpense });
  summarySheet.addRow({ label: "차액", value: totalIncome - totalExpense });
  summarySheet.addRow({ label: "건수", value: entries.length });
  summarySheet.getColumn("value").numFmt = "#,##0";

  return workbook.xlsx.writeBuffer();
}

export async function buildStatementWorkbookBuffer(statement: Statement, orgName: string) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "First AC Online";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("수지계산서");

  sheet.mergeCells("A1:C1");
  sheet.getCell("A1").value = `${orgName} 수지계산서`;
  sheet.getCell("A1").font = { bold: true, size: 14 };

  sheet.mergeCells("A2:C2");
  const periodLabel = `대상 기간: ${statement.from ?? "처음"} ~ ${statement.to ?? "현재"}${
    statement.projectName ? ` · 사업: ${statement.projectName}` : ""
  }${statement.counterpartyName ? ` · 거래처: ${statement.counterpartyName}` : ""}${
    statement.financialAccountName ? ` · 통장/카드: ${statement.financialAccountName}` : ""
  }`;
  sheet.getCell("A2").value = periodLabel;
  sheet.getCell("A2").font = { italic: true, color: { argb: "FF666666" } };

  sheet.columns = [
    { key: "code", width: 10 },
    { key: "name", width: 24 },
    { key: "amount", width: 16 },
  ];

  let rowIndex = 4;

  rowIndex = writeStatementSection(sheet, rowIndex, "Ⅰ. 수입", statement.incomeLines, statement.totalIncome);
  rowIndex += 1;
  rowIndex = writeStatementSection(sheet, rowIndex, "Ⅱ. 지출", statement.expenseLines, statement.totalExpense);
  rowIndex += 1;

  const balanceRow = sheet.getRow(rowIndex);
  balanceRow.getCell(1).value = "수지 차액 (수입 - 지출)";
  balanceRow.getCell(1).font = { bold: true };
  balanceRow.getCell(3).value = statement.balance;
  balanceRow.getCell(3).font = { bold: true };
  balanceRow.getCell(3).numFmt = "#,##0";

  return workbook.xlsx.writeBuffer();
}

function writeStatementSection(
  sheet: ExcelJS.Worksheet,
  startRow: number,
  title: string,
  lines: { code: string; name: string; depth: number; hasChildren: boolean; amount: number }[],
  total: number
): number {
  let row = startRow;

  sheet.getCell(`A${row}`).value = title;
  sheet.getCell(`A${row}`).font = { bold: true };
  row += 1;

  const headerRow = sheet.getRow(row);
  headerRow.getCell(1).value = "코드";
  headerRow.getCell(2).value = "계정과목";
  headerRow.getCell(3).value = "금액";
  styleHeaderRow(headerRow);
  row += 1;

  if (lines.length === 0) {
    sheet.getCell(`A${row}`).value = "해당 기간의 내역이 없습니다.";
    row += 1;
  } else {
    for (const line of lines) {
      const r = sheet.getRow(row);
      r.getCell(1).value = line.code;
      r.getCell(2).value = `${"　".repeat(line.depth)}${line.name}${line.hasChildren ? " (소계)" : ""}`;
      r.getCell(3).value = line.amount;
      r.getCell(3).numFmt = "#,##0";
      if (line.hasChildren) {
        r.getCell(2).font = { bold: true };
        r.getCell(3).font = { bold: true };
      }
      row += 1;
    }
  }

  const totalRow = sheet.getRow(row);
  totalRow.getCell(2).value = "합계";
  totalRow.getCell(2).font = { bold: true };
  totalRow.getCell(3).value = total;
  totalRow.getCell(3).font = { bold: true };
  totalRow.getCell(3).numFmt = "#,##0";
  row += 1;

  return row;
}
