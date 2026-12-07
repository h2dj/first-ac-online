import { notFound } from "next/navigation";
import { getFinancialAccount, listFinancialAccounts, updateFinancialAccount } from "@/lib/actions/financialAccounts";
import { requireAdmin } from "@/lib/auth/session";
import FinancialAccountForm from "@/components/FinancialAccountForm";
import { Card, PageHeader } from "@/components/ui";

export default async function EditFinancialAccountPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [account, accounts] = await Promise.all([getFinancialAccount(id), listFinancialAccounts()]);
  if (!account) notFound();

  const bankAccounts = accounts.filter((a) => a.type === "BANK" && (a.isActive || a.id === account.linkedBankAccountId));
  const updateThisAccount = updateFinancialAccount.bind(null, id);

  return (
    <div>
      <PageHeader title="통장/카드 수정" description={account.name} />
      <Card className="max-w-xl">
        <FinancialAccountForm
          action={updateThisAccount}
          defaults={account}
          bankAccounts={bankAccounts}
          submitLabel="수정 내용 저장"
          cancelHref="/settings/financial-accounts"
          showActiveToggle
        />
      </Card>
    </div>
  );
}
