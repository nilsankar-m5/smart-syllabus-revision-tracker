import Link from "next/link";
import { BookOpen, CircleHelp } from "lucide-react";
import { ActionLink, Card } from "@/components/ui/surfaces";
import { ContinueLearning } from "@/features/reading/continue-learning";

export default function Home() {
  return (
    <div className="home">
      <div className="welcome">
        <h1>Welcome to your study space</h1>
        <p>Organize your materials and learn at your own pace.</p>
      </div>
      <Card tone="blue">
        <BookOpen className="card-icon" aria-hidden="true" />
        <h2>Upload Documents</h2>
        <p>Import a syllabus or study notes from a PDF.</p>
        <p>Review and organize the extracted content before saving.</p>
        <ActionLink href="/upload">Open Upload Documents</ActionLink>
      </Card>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-6">
        <Card>
          <BookOpen className="card-icon" aria-hidden="true" />
          <h2>Browse My Subjects</h2>
          <p>Open your academic library.</p>
          <ActionLink href="/subjects">My Subjects</ActionLink>
        </Card>
        <ContinueLearning />
      </div>
      <Link className="guide-link" href="/user-guide">
        <CircleHelp className="card-icon" aria-hidden="true" />
        <div><strong>Need help getting started?</strong><p>Explore the User Guide.</p></div>
      </Link>
    </div>
  );
}
