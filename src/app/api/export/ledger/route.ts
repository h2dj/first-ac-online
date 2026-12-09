import { NextResponse } from "next/server";
import { listLedgerEntries, type LedgerFilter } from "@/lib/actions/ledger";
import { getOrganization } from "@/lib/actions/organization";
import { buildLedgerWorkbookBuffer } from "@/lib/excel";
import { contentDisposition, todayInputValue } from "@/lib/utils";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const type = searchParams.get("type");
  const filter: LedgerFilter = {
    type: type === "INCOME" || type === "EXPENSE" ? type : undefined,
    accountId: searchParams.get("accountId") || undefined,
    projectId: searchParams.get("projectId") || undefined,
    financialAccountId: searchParams.get("financialAccountId") || undefined,
    counterpartyId: searchParams.get("counterpartyId") || undefined,
    from: searchParams.get("from") || undefined,
    to: searchParams.get("to") || undefined,
    q: searchParams.get("q") || undefined,
    dateDir: searchParams.get("dir") === "asc" ? "asc" : undefined,
  };

  const [entries, org] = await Promise.all([listLedgerEntries(filter), getOrganization()]);
  const buffer = await buildLedgerWorkbookBuffer(entries, org.name);

  const fileName = `원장_${todayInputValue()}.xlsx`;

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": contentDisposition(fileName),
      "Cache-Control": "private, no-store",
    },
  });
}
