"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ActionLink, Card } from "@/components/ui/surfaces";
import { PracticeDeck } from "@/features/practice/practice-deck";
import { chapterHref, readChapter } from "@/lib/db/reading";
import { PersonalNotes } from "./personal-notes";
import { ReadingText } from "./reading-text";

const modeButton = "min-h-11 rounded-lg px-4 py-2 text-sm font-medium hover:bg-surface aria-pressed:bg-surface";
const pageButton = "action justify-center px-4 sm:px-6";

type Panel = "Read" | "Practise" | "My Notes";

export function ChapterWorkspace({ subjectId, chapterId }: { subjectId: string; chapterId: string }) {
  const params = useSearchParams();
  const requestedTopic = params.get("topic");
  const result = useLiveQuery(async () => {
    try {
      return { data: await readChapter(subjectId, chapterId) };
    } catch {
      return { error: true };
    }
  }, [subjectId, chapterId]);
  const [panel, setPanel] = useState<Panel>("Read");
  const [hideContents, setHideContents] = useState(false);
  const [focus, setFocus] = useState(false);
  const subjectHref = `/subjects/${encodeURIComponent(subjectId)}`;

  if (!result) return <p role="status">Loading chapter…</p>;
  if (result.error) return <p role="alert">The chapter could not be loaded. Check that browser storage is available.</p>;
  if (!result.data) return <Card><h1>Chapter unavailable</h1><ActionLink href={subjectHref}>Back to subject</ActionLink></Card>;

  const { subject, chapter, topics, document } = result.data;
  const showOverview = Boolean(chapter.text?.trim()) || topics.length === 0;
  const entries = [
    ...(showOverview ? [{ id: chapter.id, title: "Chapter overview", text: chapter.text, pages: chapter.sourcePages, topicId: undefined }] : []),
    ...topics.map((topic) => ({ id: topic.id, title: topic.title, text: topic.text, pages: topic.sourcePages, topicId: topic.id })),
  ];
  const index = requestedTopic === null ? 0 : entries.findIndex(({ topicId }) => topicId === requestedTopic);
  if (index < 0) {
    return <Card><h1>Topic unavailable</h1><ActionLink href={chapterHref({ subjectId, chapterId })}>Back to chapter</ActionLink></Card>;
  }

  const entry = entries[index];
  const target = { subjectId, chapterId, topicId: entry.topicId };
  const pages = entry.pages?.map((number) => document?.pages.find(({ pageNumber }) => pageNumber === number)?.pageLabel || number);
  const source = [
    document?.type === "syllabus" ? "Syllabus" : document ? "Study notes" : "",
    document?.fileName,
    pages?.length ? `${pages.length === 1 ? "Page" : "Pages"} ${pages.join(", ")}` : "",
  ].filter(Boolean).join(" · ");
  const showContents = !focus && !hideContents;

  function navigateToReading() {
    setPanel("Read");
  }

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="wrap-anywhere">{focus ? "Focus Reading Mode" : chapter.title}</h1>
          <p className="mt-3 wrap-anywhere text-muted-copy">
            <Link href={subjectHref} className="underline decoration-accent underline-offset-4">{subject.name}</Link>
            {focus && <> / {chapter.title}</>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!focus && (
            <button type="button" className="min-h-11 rounded-lg px-3 text-sm font-medium text-accent-text hover:bg-selected"
              aria-expanded={showContents} aria-controls="chapter-contents" onClick={() => setHideContents(!hideContents)}>
              {hideContents ? "Show chapter contents" : "Hide chapter contents"}
            </button>
          )}
          <button type="button" className="action" onClick={() => setFocus(!focus)}>
            {focus ? "Exit focus mode" : "Focus reading mode"}
          </button>
        </div>
      </header>

      <div className={showContents ? "grid min-w-0 items-stretch gap-5 min-[1024px]:grid-cols-[minmax(12rem,28%)_minmax(0,1fr)]" : "grid min-w-0"}>
        <aside id="chapter-contents" aria-labelledby="chapter-contents-title" hidden={!showContents} className="min-w-0 rounded-2xl border border-line bg-surface p-5">
          <h2 id="chapter-contents-title">Chapter contents</h2>
          <nav aria-label="Chapter contents" className="mt-4 grid gap-2">
            {entries.map((item) => (
              <Link key={item.id} href={chapterHref({ subjectId, chapterId, topicId: item.topicId })} scroll={false}
                aria-current={entry.id === item.id ? "page" : undefined} onClick={navigateToReading}
                className="flex min-h-11 items-center rounded-xl border border-line px-3 py-2 text-sm wrap-anywhere hover:bg-selected aria-[current=page]:bg-selected">
                {item.title}
              </Link>
            ))}
          </nav>
        </aside>
        <div className="grid min-w-0 content-start gap-5">
          {!focus && (
            <div role="group" aria-label="Reading controls" className="flex flex-wrap gap-1 rounded-xl bg-selected p-1">
              {(["Read", "Practise", "My Notes"] as const).map((name) => (
                <button key={name} type="button" aria-pressed={panel === name} className={modeButton} onClick={() => setPanel(name)}>
                  {name}
                </button>
              ))}
            </div>
          )}
          {focus || panel === "Read" ? (
            <ReadingText key={entry.id} target={target} title={entry.title}
              text={entry.text ?? ""} source={source} />
          ) : panel === "My Notes" ? <PersonalNotes key={entry.id} target={target} /> : (
            <PracticeDeck subjectId={subjectId} chapterId={chapterId} chapters={[chapter]} embedded />
          )}
          <nav aria-label="Topic navigation" className="flex flex-wrap items-center justify-between gap-3">
            {entries[index - 1] ? (
              <Link className={pageButton} href={chapterHref({ subjectId, chapterId, topicId: entries[index - 1].topicId })}
                scroll={false} onClick={navigateToReading}>Previous</Link>
            ) : <button className={`${pageButton} disabled:opacity-55`} type="button" disabled>Previous</button>}
            {entries[index + 1] ? (
              <Link className={pageButton} href={chapterHref({ subjectId, chapterId, topicId: entries[index + 1].topicId })}
                scroll={false} onClick={navigateToReading}>Next topic</Link>
            ) : <button className={`${pageButton} disabled:opacity-55`} type="button" disabled>Next topic</button>}
          </nav>
        </div>
      </div>
    </div>
  );
}
