import Link from "next/link";
import { listAccounts, deleteAccount } from "@/lib/actions/accounts";
import { sortAccountsForDisplay } from "@/lib/accountHierarchy";
import { requireAdmin } from "@/lib/auth/session";
import { Card, EmptyState, PageHeader, PrimaryButton } from "@/components/ui";
import { ACCOUNT_LEVEL_LABEL } from "@/lib/utils";
import DeleteButton from "@/components/DeleteButton";

export default async function AccountsSettingsPage() {
  await requireAdmin();
  const accounts = await listAccounts();
  const incomeAccounts = sortAccountsForDisplay(accounts.filter((a) => a.type === "INCOME"));
  const expenseAccounts = sortAccountsForDisplay(accounts.filter((a) => a.type === "EXPENSE"));

  return (
    <div>
      <PageHeader
        title="계정과목 설정"
        description="원장 입력과 결산서에 사용되는 계정과목을 관리합니다."
        action={<PrimaryButton href="/settings/accounts/new">+ 새 계정과목</PrimaryButton>}
      />

      <div className="space-y-6">
        <AccountTable title="수입 계정과목" accounts={incomeAccounts} />
        <AccountTable title="지출 계정과목" accounts={expenseAccounts} />
      </div>
    </div>
  );
}

function AccountTable({
  title,
  accounts,
}: {
  title: string;
  accounts: ReturnType<typeof sortAccountsForDisplay<Awaited<ReturnType<typeof listAccounts>>[number]>>;
}) {
  async function removeAccount(id: string) {
    "use server";
    await deleteAccount(id);
  }

  return (
    <Card>
      <h2 className="mb-3 text-base font-semibold text-brand-900">{title}</h2>
      {accounts.length === 0 ? (
        <EmptyState message="등록된 계정과목이 없습니다." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                <th className="py-2 pr-3">레벨</th>
                <th className="py-2 pr-3">코드</th>
                <th className="py-2 pr-3">계정명</th>
                <th className="py-2 pr-3">설명</th>
                <th className="py-2 pr-3">상태</th>
                <th className="py-2 pr-3 text-right">관리</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.id} className="border-b border-brand-50 last:border-0">
                  <td className="py-2 pr-3 text-xs text-brand-400">{ACCOUNT_LEVEL_LABEL[a.level]}</td>
                  <td className="py-2 pr-3 font-mono text-xs text-brand-600">{a.code}</td>
                  <td className="py-2 pr-3 text-brand-800">
                    <span style={{ paddingLeft: `${a.depth * 1.25}rem` }}>{a.name}</span>
                  </td>
                  <td className="py-2 pr-3 text-brand-500">{a.description ?? "-"}</td>
                  <td className="py-2 pr-3">
                    {a.isActive ? (
                      <span className="text-xs font-medium text-brand-600">사용함</span>
                    ) : (
                      <span className="text-xs font-medium text-brand-300">사용 안 함</span>
                    )}
                  </td>
                  <td className="py-2 pr-3">
                    <div className="flex justify-end gap-2">
                      {a.level !== "SEMOK" && (
                        <Link
                          href={`/settings/accounts/new?parentId=${a.id}`}
                          className="text-xs font-medium text-brand-600 hover:underline"
                        >
                          + 하위 추가
                        </Link>
                      )}
                      <Link
                        href={`/settings/accounts/${a.id}/edit`}
                        className="text-xs font-medium text-brand-600 hover:underline"
                      >
                        수정
                      </Link>
                      <DeleteButton
                        action={removeAccount.bind(null, a.id)}
                        confirmMessage={`'${a.name}' 계정과목을 삭제하시겠습니까?`}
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
