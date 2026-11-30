import { createFinancialAccount } from "@/lib/actions/financialAccounts";
import { requireAdmin } from "@/lib/auth/session";
import FinancialAccountForm from "@/components/FinancialAccountForm";
import { Card, PageHeader } from "@/components/ui";

export default async function NewFinancialAccountPage() {
  await requireAdmin();
  return (
    <div>
      <PageHeader title="새 통장/카드 등록" />
      <Card className="max-w-xl">
        <FinancialAccountForm action={createFinancialAccount} submitLabel="등록" cancelHref="/settings/financial-accounts" />
      </Card>
    </div>
  );
}
