import { Suspense } from "react";
import { SubjectWorkspace } from "@/features/subjects/subject-workspace";

async function WorkspaceRoute({ params }: Pick<PageProps<"/subjects/[id]">, "params">) {
  const { id } = await params;
  return <SubjectWorkspace key={id} id={id} />;
}

export default function Page({ params }: PageProps<"/subjects/[id]">) {
  return (
    <Suspense fallback={<p role="status">Loading subject…</p>}>
      <WorkspaceRoute params={params} />
    </Suspense>
  );
}
