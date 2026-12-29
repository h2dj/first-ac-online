import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getLedgerEntry, deleteLedgerEntry, deleteAttachment } from "@/lib/actions/ledger";
import { getOrganization } from "@/lib/actions/organization";
import { requireUser } from "@/lib/auth/session";
import { Badge, Card, PageHeader, SecondaryButton, PrimaryButton } from "@/components/ui";
import PrintButton from "@/components/PrintButton";
import DeleteButton from "@/components/DeleteButton";
import KeyboardShortcuts, { type Shortcut } from "@/components/KeyboardShortcuts";
import { financialAccountLabel, formatDate, formatFileSize, formatWon, PAYMENT_METHOD_LABEL } from "@/lib/utils";

export default async function VoucherViewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { id } = await params;
  const { returnTo } = await searchParams;
  const [entry, org, user] = await Promise.all([getLedgerEntry(id), getOrganization(), requireUser()]);

  if (!entry) notFound();

  const canEdit = user.role !== "VIEWER";
  const isIncome = entry.type === "INCOME";
  const title = isIncome ? "수입 결의서" : "지출 결의서";
  const listHref = returnTo || "/ledger";
  const editHref = `/vouchers/${id}/edit${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`;
  const shortcuts: Shortcut[] = [
    ...(canEdit ? [{ key: "e", type: "href" as const, href: editHref }] : []),
    { key: "Escape", type: "href" as const, href: listHref },
  ];

  async function removeEntry() {
    "use server";
    await deleteLedgerEntry(id);
    redirect(listHref);
  }

  return (
    <div>
      <KeyboardShortcuts shortcuts={shortcuts} />
      <PageHeader
        title={title}
        description={`결의서 번호: ${entry.voucherNo}`}
        action={
          <div className="flex flex-wrap gap-2">
            <PrintButton />
            {canEdit && (
              <>
                <SecondaryButton href={editHref}>수정</SecondaryButton>
                <DeleteButton action={removeEntry} confirmMessage="이 결의서를 삭제하시겠습니까?" />
              </>
            )}
            <PrimaryButton href={listHref}>목록으로</PrimaryButton>
          </div>
        }
      />

      {entry.feeForEntry && (
        <div className="no-print mx-auto mb-4 max-w-3xl rounded-md bg-brand-50 px-4 py-3 text-sm text-brand-700">
          이 결의서는{" "}
          <Link href={`/vouchers/${entry.feeForEntry.id}`} className="underline">
            {entry.feeForEntry.voucherNo}
          </Link>{" "}
          결의서에서 분리된 은행수수료입니다. 수정은 원래 결의서에서 할 수 있습니다.
        </div>
      )}

      <Card className="print-area mx-auto max-w-3xl">
        <div className="mb-6 border-b border-brand-100 pb-4 text-center">
          <p className="text-sm text-brand-500">{org.name}</p>
          <h2 className="mt-1 text-2xl font-bold tracking-wide text-brand-900">{title}</h2>
        </div>

        <div className="mb-6 flex justify-end">
          <Badge type={entry.type as "INCOME" | "EXPENSE"} />
        </div>

        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          <Row label="결의서 번호" value={entry.voucherNo} />
          <Row label="날짜" value={formatDate(entry.date)} />
          <Row label="계정과목" value={`[${entry.account.code}] ${entry.account.name}`} />
          <Row label="사업/프로젝트" value={entry.project?.name ?? "미지정"} />
          <Row label="금액" value={formatWon(entry.amount)} emphasize />
          <Row label="결제 수단" value={PAYMENT_METHOD_LABEL[entry.paymentMethod] ?? entry.paymentMethod} />
          <Row label="통장/카드" value={financialAccountLabel(entry.financialAccount)} />
          <Row label="거래처/지급처" value={entry.counterparty?.name ?? "-"} />
          {entry.bankFeeEntry && (
            <Row label="은행수수료" value={`${formatWon(entry.bankFeeEntry.amount)} (분리 기록됨)`} />
          )}
          <Row label="증빙" value={entry.attachmentNote ?? "-"} />
          <Row label="결의자" value={entry.drafterName ?? "-"} />
          <Row label="승인자" value={entry.approverName ?? "-"} />
        </dl>

        <div className="mt-6 border-t border-brand-100 pt-4">
          <p className="text-xs font-semibold text-brand-500">적요</p>
          <p className="mt-1 text-sm text-brand-900">{entry.description}</p>
        </div>

        {entry.memo && (
          <div className="mt-4">
            <p className="text-xs font-semibold text-brand-500">비고</p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-brand-700">{entry.memo}</p>
          </div>
        )}

        <div className="no-print mt-6 border-t border-brand-100 pt-4">
          <p className="mb-2 text-xs font-semibold text-brand-500">첨부 파일 ({entry.attachments.length})</p>
          {entry.attachments.length === 0 ? (
            <p className="text-sm text-brand-400">첨부된 증빙 파일이 없습니다.</p>
          ) : (
            <ul className="space-y-1.5">
              {entry.attachments.map((file) => {
                async function removeFile() {
                  "use server";
                  await deleteAttachment(file.id);
                }
                return (
                  <li
                    key={file.id}
                    className="flex items-center justify-between rounded-md border border-brand-100 px-3 py-2 text-sm"
                  >
                    <a
                      href={`/api/attachments/${file.id}`}
                      className="truncate text-brand-700 hover:underline"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {file.fileName}
                    </a>
                    <div className="flex flex-shrink-0 items-center gap-3">
                      <span className="text-xs text-brand-400">{formatFileSize(file.size)}</span>
                      {canEdit && (
                        <DeleteButton
                          action={removeFile}
                          confirmMessage={`'${file.fileName}' 파일을 삭제하시겠습니까?`}
                          label="삭제"
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 border-t border-brand-100 pt-4 text-center text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-brand-400">결의자(작성)</p>
            <p className="mt-8 border-t border-brand-200 pt-1">{entry.drafterName ?? ""}</p>
          </div>
          <div>
            <p className="text-xs text-brand-400">승인</p>
            <p className="mt-8 border-t border-brand-200 pt-1">{entry.approverName ?? ""}</p>
          </div>
        </div>
      </Card>
    </div>
  );
}

function Row({ label, value, emphasize }: { label: string; value: string; emphasize?: boolean }) {
  return (
    <div className="flex justify-between border-b border-brand-50 pb-2 sm:block sm:border-0 sm:pb-0">
      <dt className="text-xs font-semibold text-brand-500">{label}</dt>
      <dd className={`mt-0.5 text-sm ${emphasize ? "text-base font-bold text-brand-900" : "text-brand-800"}`}>
        {value}
      </dd>
    </div>
  );
}
