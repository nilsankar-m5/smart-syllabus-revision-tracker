import { Suspense } from "react";
import { PracticeStudio } from "@/features/practice/practice-studio";

export default function Page() {
  return <Suspense fallback={<p role="status">Loading Practice Studio…</p>}><PracticeStudio /></Suspense>;
}
