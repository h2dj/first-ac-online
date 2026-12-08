import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { updateAccount, listAccounts } from "@/lib/actions/accounts";
import { parentCandidates } from "@/lib/accountHierarchy";
import { requireAdmin } from "@/lib/auth/session";
import AccountForm from "@/components/AccountForm";
import { Card, PageHeader } from "@/components/ui";

export default async function EditAccountPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  const { id } = await params;
  const account = await prisma.account.findUnique({ where: { id } });
  if (!account || account.organizationId !== admin.organizationId) notFound();

  const accounts = await listAccounts();
  const updateThisAccount = updateAccount.bind(null, id);

  return (
    <div>
      <PageHeader title="계정과목 수정" description={`[${account.code}] ${account.name}`} />
      <Card className="max-w-xl">
        <AccountForm
          action={updateThisAccount}
          defaults={account}
          parentOptions={parentCandidates(accounts, id)}
          submitLabel="수정 내용 저장"
          cancelHref="/settings/accounts"
          showActiveToggle
        />
      </Card>
    </div>
  );
}
