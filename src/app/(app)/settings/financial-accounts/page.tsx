import Link from "next/link";
import { listFinancialAccounts, deleteFinancialAccount, setDefaultFinancialAccount } from "@/lib/actions/financialAccounts";
import { requireAdmin } from "@/lib/auth/session";
import { Card, EmptyState, PageHeader, PrimaryButton } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";

export default async function FinancialAccountsSettingsPage() {
  await requireAdmin();
  const accounts = await listFinancialAccounts();
  const bankAccounts = accounts.filter((a) => a.type === "BANK");
  const cardAccounts = accounts.filter((a) => a.type === "CARD");

  return (
    <div>
      <PageHeader
        title="통장/카드 관리"
        description="단체 명의의 통장과 카드를 등록해 두면 결의서·원장·은행거래 가져오기에서 선택/연동할 수 있습니다. 통장/카드 각각 처음 등록한 것이 자동으로 기본값이 되어 결의서 작성 시 자동 선택되며, 아래 '기본으로 지정'으로 언제든 바꿀 수 있습니다."
        action={<PrimaryButton href="/settings/financial-accounts/new">+ 새 통장/카드 등록</PrimaryButton>}
      />

      <div className="space-y-6">
        <FinancialAccountTable title="통장(계좌)" accounts={bankAccounts} kind="BANK" allAccounts={accounts} />
        <FinancialAccountTable title="카드" accounts={cardAccounts} kind="CARD" allAccounts={accounts} />
      </div>
    </div>
  );
}

function FinancialAccountTable({
  title,
  accounts,
  kind,
  allAccounts,
}: {
  title: string;
  accounts: Awaited<ReturnType<typeof listFinancialAccounts>>;
  kind: "BANK" | "CARD";
  allAccounts: Awaited<ReturnType<typeof listFinancialAccounts>>;
}) {
  async function removeAccount(id: string) {
    "use server";
    await deleteFinancialAccount(id);
  }

  async function makeDefault(id: string) {
    "use server";
    await setDefaultFinancialAccount(id);
  }

  return (
    <Card>
      <h2 className="mb-3 text-base font-semibold text-brand-900">{title}</h2>
      {accounts.length === 0 ? (
        <EmptyState message={`등록된 ${title}이(가) 없습니다.`} />
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                <th className="py-2 pr-3">별칭</th>
                <th className="py-2 pr-3">{kind === "BANK" ? "은행 / 계좌번호" : "카드사 / 번호"}</th>
                {kind === "CARD" && <th className="py-2 pr-3">연결된 통장</th>}
                <th className="py-2 pr-3 min-w-[8rem]">비고</th>
                <th className="py-2 pr-3">상태</th>
                <th className="py-2 pr-3 text-right">관리</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.id} className="border-b border-brand-50 last:border-0">
                  <td className="whitespace-nowrap py-2 pr-3 text-brand-800">
                    {a.name}
                    {a.isDefault && (
                      <span className="ml-1.5 rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                        기본
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap py-2 pr-3 text-brand-600">
                    {kind === "BANK"
                      ? [a.bankName, a.accountNumber].filter(Boolean).join(" / ") || "-"
                      : [a.cardCompany, a.cardNumberMasked].filter(Boolean).join(" / ") || "-"}
                  </td>
                  {kind === "CARD" && (
                    <td className="whitespace-nowrap py-2 pr-3 text-brand-600">
                      {allAccounts.find((b) => b.id === a.linkedBankAccountId)?.name ?? "-"}
                    </td>
                  )}
                  <td className="py-2 pr-3 text-brand-500">{a.memo ?? "-"}</td>
                  <td className="whitespace-nowrap py-2 pr-3">
                    {a.isActive ? (
                      <span className="text-xs font-medium text-brand-600">사용함</span>
                    ) : (
                      <span className="text-xs font-medium text-brand-300">사용 안 함</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap py-2 pr-3">
                    <div className="flex justify-end gap-2">
                      {!a.isDefault && a.isActive && (
                        <form action={makeDefault.bind(null, a.id)}>
                          <button type="submit" className="text-xs font-medium text-brand-600 hover:underline">
                            기본으로 지정
                          </button>
                        </form>
                      )}
                      <Link
                        href={`/settings/financial-accounts/${a.id}/edit`}
                        className="text-xs font-medium text-brand-600 hover:underline"
                      >
                        수정
                      </Link>
                      <DeleteButton
                        action={removeAccount.bind(null, a.id)}
                        confirmMessage={`'${a.name}'을(를) 삭제하시겠습니까?`}
                        label="삭제"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
