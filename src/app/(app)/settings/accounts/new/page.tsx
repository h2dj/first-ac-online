import { createAccount, listAccounts } from "@/lib/actions/accounts";
import { listAccountTags } from "@/lib/actions/accountTags";
import { parentCandidates } from "@/lib/accountHierarchy";
import { requireAdmin } from "@/lib/auth/session";
import AccountForm from "@/components/AccountForm";
import { Card, PageHeader } from "@/components/ui";

export default async function NewAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ parentId?: string }>;
}) {
  await requireAdmin();
  const { parentId } = await searchParams;
  const [accounts, tags] = await Promise.all([listAccounts(), listAccountTags()]);

  return (
    <div>
      <PageHeader title="새 계정과목 등록" />
      <Card className="max-w-xl">
        <AccountForm
          action={createAccount}
          defaults={parentId ? { parentId } : undefined}
          parentOptions={parentCandidates(accounts)}
          existingTagNames={tags.map((t) => t.name)}
          submitLabel="등록"
          cancelHref="/settings/accounts"
        />
      </Card>
    </div>
  );
}
