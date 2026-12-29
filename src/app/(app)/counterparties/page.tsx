import { counterpartyTotals, listCounterpartiesForManagement } from "@/lib/actions/counterparties";
import { requireUser } from "@/lib/auth/session";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import CounterpartyTable from "@/components/CounterpartyTable";
import CounterpartyManageTable from "@/components/CounterpartyManageTable";
import KeyboardShortcuts from "@/components/KeyboardShortcuts";

export default async function CounterpartiesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const user = await requireUser();
  const canEdit = user.role !== "VIEWER";

  const [totals, manageList] = await Promise.all([
    counterpartyTotals(),
    canEdit ? listCounterpartiesForManagement(sp.q) : Promise.resolve([]),
  ]);

  return (
    <div>
      {canEdit && <KeyboardShortcuts shortcuts={[{ key: "/", type: "focus", targetId: "counterparty-search-q" }]} />}
      <PageHeader
        title="거래처별 현황"
        description="원장에 기록된 거래처별로 수입·지출 합계를 보여줍니다. 거래처명을 누르면 결산서, 수입/지출 합계를 누르면 해당 원장 내역을 팝업으로 볼 수 있습니다."
      />

      <Card className="mb-6">
        {totals.length === 0 ? (
          <EmptyState message="아직 거래처가 입력된 원장 기록이 없습니다." />
        ) : (
          <CounterpartyTable totals={totals} />
        )}
      </Card>

      {canEdit && (
        <Card>
          <h2 className="mb-1 text-sm font-semibold text-brand-900">거래처 관리</h2>
          <p className="mb-3 text-xs text-brand-500">
            거래처명을 바로 고쳐 쓸 수 있고, 같은 거래처가 다른 이름으로 중복 입력됐다면
            체크박스로 2개 이상 선택해 하나로 통합할 수 있습니다. 원장 기록이 없는(미사용)
            거래처는 삭제할 수 있습니다.
          </p>
          <CounterpartyManageTable counterparties={manageList} query={sp.q ?? ""} />
        </Card>
      )}
    </div>
  );
}
