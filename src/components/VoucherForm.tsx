import { financialAccountLabel, PAYMENT_METHOD_LABEL, todayInputValue, toDateInputValue } from "@/lib/utils";
import { PrimaryButton, SecondaryButton } from "@/components/ui";
import { PAYMENT_METHODS } from "@/types";

type AccountOption = { id: string; code: string; name: string };
type ProjectOption = { id: string; name: string };
type FinancialAccountOption = {
  id: string;
  type: string;
  name: string;
  bankName: string | null;
  accountNumber: string | null;
  cardCompany: string | null;
  cardNumberMasked: string | null;
};

type Defaults = {
  date?: Date | string;
  accountId?: string;
  projectId?: string | null;
  financialAccountId?: string | null;
  amount?: number;
  counterparty?: string | null;
  description?: string;
  paymentMethod?: string;
  drafterName?: string | null;
  approverName?: string | null;
  attachmentNote?: string | null;
  memo?: string | null;
};

export default function VoucherForm({
  action,
  accounts,
  projects,
  financialAccounts,
  typeLabel,
  defaults,
  submitLabel,
  cancelHref,
}: {
  action: (formData: FormData) => void;
  accounts: AccountOption[];
  projects: ProjectOption[];
  financialAccounts: FinancialAccountOption[];
  typeLabel: string;
  defaults?: Defaults;
  submitLabel: string;
  cancelHref: string;
}) {
  const dateValue = defaults?.date ? toDateInputValue(defaults.date) : todayInputValue();

  return (
    <form action={action} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="날짜" required>
          <input
            type="date"
            name="date"
            defaultValue={dateValue}
            required
            className="input"
          />
        </Field>

        <Field label={`계정과목 (${typeLabel})`} required>
          <select name="accountId" defaultValue={defaults?.accountId ?? ""} required className="input">
            <option value="" disabled>
              선택하세요
            </option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                [{a.code}] {a.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="사업/프로젝트">
          <select name="projectId" defaultValue={defaults?.projectId ?? ""} className="input">
            <option value="">(사업 미지정)</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="금액 (원)" required>
          <input
            type="number"
            name="amount"
            min={1}
            step={1}
            defaultValue={defaults?.amount ?? ""}
            required
            placeholder="0"
            className="input"
          />
        </Field>

        <Field label="거래처 / 지급처">
          <input
            type="text"
            name="counterparty"
            defaultValue={defaults?.counterparty ?? ""}
            placeholder="예: 홍길동, ㈜후원기업"
            className="input"
          />
        </Field>

        <Field label="결제 수단">
          <select name="paymentMethod" defaultValue={defaults?.paymentMethod ?? "TRANSFER"} className="input">
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {PAYMENT_METHOD_LABEL[m]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="통장/카드">
          <select name="financialAccountId" defaultValue={defaults?.financialAccountId ?? ""} className="input">
            <option value="">(미지정)</option>
            {financialAccounts.map((fa) => (
              <option key={fa.id} value={fa.id}>
                {financialAccountLabel(fa)}
              </option>
            ))}
          </select>
        </Field>

        <Field label="결의자(작성자)">
          <input
            type="text"
            name="drafterName"
            defaultValue={defaults?.drafterName ?? ""}
            className="input"
          />
        </Field>

        <Field label="승인자">
          <input
            type="text"
            name="approverName"
            defaultValue={defaults?.approverName ?? ""}
            className="input"
          />
        </Field>
      </div>

      <Field label="적요 (내용)" required>
        <input
          type="text"
          name="description"
          defaultValue={defaults?.description ?? ""}
          required
          placeholder="예: 8월 정기 후원금 입금"
          className="input"
        />
      </Field>

      <Field label="증빙 첨부 메모">
        <input
          type="text"
          name="attachmentNote"
          defaultValue={defaults?.attachmentNote ?? ""}
          placeholder="예: 영수증 원본 보관함 3번 폴더"
          className="input"
        />
      </Field>

      <Field label="증빙 파일 업로드">
        <input type="file" name="files" multiple className="input file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-brand-700" />
        <span className="mt-1 block text-xs text-brand-400">영수증, 계약서 등 (파일당 최대 15MB)</span>
      </Field>

      <Field label="비고">
        <textarea name="memo" defaultValue={defaults?.memo ?? ""} rows={3} className="input" />
      </Field>

      <div className="flex gap-2 pt-2">
        <PrimaryButton type="submit">{submitLabel}</PrimaryButton>
        <SecondaryButton href={cancelHref}>취소</SecondaryButton>
      </div>
    </form>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-brand-800">
        {label}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
      </span>
      {children}
    </label>
  );
}
