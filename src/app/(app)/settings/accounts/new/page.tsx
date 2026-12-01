import { createAccount } from "@/lib/actions/accounts";
import { requireAdmin } from "@/lib/auth/session";
import AccountForm from "@/components/AccountForm";
import { Card, PageHeader } from "@/components/ui";

export default async function NewAccountPage() {
  await requireAdmin();

  return (
    <div>
      <PageHeader title="새 계정과목 등록" />
      <Card className="max-w-xl">
        <AccountForm action={createAccount} submitLabel="등록" cancelHref="/settings/accounts" />
      </Card>
    </div>
  );
}
