import { Suspense } from "react";
import { UploadDocuments } from "@/features/upload/upload-documents";

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Loading upload form…</p>}>
      <UploadDocuments />
    </Suspense>
  );
}
