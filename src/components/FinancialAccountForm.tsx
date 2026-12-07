import { PrimaryButton, SecondaryButton } from "@/components/ui";
import { FINANCIAL_ACCOUNT_TYPES } from "@/types";

const TYPE_LABEL: Record<string, string> = { BANK: "통장(계좌)", CARD: "카드" };

type BankAccountOption = { id: string; name: string; bankName: string | null; accountNumber: string | null };

type Defaults = {
  type?: string;
  name?: string;
  bankName?: string | null;
  accountNumber?: string | null;
  cardCompany?: string | null;
  cardNumberMasked?: string | null;
  linkedBankAccountId?: string | null;
  memo?: string | null;
  isActive?: boolean;
};

export default function FinancialAccountForm({
  action,
  defaults,
  bankAccounts,
  submitLabel,
  cancelHref,
  showActiveToggle,
}: {
  action: (formData: FormData) => void;
  defaults?: Defaults;
  bankAccounts: BankAccountOption[];
  submitLabel: string;
  cancelHref: string;
  showActiveToggle?: boolean;
}) {
  return (
    <form action={action} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="구분" required>
          <select name="type" defaultValue={defaults?.type ?? "BANK"} className="input">
            {FINANCIAL_ACCOUNT_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="별칭" required>
          <input
            type="text"
            name="name"
            defaultValue={defaults?.name ?? ""}
            required
            placeholder="예: 운영비 통장, 법인카드"
            className="input"
          />
        </Field>
      </div>

      <div className="rounded-md border border-brand-100 bg-brand-50/40 p-4">
        <p className="mb-3 text-xs font-semibold text-brand-500">
          "통장(계좌)"을 선택했을 때 사용하는 항목입니다.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="은행명">
            <input
              type="text"
              name="bankName"
              defaultValue={defaults?.bankName ?? ""}
              placeholder="예: NH농협은행"
              className="input"
            />
          </Field>
          <Field label="계좌번호">
            <input
              type="text"
              name="accountNumber"
              defaultValue={defaults?.accountNumber ?? ""}
              placeholder="예: 301-0218-8448-81"
              className="input"
            />
          </Field>
        </div>
      </div>

      <div className="rounded-md border border-brand-100 bg-brand-50/40 p-4">
        <p className="mb-3 text-xs font-semibold text-brand-500">
          "카드"를 선택했을 때 사용하는 항목입니다. 보안을 위해 카드번호 전체는 저장하지 마세요.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="카드사">
            <input
              type="text"
              name="cardCompany"
              defaultValue={defaults?.cardCompany ?? ""}
              placeholder="예: 삼성카드"
              className="input"
            />
          </Field>
          <Field label="카드번호 뒷자리">
            <input
              type="text"
              name="cardNumberMasked"
              defaultValue={defaults?.cardNumberMasked ?? ""}
              placeholder="예: **** **** **** 1234"
              className="input"
            />
          </Field>
          <Field label="연결된 통장" required>
            <select name="linkedBankAccountId" defaultValue={defaults?.linkedBankAccountId ?? ""} className="input">
              <option value="" disabled>
                선택하세요
              </option>
              {bankAccounts.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} {[b.bankName, b.accountNumber].filter(Boolean).join(" ")}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-xs text-brand-400">
              체크카드가 실제로 출금되는 통장입니다. 그 통장의 원장/결산에 이 카드의 지출도 함께 표시됩니다.
            </span>
          </Field>
        </div>
      </div>

      <Field label="비고">
        <textarea name="memo" defaultValue={defaults?.memo ?? ""} rows={2} className="input" />
      </Field>

      {showActiveToggle && (
        <label className="flex items-center gap-2 text-sm text-brand-800">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={defaults?.isActive ?? true}
            className="h-4 w-4 rounded border-brand-300"
          />
          사용함 (결의서 작성 시 목록에 표시)
        </label>
      )}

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
