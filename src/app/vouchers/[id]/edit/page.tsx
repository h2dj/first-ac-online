import { notFound } from "next/navigation";
import { getLedgerEntry, updateLedgerEntry } from "@/lib/actions/ledger";
import { listAccounts } from "@/lib/actions/accounts";
import { listProjects } from "@/lib/actions/projects";
import VoucherForm from "@/components/VoucherForm";
import { Card, PageHeader } from "@/components/ui";

export default async function EditVoucherPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [entry, accounts, projects] = await Promise.all([
    getLedgerEntry(id),
    listAccounts(),
    listProjects(),
  ]);

  if (!entry) notFound();

  const typeAccounts = accounts.filter(
    (a) => a.type === entry.type && (a.isActive || a.id === entry.accountId)
  );
  const typeLabel = entry.type === "INCOME" ? "수입" : "지출";
  const updateEntry = updateLedgerEntry.bind(null, id);

  return (
    <div>
      <PageHeader title={`${typeLabel} 결의서 수정`} description={`결의서 번호: ${entry.voucherNo}`} />
      <Card className="max-w-2xl">
        <VoucherForm
          action={updateEntry}
          accounts={typeAccounts}
          projects={projects}
          typeLabel={typeLabel}
          submitLabel="수정 내용 저장"
          cancelHref={`/vouchers/${id}`}
          defaults={{
            date: entry.date,
            accountId: entry.accountId,
            projectId: entry.projectId,
            amount: entry.amount,
            counterparty: entry.counterparty,
            description: entry.description,
            paymentMethod: entry.paymentMethod,
            drafterName: entry.drafterName,
            approverName: entry.approverName,
            attachmentNote: entry.attachmentNote,
            memo: entry.memo,
          }}
        />
      </Card>
    </div>
  );
}
