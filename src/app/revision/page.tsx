import { Suspense } from "react";
import { RevisionPlanner } from "@/features/revision/revision-planner";

export default function Page() {
  return <Suspense fallback={<p role="status">Loading revision plans…</p>}><RevisionPlanner /></Suspense>;
}
