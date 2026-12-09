import { counterpartyTotals } from "@/lib/actions/counterparties";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import CounterpartyTable from "@/components/CounterpartyTable";

export default async function CounterpartiesPage() {
  const totals = await counterpartyTotals();

  return (
    <div>
      <PageHeader
        title="거래처별 현황"
        description="원장에 기록된 거래처별로 수입·지출 합계를 보여줍니다. 거래처명을 누르면 결산서, 수입/지출 합계를 누르면 해당 원장 내역을 팝업으로 볼 수 있습니다."
      />

      <Card>
        {totals.length === 0 ? (
          <EmptyState message="아직 거래처가 입력된 원장 기록이 없습니다." />
        ) : (
          <CounterpartyTable totals={totals} />
        )}
      </Card>
    </div>
  );
}
