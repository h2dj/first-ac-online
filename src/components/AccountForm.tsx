import { PrimaryButton, SecondaryButton } from "@/components/ui";
import { ACCOUNT_TYPE_LABEL } from "@/lib/utils";
import { ACCOUNT_TYPES } from "@/types";

type Defaults = {
  code?: string;
  name?: string;
  type?: string;
  description?: string | null;
  sortOrder?: number;
  isActive?: boolean;
};

export default function AccountForm({
  action,
  defaults,
  submitLabel,
  cancelHref,
  showActiveToggle,
}: {
  action: (formData: FormData) => void;
  defaults?: Defaults;
  submitLabel: string;
  cancelHref: string;
  showActiveToggle?: boolean;
}) {
  return (
    <form action={action} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="계정코드" required>
          <input type="text" name="code" defaultValue={defaults?.code ?? ""} required placeholder="예: 411" className="input" />
        </Field>
        <Field label="계정명" required>
          <input type="text" name="name" defaultValue={defaults?.name ?? ""} required className="input" />
        </Field>
        <Field label="구분" required>
          <select name="type" defaultValue={defaults?.type ?? "INCOME"} className="input">
            {ACCOUNT_TYPES.map((t) => (
              <option key={t} value={t}>
                {ACCOUNT_TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="정렬 순서">
          <input type="number" name="sortOrder" defaultValue={defaults?.sortOrder ?? 0} className="input" />
        </Field>
      </div>

      <Field label="설명">
        <textarea name="description" defaultValue={defaults?.description ?? ""} rows={2} className="input" />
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
