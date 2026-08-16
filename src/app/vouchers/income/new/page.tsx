import { listAccounts } from "@/lib/actions/accounts";
import { listProjects } from "@/lib/actions/projects";
import { createLedgerEntry } from "@/lib/actions/ledger";
import VoucherForm from "@/components/VoucherForm";
import { Card, PageHeader } from "@/components/ui";

export default async function NewIncomeVoucherPage() {
  const [accounts, projects] = await Promise.all([listAccounts(), listProjects()]);
  const incomeAccounts = accounts.filter((a) => a.type === "INCOME" && a.isActive);

  const createIncome = createLedgerEntry.bind(null, "INCOME");

  return (
    <div>
      <PageHeader title="수입 결의서 작성" description="후원금, 회비, 보조금 등 단체의 수입 내역을 결의합니다." />
      <Card className="max-w-2xl">
        <VoucherForm
          action={createIncome}
          accounts={incomeAccounts}
          projects={projects}
          typeLabel="수입"
          submitLabel="수입 결의서 등록"
          cancelHref="/ledger"
        />
      </Card>
    </div>
  );
}
