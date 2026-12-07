import { PrimaryButton, SecondaryButton } from "@/components/ui";
import ProjectYearBudgetsField from "@/components/ProjectYearBudgetsField";
import { PROJECT_STATUS_LABEL, toDateInputValue } from "@/lib/utils";
import { PROJECT_STATUSES } from "@/types";

type Defaults = {
  code?: string | null;
  name?: string;
  description?: string | null;
  managerName?: string | null;
  startDate?: Date | string | null;
  endDate?: Date | string | null;
  yearBudgets?: { year: number; budget: number }[];
  status?: string;
};

export default function ProjectForm({
  action,
  defaults,
  submitLabel,
  cancelHref,
}: {
  action: (formData: FormData) => void;
  defaults?: Defaults;
  submitLabel: string;
  cancelHref: string;
}) {
  return (
    <form action={action} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="사업명" required>
          <input type="text" name="name" defaultValue={defaults?.name ?? ""} required className="input" />
        </Field>

        <Field label="사업 코드">
          <input type="text" name="code" defaultValue={defaults?.code ?? ""} placeholder="예: 2026-EDU-01" className="input" />
        </Field>

        <Field label="담당자">
          <input type="text" name="managerName" defaultValue={defaults?.managerName ?? ""} className="input" />
        </Field>

        <Field label="상태">
          <select name="status" defaultValue={defaults?.status ?? "ACTIVE"} className="input">
            {PROJECT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {PROJECT_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="시작일">
          <input
            type="date"
            name="startDate"
            defaultValue={defaults?.startDate ? toDateInputValue(defaults.startDate) : ""}
            className="input"
          />
        </Field>

        <Field label="종료일">
          <input
            type="date"
            name="endDate"
            defaultValue={defaults?.endDate ? toDateInputValue(defaults.endDate) : ""}
            className="input"
          />
        </Field>

      </div>

      <Field label="사업 설명">
        <textarea name="description" defaultValue={defaults?.description ?? ""} rows={3} className="input" />
      </Field>

      <ProjectYearBudgetsField defaults={defaults?.yearBudgets ?? []} />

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
