import Link from "next/link";
import {
  listPendingImports,
  uploadBankStatement,
  confirmImportedTransaction,
  deleteImportedTransaction,
  discardAllPendingImports,
  bulkConfirmFilteredImports,
  type PendingImportSort,
} from "@/lib/actions/bankImport";
import { listAccounts } from "@/lib/actions/accounts";
import { accountOptionsFor } from "@/lib/accountHierarchy";
import { listProjects } from "@/lib/actions/projects";
import { listFinancialAccounts } from "@/lib/actions/financialAccounts";
import { Badge, Card, EmptyState, PageHeader, PrimaryButton } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import { financialAccountLabel, formatDate, formatWon, PAYMENT_METHOD_LABEL } from "@/lib/utils";
import { PAYMENT_METHODS } from "@/types";
import { requireUser } from "@/lib/auth/session";
import ImportCommentThread from "@/components/ImportCommentThread";
import KeyboardShortcuts, { type Shortcut } from "@/components/KeyboardShortcuts";

type SearchParams = {
  imported?: string;
  skipped?: string;
  matched?: string;
  bulkConfirmed?: string;
  bulkSkipped?: string;
  counterparty?: string;
  memo?: string;
  amountMin?: string;
  amountMax?: string;
  sort?: string;
  dir?: string;
};

const SORT_FIELDS: { field: PendingImportSort; label: string; align?: "right" }[] = [
  { field: "date", label: "날짜" },
  { field: "type", label: "구분" },
  { field: "amount", label: "금액", align: "right" },
  { field: "counterparty", label: "거래처" },
  { field: "memo", label: "메모" },
];

function SortLink({
  field,
  label,
  align,
  currentSort,
  currentDir,
  filterParams,
}: {
  field: PendingImportSort;
  label: string;
  align?: "right";
  currentSort: PendingImportSort;
  currentDir: "asc" | "desc";
  filterParams: URLSearchParams;
}) {
  const isActive = currentSort === field;
  const nextDir = isActive && currentDir === "asc" ? "desc" : "asc";
  const params = new URLSearchParams(filterParams);
  params.set("sort", field);
  params.set("dir", nextDir);

  return (
    <th className={`py-2 pr-3 ${align === "right" ? "text-right" : ""}`}>
      <Link
        href={`/ledger/import?${params.toString()}`}
        className={`inline-flex items-center gap-0.5 hover:text-brand-700 ${isActive ? "text-brand-700" : ""}`}
      >
        {label}
        {isActive && <span className="text-[10px]">{currentDir === "asc" ? "▲" : "▼"}</span>}
      </Link>
    </th>
  );
}

