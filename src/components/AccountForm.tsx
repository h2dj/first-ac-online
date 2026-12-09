import { PrimaryButton, SecondaryButton } from "@/components/ui";
import AccountHierarchyFields from "@/components/AccountHierarchyFields";
import type { ParentOption } from "@/lib/accountHierarchy";

type Defaults = {
  code?: string;
  name?: string;
  type?: string;
  parentId?: string | null;
  description?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  tags?: { name: string }[];
};

export default function AccountForm({
  action,
  defaults,
  parentOptions,
  existingTagNames,
  submitLabel,
  cancelHref,
  showActiveToggle,
}: {
  action: (formData: FormData) => void;
  defaults?: Defaults;
  parentOptions: ParentOption[];
  existingTagNames: string[];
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
        <AccountHierarchyFields
          parentOptions={parentOptions}
          defaultParentId={defaults?.parentId}
          defaultType={defaults?.type}
        />
        <Field label="정렬 순서">
          <input type="number" name="sortOrder" defaultValue={defaults?.sortOrder ?? 0} className="input" />
        </Field>
      </div>

      <Field label="설명">
        <textarea name="description" defaultValue={defaults?.description ?? ""} rows={2} className="input" />
      </Field>

      <Field label="태그 (쉼표로 구분)">
        <input
          type="text"
          name="tags"
          list="account-tag-suggestions"
          defaultValue={defaults?.tags?.map((t) => t.name).join(", ") ?? ""}
          placeholder="예: 수수료, 송금"
          className="input"
        />
        <datalist id="account-tag-suggestions">
          {existingTagNames.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <p className="mt-1 text-xs text-brand-400">
          결의서에서 계정과목을 태그로 좁혀볼 때 쓰입니다. 기존 태그와 같은 이름을 쓰면 그 태그가 그대로 붙습니다.
        </p>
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
