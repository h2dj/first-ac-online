import { NextResponse } from "next/server";
import { buildStatement } from "@/lib/actions/reports";
import { getOrganization } from "@/lib/actions/organization";
import { buildStatementWorkbookBuffer } from "@/lib/excel";
import { requireUser } from "@/lib/auth/session";
import { contentDisposition, todayInputValue } from "@/lib/utils";

export async function GET(request: Request) {
  await requireUser();

  const { searchParams } = new URL(request.url);
  const filter = {
    from: searchParams.get("from") || undefined,
    to: searchParams.get("to") || undefined,
    projectId: searchParams.get("projectId") || undefined,
    counterpartyId: searchParams.get("counterpartyId") || undefined,
    financialAccountId: searchParams.get("financialAccountId") || undefined,
  };

  const [statement, org] = await Promise.all([buildStatement(filter), getOrganization()]);
  const buffer = await buildStatementWorkbookBuffer(statement, org.name);

  const fileName = `결산서_${todayInputValue()}.xlsx`;

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": contentDisposition(fileName),
      "Cache-Control": "private, no-store",
    },
  });
}