export default async function BankImportPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireUser();
  const canEdit = user.role !== "VIEWER";
  const sp = await searchParams;

  const sort = (SORT_FIELDS.some((s) => s.field === sp.sort) ? sp.sort : "date") as PendingImportSort;
  const dir = sp.dir === "asc" ? "asc" : "desc";
  const amountMin = sp.amountMin ? Number(sp.amountMin) : undefined;
  const amountMax = sp.amountMax ? Number(sp.amountMax) : undefined;

  const [pending, accounts, projects, financialAccounts] = await Promise.all([
    listPendingImports({
      counterparty: sp.counterparty || undefined,
      memo: sp.memo || undefined,
      amountMin,
      amountMax,
      sort,
      dir,
    }),
    listAccounts(),
    listProjects(),
    listFinancialAccounts(),
  ]);

  const activeFinancialAccounts = financialAccounts.filter((fa) => fa.isActive);
  const incomeAccounts = accountOptionsFor(accounts, "INCOME");
  const expenseAccounts = accountOptionsFor(accounts, "EXPENSE");
  const defaultBankAccountId = activeFinancialAccounts.find((fa) => fa.type === "BANK" && fa.isDefault)?.id ?? "";

  const isFiltered = Boolean(sp.counterparty || sp.memo || sp.amountMin || sp.amountMax);
  const hasRowWithoutMemo = pending.some((row) => !(row.memo ?? "").trim());

  // 정렬 상태를 유지한 채로 필터만 바뀔 수 있도록, 정렬 조건은 필터 폼에 숨은 값으로 함께 보냅니다.
  // 반대로 정렬 링크는 현재 필터 조건을 그대로 유지한 채 정렬만 바꿉니다.
  const filterParams = new URLSearchParams();
  if (sp.counterparty) filterParams.set("counterparty", sp.counterparty);
  if (sp.memo) filterParams.set("memo", sp.memo);
  if (sp.amountMin) filterParams.set("amountMin", sp.amountMin);
  if (sp.amountMax) filterParams.set("amountMax", sp.amountMax);

  const shortcuts: Shortcut[] = [{ key: "/", type: "focus", targetId: "import-filter-counterparty" }];

  return (
    <div>
      <KeyboardShortcuts shortcuts={shortcuts} />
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

      {sp.bulkConfirmed !== undefined && (
        <div className="mb-6 rounded-md bg-brand-50 px-4 py-3 text-sm text-brand-700">
          {sp.bulkConfirmed}건을 일괄 확정했습니다
          {Number(sp.bulkSkipped) > 0
            ? ` (선택한 계정과목과 수입/지출 구분이 달라 ${sp.bulkSkipped}건은 건너뜀)`
            : ""}
          .
        </div>
      )}

      {canEdit && (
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
      )}

      <Card className="mb-6">
        <h2 className="mb-3 text-sm font-semibold text-brand-900">대기 중인 거래 필터</h2>
        <form method="GET" className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="sort" value={sort} />
          <input type="hidden" name="dir" value={dir} />
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-700">거래처</span>
            <input
              id="import-filter-counterparty"
              type="text"
              name="counterparty"
              defaultValue={sp.counterparty ?? ""}
              placeholder="예: 홍길동"
              className="input w-40 py-1.5 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-700">최소 금액</span>
            <input
              type="number"
              name="amountMin"
              defaultValue={sp.amountMin ?? ""}
              className="input w-28 py-1.5 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-700">최대 금액</span>
            <input
              type="number"
              name="amountMax"
              defaultValue={sp.amountMax ?? ""}
              className="input w-28 py-1.5 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-brand-700">메모</span>
            <input
              type="text"
              name="memo"
              defaultValue={sp.memo ?? ""}
              placeholder="메모에 포함된 단어"
              className="input w-40 py-1.5 text-sm"
            />
          </label>
          <button
            type="submit"
            className="rounded-md bg-brand-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            필터 적용
          </button>
          {isFiltered && (
            <Link href="/ledger/import" className="text-sm text-brand-500 underline">
              필터 초기화
            </Link>
          )}
        </form>
      </Card>

      {canEdit && pending.length > 0 && (
        <Card className="mb-6">
          <h2 className="mb-1 text-sm font-semibold text-brand-900">
            필터 조건에 맞는 거래 일괄 적용 ({pending.length}건)
          </h2>
          <p className="mb-3 text-xs text-brand-500">
            위 필터 조건에 맞는 대기 중인 거래 전체에 같은 계정과목을 적용해 한 번에 원장으로
            확정합니다. 통장/카드는 비워두면 각 거래에 이미 연결된 값을 그대로 쓰고, 선택하면
            전체에 그 통장/카드로 덮어씁니다. 적요는 거래에 메모가 있으면 그 메모를 그대로
            쓰고, 메모가 없는 거래만 아래 입력값을 적요로 씁니다. 선택한 계정과목의 수입/지출
            구분과 다른 거래는 자동으로 건너뜁니다.
          </p>
          {hasRowWithoutMemo && (
            <p className="mb-3 text-xs font-medium text-rose-600">
              메모가 없는 거래가 포함되어 있어, 그 거래들의 적요로 쓸 내용을 반드시 입력해야 합니다.
            </p>
          )}
          <form action={bulkConfirmFilteredImports} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="counterparty" value={sp.counterparty ?? ""} />
            <input type="hidden" name="memo" value={sp.memo ?? ""} />
            <input type="hidden" name="amountMin" value={sp.amountMin ?? ""} />
            <input type="hidden" name="amountMax" value={sp.amountMax ?? ""} />
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-brand-700">계정과목</span>
              <select name="accountId" required defaultValue="" className="input w-48 py-1.5 text-sm">
                <option value="" disabled>
                  계정과목 선택
                </option>
                {incomeAccounts.length > 0 && (
                  <optgroup label="수입">
                    {incomeAccounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </optgroup>
                )}
                {expenseAccounts.length > 0 && (
                  <optgroup label="지출">
                    {expenseAccounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-brand-700">사업</span>
              <select name="projectId" defaultValue="" className="input w-36 py-1.5 text-sm">
                <option value="">(사업 미지정)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-brand-700">지급방법</span>
              <select name="paymentMethod" defaultValue="TRANSFER" className="input w-28 py-1.5 text-sm">
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {PAYMENT_METHOD_LABEL[m]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-brand-700">통장/카드</span>
              <select name="financialAccountId" defaultValue="" className="input w-40 py-1.5 text-sm">
                <option value="">(각 거래의 기존 값 유지)</option>
                {activeFinancialAccounts.map((fa) => (
                  <option key={fa.id} value={fa.id}>
                    {financialAccountLabel(fa)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-brand-700">
                적요 (메모 없는 거래용){hasRowWithoutMemo && <span className="ml-0.5 text-rose-500">*</span>}
              </span>
              <input
                type="text"
                name="description"
                required={hasRowWithoutMemo}
                placeholder="예: 카드 가맹점 결제"
                className="input w-48 py-1.5 text-sm"
              />
            </label>
            <button
              type="submit"
              className="rounded-md bg-brand-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              이 조건의 거래 {pending.length}건에 일괄 적용
            </button>
          </form>
        </Card>
      )}

      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-brand-900">
            계정과목 대기 중 ({pending.length}건)
          </h2>
          {canEdit && pending.length > 0 && (
            <DeleteButton
              action={discardAllPendingImports}
              confirmMessage={`대기 중인 거래 ${pending.length}건을 전부 버리시겠습니까? 원장에는 기록되지 않으며, 되돌릴 수 없습니다.`}
              label="대기 중인 거래 전체 버리기"
            />
          )}
        </div>
        {pending.length === 0 ? (
          <EmptyState
            message={
              isFiltered
                ? "필터 조건에 맞는 대기 중인 거래가 없습니다."
                : "대기 중인 거래가 없습니다. 거래내역 파일을 업로드해 보세요."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                  {SORT_FIELDS.map((s) => (
                    <SortLink
                      key={s.field}
                      field={s.field}
                      label={s.label}
                      align={s.align}
                      currentSort={sort}
                      currentDir={dir}
                      filterParams={filterParams}
                    />
                  ))}
                  <th className="py-2 pr-3">거래내용</th>
                  <th className="py-2 pr-3">계정과목 지정</th>
                  <th className="py-2 pr-3"></th>
                </tr>
              </thead>
              <tbody>
                {pending.map((row) => {
                  const matchingAccounts = row.type === "INCOME" ? incomeAccounts : expenseAccounts;
                  const financialAccountOptions = activeFinancialAccounts.some(
                    (fa) => fa.id === row.financialAccountId
                  )
                    ? activeFinancialAccounts
                    : row.financialAccount
                      ? [...activeFinancialAccounts, row.financialAccount]
                      : activeFinancialAccounts;
                  const confirmRow = confirmImportedTransaction.bind(null, row.id);
                  const removeRow = deleteImportedTransaction.bind(null, row.id);
                  const suggestedAccount = row.suggestedAccountId
                    ? matchingAccounts.find((a) => a.id === row.suggestedAccountId)
                    : undefined;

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
                      <td className="py-2 pr-3 whitespace-nowrap text-brand-700">{row.counterparty ?? "-"}</td>
                      <td className="py-2 pr-3 text-brand-500">{row.memo ?? "-"}</td>
                      <td className="py-2 pr-3 whitespace-nowrap text-brand-700">{row.description ?? "-"}</td>
                      <td className="py-2 pr-3">
                        {!canEdit ? (
                          <p className="text-xs text-brand-400">열람 전용</p>
                        ) : matchingAccounts.length === 0 ? (
                          <p className="text-xs text-rose-500">
                            {row.type === "INCOME" ? "수입" : "지출"} 계정과목이 없습니다.
                          </p>
                        ) : (
                          <form action={confirmRow} className="flex flex-col gap-1.5">
                            {suggestedAccount && (
                              <p className="text-[11px] text-brand-500">
                                추천: [{suggestedAccount.code}] {suggestedAccount.name} (이전 기록 참고)
                              </p>
                            )}
                            <select
                              name="accountId"
                              required
                              defaultValue={row.suggestedAccountId ?? ""}
                              className="input py-1 text-xs"
                            >
                              <option value="" disabled>
                                계정과목 선택
                              </option>
                              {matchingAccounts.map((a) => (
                                <option key={a.id} value={a.id}>
                                  {a.label}
                                </option>
                              ))}
                            </select>
                            <select
                              name="projectId"
                              defaultValue={row.suggestedProjectId ?? ""}
                              className="input py-1 text-xs"
                            >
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
                              defaultValue={row.financialAccountId ?? defaultBankAccountId}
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
                        <ImportCommentThread
                          transactionId={row.id}
                          comments={row.comments}
                          currentUserId={user.id}
                          isAdmin={user.role === "ADMIN"}
                        />
                      </td>
                      <td className="py-2 pr-3">
                        {canEdit && (
                          <DeleteButton
                            action={removeRow}
                            confirmMessage="이 거래를 대기 목록에서 삭제하시겠습니까? (원장에는 기록되지 않습니다)"
                            label="삭제"
                          />
                        )}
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
