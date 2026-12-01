import { getOrganization, updateOrganization } from "@/lib/actions/organization";
import { requireAdmin } from "@/lib/auth/session";
import { Card, PageHeader, PrimaryButton } from "@/components/ui";
import { toDateInputValue } from "@/lib/utils";

export default async function OrganizationSettingsPage() {
  await requireAdmin();
  const org = await getOrganization();

  return (
    <div>
      <PageHeader title="단체 정보 설정" description="결의서와 결산서에 표시되는 단체 기본 정보를 관리합니다." />

      <Card className="max-w-2xl">
        <form action={updateOrganization} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="단체명" required>
              <input type="text" name="name" defaultValue={org.name} required className="input" />
            </Field>
            <Field label="대표자 직함">
              <input type="text" name="ceoTitle" defaultValue={org.ceoTitle ?? ""} placeholder="예: 이사장" className="input" />
            </Field>
            <Field label="대표자 성명">
              <input type="text" name="representative" defaultValue={org.representative ?? ""} className="input" />
            </Field>
            <Field label="고유번호 / 사업자등록번호">
              <input type="text" name="registrationNumber" defaultValue={org.registrationNumber ?? ""} className="input" />
            </Field>
            <Field label="설립일">
              <input
                type="date"
                name="foundedOn"
                defaultValue={org.foundedOn ? toDateInputValue(org.foundedOn) : ""}
                className="input"
              />
            </Field>
            <Field label="전화번호">
              <input type="text" name="phone" defaultValue={org.phone ?? ""} className="input" />
            </Field>
            <Field label="이메일">
              <input type="email" name="email" defaultValue={org.email ?? ""} className="input" />
            </Field>
            <Field label="주소">
              <input type="text" name="address" defaultValue={org.address ?? ""} className="input" />
            </Field>
          </div>

          <div className="border-t border-brand-100 pt-4">
            <p className="mb-3 text-sm font-semibold text-brand-800">후원계좌 정보</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="은행명">
                <input type="text" name="bankName" defaultValue={org.bankName ?? ""} className="input" />
              </Field>
              <Field label="계좌번호">
                <input type="text" name="bankAccount" defaultValue={org.bankAccount ?? ""} className="input" />
              </Field>
              <Field label="예금주">
                <input type="text" name="bankAccountHolder" defaultValue={org.bankAccountHolder ?? ""} className="input" />
              </Field>
            </div>
          </div>

          <div className="border-t border-brand-100 pt-4">
            <p className="mb-3 text-sm font-semibold text-brand-800">회계연도</p>
            <div className="grid grid-cols-2 gap-4 sm:w-1/2">
              <Field label="시작 월">
                <input
                  type="number"
                  name="fiscalYearStartMonth"
                  min={1}
                  max={12}
                  defaultValue={org.fiscalYearStartMonth}
                  className="input"
                />
              </Field>
              <Field label="시작 일">
                <input
                  type="number"
                  name="fiscalYearStartDay"
                  min={1}
                  max={31}
                  defaultValue={org.fiscalYearStartDay}
                  className="input"
                />
              </Field>
            </div>
          </div>

          <div className="pt-2">
            <PrimaryButton type="submit">저장</PrimaryButton>
          </div>
        </form>
      </Card>
    </div>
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
