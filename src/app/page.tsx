"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, CircleHelp } from "lucide-react";
import { ActionLink, Card } from "@/components/ui/surfaces";
import { ContinueLearning } from "@/features/reading/continue-learning";
import { HomeEntrance } from "@/components/ui/home-entrance";
import { latestReading } from "@/lib/db/reading";

export default function Home() {
  const reading = useLiveQuery(() => latestReading().catch(() => null));
  const ready = reading !== undefined;
  return (
    <div className="home">
      <HomeEntrance order={0} ready={ready}><div className="welcome">
        <h1>Welcome to your study space</h1>
        <p>Organize your materials and learn at your own pace.</p>
      </div></HomeEntrance>
      <HomeEntrance order={1} ready={ready} from={{ y: "-50%" }}><Card tone="blue">
        <BookOpen className="card-icon" aria-hidden="true" />
        <h2>Upload Documents</h2>
        <p>Import a syllabus or study notes from a PDF.</p>
        <p>Review and organize the extracted content before saving.</p>
        <ActionLink href="/upload">Open Upload Documents</ActionLink>
      </Card></HomeEntrance>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-6">
        <HomeEntrance order={2} ready={ready} from={{ x: "-50%" }}><Card>
          <BookOpen className="card-icon" aria-hidden="true" />
          <h2>Browse My Subjects</h2>
          <p>Open your academic library.</p>
          <ActionLink href="/subjects">My Subjects</ActionLink>
        </Card></HomeEntrance>
        {reading && <HomeEntrance order={3} ready={ready} from={{ x: "50%" }}><ContinueLearning reading={reading} /></HomeEntrance>}
      </div>
      <HomeEntrance order={reading ? 4 : 3} ready={ready}><Link className="guide-link" href="/user-guide">
        <CircleHelp className="card-icon" aria-hidden="true" />
        <div><strong>Need help getting started?</strong><p>Explore the User Guide.</p></div>
      </Link></HomeEntrance>
    </div>
  );
}
