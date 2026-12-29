import { listAccounts } from "@/lib/actions/accounts";
import { accountOptionsFor } from "@/lib/accountHierarchy";
import { listProjects } from "@/lib/actions/projects";
import { listFinancialAccounts } from "@/lib/actions/financialAccounts";
import { createLedgerEntry } from "@/lib/actions/ledger";
import { requireEditor } from "@/lib/auth/session";
import VoucherForm from "@/components/VoucherForm";
import { Card, PageHeader } from "@/components/ui";

export default async function NewIncomeVoucherPage() {
  await requireEditor();
  const [accounts, projects, financialAccounts] = await Promise.all([
    listAccounts(),
    listProjects(),
    listFinancialAccounts(),
  ]);
  const incomeAccounts = accountOptionsFor(accounts, "INCOME");
  const activeFinancialAccounts = financialAccounts.filter((fa) => fa.isActive);

  const createIncome = createLedgerEntry.bind(null, "INCOME");

  return (
    <div>
      <PageHeader title="수입 결의서 작성" description="후원금, 회비, 보조금 등 단체의 수입 내역을 결의합니다." />
      <Card className="max-w-2xl">
        <VoucherForm
          action={createIncome}
          accounts={incomeAccounts}
          projects={projects}
          financialAccounts={activeFinancialAccounts}
          typeLabel="수입"
          submitLabel="수입 결의서 등록"
          cancelHref="/ledger"
        />
      </Card>
    </div>
  );
}
