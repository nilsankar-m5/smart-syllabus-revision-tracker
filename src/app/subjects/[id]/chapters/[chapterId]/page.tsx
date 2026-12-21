import { Suspense } from "react";
import { ChapterWorkspace } from "@/features/reading/chapter-workspace";

type ChapterPageProps = PageProps<"/subjects/[id]/chapters/[chapterId]">;

async function ChapterRoute({ params }: ChapterPageProps) {
  const { id, chapterId } = await params;
  return <ChapterWorkspace key={chapterId} subjectId={id} chapterId={chapterId} />;
}

export default function Page(props: ChapterPageProps) {
  return (
    <Suspense fallback={<p role="status">Loading chapter…</p>}>
      <ChapterRoute {...props} />
    </Suspense>
  );
}
