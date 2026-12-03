import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSystemAdmin } from "@/lib/auth/session";
import { resetOrganizationAccounting } from "@/lib/actions/systemAdmin";
import { Card, PageHeader, SecondaryButton } from "@/components/ui";
import ConfirmNameButton from "@/components/ConfirmNameButton";

export default async function ResetOrganizationAccountingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireSystemAdmin();
  const { id } = await params;

  const org = await prisma.organization.findUnique({
    where: { id },
    include: { _count: { select: { entries: true, importedTransactions: true } } },
  });
  if (!org) notFound();

  const resetThisOrg = resetOrganizationAccounting.bind(null, org.id);

  return (
    <div>
      <PageHeader
        title="회계 기록 초기화"
        description={`'${org.name}' 단체의 원장(결의서)과 첨부파일, 가져온 은행거래 내역을 전부 삭제합니다.`}
      />

      <Card className="max-w-xl border border-rose-200 bg-rose-50/50">
        <p className="mb-4 text-sm font-semibold text-rose-700">
          이 작업은 되돌릴 수 없습니다. 삭제 전에 다시 한 번 확인하세요.
        </p>
        <dl className="mb-5 space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-brand-600">삭제될 원장(결의서) 건수</dt>
            <dd className="font-semibold text-brand-900">{org._count.entries}건</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-brand-600">삭제될 가져온 은행거래 건수</dt>
            <dd className="font-semibold text-brand-900">{org._count.importedTransactions}건</dd>
          </div>
        </dl>
        <p className="mb-5 text-xs text-brand-500">
          계정과목, 사업/프로젝트, 통장/카드 등록, 사용자 계정은 그대로 유지됩니다. 단체가 처음부터
          다시 기록을 시작할 수 있도록 거래 기록만 지웁니다.
        </p>

        <form action={resetThisOrg} className="space-y-4">
          <ConfirmNameButton expectedName={org.name} label="회계 기록 초기화" />
        </form>
      </Card>

      <div className="mt-4 max-w-xl">
        <SecondaryButton href="/system">취소하고 돌아가기</SecondaryButton>
      </div>
    </div>
  );
}
