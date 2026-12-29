import { listApplications, approveApplication, rejectApplication } from "@/lib/actions/applications";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/utils";

const STATUS_LABEL: Record<string, string> = {
  PENDING: "대기중",
  APPROVED: "승인됨",
  REJECTED: "거부됨",
};

const STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  APPROVED: "bg-brand-100 text-brand-700",
  REJECTED: "bg-rose-100 text-rose-700",
};

export default async function ApplicationsPage() {
  const applications = await listApplications();
  const pending = applications.filter((a) => a.status === "PENDING");
  const reviewed = applications.filter((a) => a.status !== "PENDING");

  return (
    <div>
      <PageHeader
        title="이용 신청 관리"
        description="새로 접수된 이용 신청을 검토해 승인하거나 거부합니다. 승인하면 신청서의 정보로 단체와 초기 관리자 계정이 함께 만들어집니다."
      />

      <Card className="mb-6">
        <h2 className="mb-3 text-base font-semibold text-brand-900">대기 중인 신청 ({pending.length}건)</h2>
        {pending.length === 0 ? (
          <EmptyState message="대기 중인 신청이 없습니다." />
        ) : (
          <div className="space-y-4">
            {pending.map((app) => {
              const approveThis = approveApplication.bind(null, app.id);
              const rejectThis = rejectApplication.bind(null, app.id);

              return (
                <div key={app.id} className="rounded-lg border border-brand-100 p-4">
                  <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-brand-900">{app.organizationName}</p>
                      <p className="text-xs text-brand-400">{formatDate(app.createdAt)} 접수</p>
                    </div>
                    {app.hasLegacyExperience && (
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-600">
                        처음엑셀회계 이용 경험 있음
                      </span>
                    )}
                  </div>
                  <dl className="mb-4 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-brand-400">담당자</dt>
                      <dd className="text-brand-800">{app.contactName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-brand-400">연락처</dt>
                      <dd className="text-brand-800">{app.contactPhone}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-brand-400">로그인 이메일 (승인 시 관리자 계정)</dt>
                      <dd className="text-brand-800">{app.loginEmail}</dd>
                    </div>
                  </dl>
                  <div className="flex flex-wrap items-center gap-2">
                    <form action={approveThis}>
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
                      >
                        승인
                      </button>
                    </form>
                    <form action={rejectThis} className="flex items-center gap-2">
                      <input
                        type="text"
                        name="reason"
                        placeholder="거부 사유 (선택)"
                        className="input py-1.5 text-sm"
                      />
                      <SubmitRejectButton />
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {reviewed.length > 0 && (
        <Card>
          <h2 className="mb-3 text-base font-semibold text-brand-900">처리된 신청</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-brand-100 text-left text-xs text-brand-500">
                  <th className="py-2 pr-3">단체명</th>
                  <th className="py-2 pr-3">담당자</th>
                  <th className="py-2 pr-3">이메일</th>
                  <th className="py-2 pr-3">상태</th>
                  <th className="py-2 pr-3">처리일</th>
                  <th className="py-2 pr-3">거부 사유</th>
                </tr>
              </thead>
              <tbody>
                {reviewed.map((app) => (
                  <tr key={app.id} className="border-b border-brand-50 last:border-0">
                    <td className="whitespace-nowrap py-2 pr-3 text-brand-800">{app.organizationName}</td>
                    <td className="whitespace-nowrap py-2 pr-3 text-brand-700">{app.contactName}</td>
                    <td className="whitespace-nowrap py-2 pr-3 text-brand-700">{app.loginEmail}</td>
                    <td className="whitespace-nowrap py-2 pr-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[app.status]}`}
                      >
                        {STATUS_LABEL[app.status]}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-2 pr-3 text-brand-500">{app.reviewedAt ? formatDate(app.reviewedAt) : "-"}</td>
                    <td className="py-2 pr-3 text-brand-500">{app.rejectionReason ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

function SubmitRejectButton() {
  return (
    <button
      type="submit"
      className="inline-flex items-center justify-center rounded-md border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-600 shadow-sm transition-colors hover:bg-rose-50"
    >
      거부
    </button>
  );
}
