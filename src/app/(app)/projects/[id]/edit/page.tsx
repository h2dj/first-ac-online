import { notFound } from "next/navigation";
import { getProject, updateProject } from "@/lib/actions/projects";
import { requireEditor } from "@/lib/auth/session";
import ProjectForm from "@/components/ProjectForm";
import { Card, PageHeader } from "@/components/ui";

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireEditor();
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();

  const updateThisProject = updateProject.bind(null, id);

  return (
    <div>
      <PageHeader title="사업 정보 수정" description={project.name} />
      <Card className="max-w-2xl">
        <ProjectForm
          action={updateThisProject}
          defaults={project}
          submitLabel="수정 내용 저장"
          cancelHref={`/projects/${id}`}
        />
      </Card>
    </div>
  );
}
