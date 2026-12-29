import { notFound } from "next/navigation";
import { getLedgerEntry, updateLedgerEntry } from "@/lib/actions/ledger";
import { listAccounts } from "@/lib/actions/accounts";
import { accountOptionsFor } from "@/lib/accountHierarchy";
import type { AccountType } from "@/types";
import { listProjects } from "@/lib/actions/projects";
import { listFinancialAccounts } from "@/lib/actions/financialAccounts";
import { requireEditor } from "@/lib/auth/session";
import VoucherForm from "@/components/VoucherForm";
import { Card, PageHeader } from "@/components/ui";

export default async function EditVoucherPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  await requireEditor();
  const { id } = await params;
  const { returnTo } = await searchParams;
  const [entry, accounts, projects, financialAccounts] = await Promise.all([
    getLedgerEntry(id),
    listAccounts(),
    listProjects(),
    listFinancialAccounts(),
  ]);

  if (!entry) notFound();

  const typeAccounts = accountOptionsFor(accounts, entry.type as AccountType, entry.accountId);
  const availableFinancialAccounts = financialAccounts.filter(
    (fa) => fa.isActive || fa.id === entry.financialAccountId
  );
  const typeLabel = entry.type === "INCOME" ? "수입" : "지출";
  const updateEntry = updateLedgerEntry.bind(null, id);
  const cancelHref = `/vouchers/${id}${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`;

  return (
    <div>
      <PageHeader title={`${typeLabel} 결의서 수정`} description={`결의서 번호: ${entry.voucherNo}`} />
      <Card className="max-w-2xl">
        <VoucherForm
          action={updateEntry}
          accounts={typeAccounts}
          projects={projects}
          financialAccounts={availableFinancialAccounts}
          typeLabel={typeLabel}
          submitLabel="수정 내용 저장"
          cancelHref={cancelHref}
          returnTo={returnTo}
          defaults={{
            date: entry.date,
            accountId: entry.accountId,
            projectId: entry.projectId,
            financialAccountId: entry.financialAccountId,
            amount: entry.amount + (entry.bankFeeEntry?.amount ?? 0),
            counterparty: entry.counterparty?.name ?? null,
            description: entry.description,
            paymentMethod: entry.paymentMethod,
            drafterName: entry.drafterName,
            approverName: entry.approverName,
            attachmentNote: entry.attachmentNote,
            memo: entry.memo,
            bankFeeAmount: entry.bankFeeEntry?.amount ?? null,
            bankFeeAccountId: entry.bankFeeEntry?.accountId ?? null,
          }}
        />
      </Card>
    </div>
  );
}
