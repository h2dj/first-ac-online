import Link from "next/link";
import {
  listPendingImports,
  uploadBankStatement,
  confirmImportedTransaction,
  deleteImportedTransaction,
  discardAllPendingImports,
} from "@/lib/actions/bankImport";
import { listAccounts } from "@/lib/actions/accounts";
import { listProjects } from "@/lib/actions/projects";
import { listFinancialAccounts } from "@/lib/actions/financialAccounts";
import { Badge, Card, EmptyState, PageHeader, PrimaryButton } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import { financialAccountLabel, formatDate, formatWon, PAYMENT_METHOD_LABEL } from "@/lib/utils";
import { PAYMENT_METHODS } from "@/types";

type SearchParams = { imported?: string; skipped?: string; matched?: string };

export default async function BankImportPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const [pending, accounts, projects, financialAccounts] = await Promise.all([
    listPendingImports(),
    listAccounts(),
    listProjects(),
    listFinancialAccounts(),
  ]);

  const activeAccounts = accounts.filter((a) => a.isActive);
  const activeFinancialAccounts = financialAccounts.filter((fa) => fa.isActive);

  return (
    <div>
      <PageHeader
        title="은행 거래내역 가져오기"
        description="은행에서 내려받은 거래내역 엑셀 파일을 업로드하면 대기 목록에 쌓입니다. 계정과목을 지정해야 원장에 확정됩니다."
      />

      {(sp.imported || sp.skipped) && (
        <div className="mb-6 rounded-md bg-brand-50 px-4 py-3 text-sm text-brand-700">
          {sp.imported}건을 새로 가져왔습니다
          {sp.skipped && Number(sp.skipped) > 0 ? ` (이미 가져온 거래 ${sp.skipped}건은 건너뜀)` : ""}.
          {Number(sp.imported) > 0 && sp.matched === "0" && (
            <span className="mt-1 block text-brand-500">
              파일의 계좌번호가 등록된 통장과 일치하지 않아 자동 연결되지 않았습니다. 아래에서
              직접 지정하거나,{" "}
              <Link href="/settings/financial-accounts/new" className="underline">
                통장/카드 관리
              </Link>
              에서 먼저 등록해 두면 다음부터 자동으로 연결됩니다.
            </span>
          )}
        </div>
      )}

      <Card className="mb-6 max-w-xl">
        <h2 className="mb-3 text-sm font-semibold text-brand-900">파일 업로드</h2>
        <form action={uploadBankStatement} className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-brand-800">은행</span>
            <select name="bankType" defaultValue="NH" className="input">
              <option value="NH">NH농협은행 (입출금거래내역조회 엑셀)</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-brand-800">거래내역 파일 (.xls, .xlsx)</span>
            <input
              type="file"
              name="file"
              accept=".xls,.xlsx"
              required
              className="input file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-brand-700"
            />
          </label>
          <PrimaryButton type="submit">가져오기</PrimaryButton>
        </form>
      </Card>

      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-brand-900">
            계정과목 대기 중 ({pending.length}건)
          </h2>
          {pending.length > 0 && (
            <DeleteButton
              action={discardAllPendingImports}
              confirmMessage={`대기 중인 거래 ${pending.length}건을 전부 버리시겠습니까? 원장에는 기록되지 않으며, 되돌릴 수 없습니다.`}
              label="대기 중인 거래 전체 버리기"
            />
          )}
        </div>
        {pending.length === 0 ? (
          <EmptyState message="대기 중인 거래가 없습니다. 거래내역 파일을 업로드해 보세요." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                  <th className="py-2 pr-3">날짜</th>
                  <th className="py-2 pr-3">구분</th>
                  <th className="py-2 pr-3 text-right">금액</th>
                  <th className="py-2 pr-3">거래내용</th>
                  <th className="py-2 pr-3">거래처</th>
                  <th className="py-2 pr-3">메모</th>
                  <th className="py-2 pr-3">계정과목 지정</th>
                  <th className="py-2 pr-3"></th>
                </tr>
              </thead>
              <tbody>
                {pending.map((row) => {
                  const matchingAccounts = activeAccounts.filter((a) => a.type === row.type);
                  const financialAccountOptions = activeFinancialAccounts.some(
                    (fa) => fa.id === row.financialAccountId
                  )
                    ? activeFinancialAccounts
                    : row.financialAccount
                      ? [...activeFinancialAccounts, row.financialAccount]
                      : activeFinancialAccounts;
                  const confirmRow = confirmImportedTransaction.bind(null, row.id);
                  const removeRow = deleteImportedTransaction.bind(null, row.id);

                  return (
                    <tr key={row.id} className="border-b border-brand-50 last:border-0 align-top">
                      <td className="py-2 pr-3 whitespace-nowrap text-brand-700">
                        {formatDate(row.transactionDate)}
                        {row.transactionTime && (
                          <span className="block text-xs text-brand-400">{row.transactionTime}</span>
                        )}
                      </td>
                      <td className="py-2 pr-3">
                        <Badge type={row.type as "INCOME" | "EXPENSE"} />
                      </td>
                      <td className="py-2 pr-3 whitespace-nowrap text-right font-medium text-brand-900">
                        {formatWon(row.amount)}
                      </td>
                      <td className="py-2 pr-3 whitespace-nowrap text-brand-700">{row.description ?? "-"}</td>
                      <td className="py-2 pr-3 whitespace-nowrap text-brand-700">{row.counterparty ?? "-"}</td>
                      <td className="py-2 pr-3 text-brand-500">{row.memo ?? "-"}</td>
                      <td className="py-2 pr-3">
                        {matchingAccounts.length === 0 ? (
                          <p className="text-xs text-rose-500">
                            {row.type === "INCOME" ? "수입" : "지출"} 계정과목이 없습니다.
                          </p>
                        ) : (
                          <form action={confirmRow} className="flex flex-col gap-1.5">
                            <select name="accountId" required defaultValue="" className="input py-1 text-xs">
                              <option value="" disabled>
                                계정과목 선택
                              </option>
                              {matchingAccounts.map((a) => (
                                <option key={a.id} value={a.id}>
                                  [{a.code}] {a.name}
                                </option>
                              ))}
                            </select>
                            <select name="projectId" defaultValue="" className="input py-1 text-xs">
                              <option value="">(사업 미지정)</option>
                              {projects.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name}
                                </option>
                              ))}
                            </select>
                            <select name="paymentMethod" defaultValue="TRANSFER" className="input py-1 text-xs">
                              {PAYMENT_METHODS.map((m) => (
                                <option key={m} value={m}>
                                  {PAYMENT_METHOD_LABEL[m]}
                                </option>
                              ))}
                            </select>
                            <select
                              name="financialAccountId"
                              defaultValue={row.financialAccountId ?? ""}
                              className="input py-1 text-xs"
                            >
                              <option value="">(통장/카드 미지정)</option>
                              {financialAccountOptions.map((fa) => (
                                <option key={fa.id} value={fa.id}>
                                  {financialAccountLabel(fa)}
                                </option>
                              ))}
                            </select>
                            <button
                              type="submit"
                              className="rounded-md bg-brand-600 px-2 py-1 text-xs font-semibold text-white hover:bg-brand-700"
                            >
                              확정
                            </button>
                          </form>
                        )}
                      </td>
                      <td className="py-2 pr-3">
                        <DeleteButton
                          action={removeRow}
                          confirmMessage="이 거래를 대기 목록에서 삭제하시겠습니까? (원장에는 기록되지 않습니다)"
                          label="삭제"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="mt-4 text-xs text-brand-400">
        확정된 거래는{" "}
        <Link href="/ledger" className="underline">
          원장
        </Link>
        에서 확인할 수 있습니다.
      </p>
    </div>
  );
}
