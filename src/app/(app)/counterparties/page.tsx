import Link from "next/link";
import { counterpartyTotals } from "@/lib/actions/counterparties";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { formatWon } from "@/lib/utils";

export default async function CounterpartiesPage() {
  const totals = await counterpartyTotals();

  return (
    <div>
      <PageHeader
        title="거래처별 현황"
        description="원장에 기록된 거래처별로 수입·지출 합계를 보여줍니다. 거래처명을 누르면 그 거래처의 원장과 결산서를 바로 확인할 수 있습니다."
      />

      <Card>
        {totals.length === 0 ? (
          <EmptyState message="아직 거래처가 입력된 원장 기록이 없습니다." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                  <th className="py-2 pr-3">거래처</th>
                  <th className="py-2 pr-3 text-right">건수</th>
                  <th className="py-2 pr-3 text-right">수입 합계</th>
                  <th className="py-2 pr-3 text-right">지출 합계</th>
                  <th className="py-2 pr-3"></th>
                </tr>
              </thead>
              <tbody>
                {totals.map((cp) => (
                  <tr key={cp.id} className="border-b border-brand-50 last:border-0">
                    <td className="py-2 pr-3 font-medium text-brand-900">{cp.name}</td>
                    <td className="py-2 pr-3 text-right text-brand-700">{cp.count}건</td>
                    <td className="py-2 pr-3 text-right text-brand-700">{formatWon(cp.incomeTotal)}</td>
                    <td className="py-2 pr-3 text-right text-brand-700">{formatWon(cp.expenseTotal)}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">
                      <div className="flex justify-end gap-3 text-xs">
                        <Link href={`/ledger?counterpartyId=${cp.id}`} className="text-brand-600 hover:underline">
                          원장 보기
                        </Link>
                        <Link href={`/reports?counterpartyId=${cp.id}`} className="text-brand-600 hover:underline">
                          결산서 보기
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
