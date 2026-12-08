import { listAccounts } from "@/lib/actions/accounts";
import { requireAdmin } from "@/lib/auth/session";
import { Card, EmptyState, PageHeader, PrimaryButton } from "@/components/ui";
import AccountTree from "@/components/AccountTree";

export default async function AccountsSettingsPage() {
  await requireAdmin();
  const accounts = await listAccounts();
  const incomeAccounts = accounts.filter((a) => a.type === "INCOME");
  const expenseAccounts = accounts.filter((a) => a.type === "EXPENSE");

  return (
    <div>
      <PageHeader
        title="계정과목 설정"
        description="원장 입력과 결산서에 사용되는 계정과목을 관리합니다."
        action={<PrimaryButton href="/settings/accounts/new">+ 새 계정과목</PrimaryButton>}
      />

      <div className="space-y-6">
        <Card>
          <h2 className="mb-3 text-base font-semibold text-brand-900">수입 계정과목</h2>
          {incomeAccounts.length === 0 ? (
            <EmptyState message="등록된 계정과목이 없습니다." />
          ) : (
            <AccountTree accounts={incomeAccounts} />
          )}
        </Card>
        <Card>
          <h2 className="mb-3 text-base font-semibold text-brand-900">지출 계정과목</h2>
          {expenseAccounts.length === 0 ? (
            <EmptyState message="등록된 계정과목이 없습니다." />
          ) : (
            <AccountTree accounts={expenseAccounts} />
          )}
        </Card>
      </div>
    </div>
  );
}
