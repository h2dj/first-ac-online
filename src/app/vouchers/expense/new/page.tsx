import { listAccounts } from "@/lib/actions/accounts";
import { listProjects } from "@/lib/actions/projects";
import { createLedgerEntry } from "@/lib/actions/ledger";
import VoucherForm from "@/components/VoucherForm";
import { Card, PageHeader } from "@/components/ui";

export default async function NewExpenseVoucherPage() {
  const [accounts, projects] = await Promise.all([listAccounts(), listProjects()]);
  const expenseAccounts = accounts.filter((a) => a.type === "EXPENSE" && a.isActive);

  const createExpense = createLedgerEntry.bind(null, "EXPENSE");

  return (
    <div>
      <PageHeader title="지출 결의서 작성" description="인건비, 사업비 등 단체의 지출 내역을 결의합니다." />
      <Card className="max-w-2xl">
        <VoucherForm
          action={createExpense}
          accounts={expenseAccounts}
          projects={projects}
          typeLabel="지출"
          submitLabel="지출 결의서 등록"
          cancelHref="/ledger"
        />
      </Card>
    </div>
  );
}
