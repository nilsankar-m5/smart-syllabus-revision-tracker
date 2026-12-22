"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, CircleHelp, Download } from "lucide-react";
import { ActionLink, Card } from "@/components/ui/surfaces";
import { ContinueLearning } from "@/features/reading/continue-learning";
import { HomeEntrance } from "@/components/ui/home-entrance";
import { addSampleSubject } from "@/lib/db/imports";
import { latestReading } from "@/lib/db/reading";

export default function Home() {
  const router = useRouter();
  const addingSample = useRef(false);
  const mounted = useRef(false);
  const [samplePending, setSamplePending] = useState(false);
  const [sampleError, setSampleError] = useState(false);
  const reading = useLiveQuery(() => latestReading().catch(() => null));
  const ready = reading !== undefined;

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function trySample() {
    if (addingSample.current) return;
    addingSample.current = true;
    setSamplePending(true);
    setSampleError(false);
    try {
      await addSampleSubject();
      if (mounted.current) router.push("/subjects");
    } catch {
      setSampleError(true);
    } finally {
      addingSample.current = false;
      setSamplePending(false);
    }
  }

  return (
    <div className="home">
      <HomeEntrance order={0} ready={ready}><div className="welcome">
        <h1>Welcome to your study space</h1>
        <p>Organize your materials and learn at your own pace.</p>
      </div></HomeEntrance>
      <HomeEntrance order={1} ready={ready} from={{ x: "-50%" }}><Card tone="blue">
        <BookOpen className="card-icon" aria-hidden="true" />
        <h2>Upload Documents</h2>
        <p>Import a syllabus or study notes from a PDF.</p>
        <p>Review and organize the extracted content before saving.</p>
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          <ActionLink href="/upload">Open Upload Documents</ActionLink>
          <button type="button" className="action action--secondary disabled:cursor-wait disabled:opacity-70"
            onClick={trySample} disabled={samplePending}>Try Sample</button>
        </div>
        <a href="/samples/sample-management-notes.pdf" download className="inline-flex min-h-11 items-center gap-2 text-sm font-medium underline underline-offset-4">
          <Download size={16} aria-hidden="true" /> Download sample PDF
        </a>
        {samplePending && <p role="status">Adding the sample subject…</p>}
        {sampleError && <p role="alert">The sample could not be added. Please try again.</p>}
      </Card></HomeEntrance>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-6">
        <div className="grid min-w-0 overflow-clip [overflow-clip-margin:6px]">
          <HomeEntrance order={2} ready={ready} from={{ x: "50%" }}><Card>
            <BookOpen className="card-icon" aria-hidden="true" />
            <h2>Browse My Subjects</h2>
            <p>Open your academic library.</p>
            <ActionLink href="/subjects">My Subjects</ActionLink>
          </Card></HomeEntrance>
        </div>
        {reading && <HomeEntrance order={3} ready={ready} from={{ x: "50%" }}><ContinueLearning reading={reading} /></HomeEntrance>}
      </div>
      <HomeEntrance order={reading ? 4 : 3} ready={ready}><Link className="guide-link" href="/user-guide">
        <CircleHelp className="card-icon" aria-hidden="true" />
        <div><strong>Need help getting started?</strong><p>Explore the User Guide.</p></div>
      </Link></HomeEntrance>
    </div>
  );
}
