import { requireAdmin } from "@/lib/auth/session";
import { importLegacyWorkbook } from "@/lib/actions/legacyImport";
import { Card, PageHeader, PrimaryButton } from "@/components/ui";

type SearchParams = {
  accountsCreated?: string;
  accountsSkipped?: string;
  projectsCreated?: string;
  projectsSkipped?: string;
  financialCreated?: string;
  financialSkipped?: string;
  ledgerCreated?: string;
  ledgerSkippedDuplicate?: string;
  ledgerSkippedTransfer?: string;
  ledgerSkippedOther?: string;
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-brand-50 py-2 text-sm last:border-0">
      <span className="text-brand-600">{label}</span>
      <span className="font-semibold text-brand-900">{value}</span>
    </div>
  );
}

export default async function LegacyImportPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const hasResult = sp.ledgerCreated !== undefined;

  return (
    <div>
      <PageHeader
        title="처음엑셀회계 가져오기"
        description="처음엑셀회계(.xlsm) 파일을 업로드하면 계정과목, 사업/프로젝트, 통장/카드, 원장 내역을 한 번에 가져옵니다."
      />

      {hasResult && (
        <Card className="mb-6 max-w-xl">
          <h2 className="mb-3 text-sm font-semibold text-brand-900">가져오기 결과</h2>
          <Row
            label="계정과목"
            value={`${sp.accountsCreated}건 추가 (이미 있어서 건너뜀 ${sp.accountsSkipped}건)`}
          />
          <Row
            label="사업/프로젝트"
            value={`${sp.projectsCreated}건 추가 (이미 있어서 건너뜀 ${sp.projectsSkipped}건)`}
          />
          <Row
            label="통장/카드"
            value={`${sp.financialCreated}건 추가 (이미 있어서 건너뜀 ${sp.financialSkipped}건)`}
          />
          <Row label="원장" value={`${sp.ledgerCreated}건 추가`} />
          {Number(sp.ledgerSkippedDuplicate) > 0 && (
            <Row label="원장 (중복 건너뜀)" value={`${sp.ledgerSkippedDuplicate}건`} />
          )}
          {Number(sp.ledgerSkippedTransfer) > 0 && (
            <Row label="원장 (이체/카드상환 제외)" value={`${sp.ledgerSkippedTransfer}건`} />
          )}
          {Number(sp.ledgerSkippedOther) > 0 && (
            <Row label="원장 (계정과목을 찾지 못해 건너뜀)" value={`${sp.ledgerSkippedOther}건`} />
          )}
        </Card>
      )}

      <Card className="max-w-xl">
        <h2 className="mb-3 text-sm font-semibold text-brand-900">파일 업로드</h2>
        <p className="mb-4 text-sm text-brand-600">
          처음엑셀회계에서 쓰던 엑셀(.xlsm) 파일을 그대로 업로드하면 됩니다. 기존에 같은
          코드/계좌번호로 등록된 계정과목·사업·통장/카드는 덮어쓰지 않고 건너뛰며, 원장 내역도
          같은 파일을 다시 올리면 이미 가져온 거래를 중복으로 추가하지 않습니다. 따라서 안심하고
          여러 번 시도해도 괜찮습니다.
        </p>
        <form action={importLegacyWorkbook} className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-brand-800">
              처음엑셀회계 파일 (.xlsm, .xlsx)
            </span>
            <input
              type="file"
              name="file"
              accept=".xlsm,.xlsx"
              required
              className="input file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-brand-700"
            />
          </label>
          <PrimaryButton type="submit">가져오기</PrimaryButton>
        </form>
      </Card>

      <div className="mt-4 max-w-xl text-xs text-brand-400">
        <p className="mb-1 font-semibold text-brand-500">가져오는 항목</p>
        <ul className="list-disc space-y-0.5 pl-4">
          <li>계정과목: &quot;관항목Table&quot;의 수입/지출 세목 (이체, 카드상환 항목은 제외)</li>
          <li>사업/프로젝트: &quot;프로젝트Table&quot;의 전체 목록</li>
          <li>통장/카드: &quot;통장Table&quot;/&quot;카드Table&quot; 중 실제 원장에서 쓰인 것만 (카드 전체번호는 저장하지 않습니다)</li>
          <li>원장: &quot;회계원장Table&quot;의 수입/지출 내역 전체</li>
        </ul>
      </div>
    </div>
  );
}
