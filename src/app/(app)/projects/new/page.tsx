import { createProject } from "@/lib/actions/projects";
import { requireEditor } from "@/lib/auth/session";
import ProjectForm from "@/components/ProjectForm";
import { Card, PageHeader } from "@/components/ui";

export default async function NewProjectPage() {
  await requireEditor();
  return (
    <div>
      <PageHeader title="새 사업 등록" description="사업/프로젝트 단위로 예산과 집행 내역을 관리할 수 있습니다." />
      <Card className="max-w-2xl">
        <ProjectForm action={createProject} submitLabel="사업 등록" cancelHref="/projects" />
      </Card>
    </div>
  );
}
