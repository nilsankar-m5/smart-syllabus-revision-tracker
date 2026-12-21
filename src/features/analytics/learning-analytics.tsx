"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { ActionLink, Card } from "@/components/ui/surfaces";
import { readAnalytics } from "@/lib/db/analytics";
import { listSubjects } from "@/lib/db/syllabus";

function Exploration({ subjectId }: { subjectId: string }) {
  const data = useLiveQuery(() => readAnalytics(subjectId).catch(() => null), [subjectId]);
  if (data === undefined) return <p role="status">Loading learning activity…</p>;
  if (!data) return <p role="alert">Learning activity could not be loaded.</p>;

  const percent = data.total ? Math.round(data.explored / data.total * 100) : 0;
  const activity = [
    ["Reading sections opened", data.openedSections],
    ["Flashcards practised", data.flashcards],
    ["Blank answers checked", data.answersChecked],
    ["Personal notes", data.personalNotes],
  ] as const;
  return (
    <>
      <div className="grid min-w-0 gap-5 min-[1024px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card tone="teal">
          <div className="grid w-full gap-3">
            <h2>Syllabus Exploration</h2>
            <p>Topics explored</p>
            {data.total ? (
              <div className="flex flex-wrap items-center gap-5 py-3">
                <div className="grid size-24 shrink-0 place-items-center rounded-full"
                  style={{ background: `conic-gradient(var(--color-progress) ${percent}%, var(--color-line) 0)` }}>
                  <span className="grid size-[4.75rem] place-items-center rounded-full bg-study-teal text-2xl font-bold text-black">{percent}%</span>
                </div>
                <strong className="text-lg text-black">{data.explored} of {data.total} topics</strong>
              </div>
            ) : <p>No topics added to this subject yet.</p>}
            <p>A topic counts as explored when you open its study text. Exploration measures activity.</p>
          </div>
        </Card>
        <Card>
          <div className="grid w-full min-w-0 content-start gap-4">
            <h2>Chapter-wise exploration</h2>
            {data.chapters.length === 0 && <p>No chapters added to this subject yet.</p>}
            {data.chapters.map((chapter) => (
              <div key={chapter.id} className="grid min-w-0 gap-2">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <h3 className="min-w-0 wrap-anywhere font-medium">{chapter.title}</h3>
                  <span className="text-sm text-muted-copy">{chapter.total ? `${chapter.explored} of ${chapter.total} topics` : "No topics"}</span>
                </div>
                {chapter.total > 0 && <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-line">
                  <div className="h-full rounded-full bg-progress" style={{ width: `${chapter.explored / chapter.total * 100}%` }} />
                </div>}
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card>
        <h2>Learning Activity</h2>
        <dl className="grid w-full grid-cols-2 gap-x-4 gap-y-6 py-3 min-[1100px]:grid-cols-4">
          {activity.map(([label, count]) => (
            <div key={label} className="flex min-w-0 flex-col-reverse gap-1">
              <dt className="text-sm text-muted-copy">{label}</dt>
              <dd className="text-3xl font-bold text-black">{count}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  );
}

export function LearningAnalytics() {
  const subjects = useLiveQuery(() => listSubjects().catch(() => null));
  const [selection, setSelection] = useState("");
  const subjectId = subjects?.find(({ id }) => id === selection)?.id ?? subjects?.[0]?.id;

  return (
    <div className="grid gap-6">
      <header><h1>Learning Analytics</h1><p className="mt-3 text-muted-copy">Explore your learning activity at your own pace.</p></header>
      {subjects === undefined && <p role="status">Loading subjects…</p>}
      {subjects === null && <p role="alert">Subjects could not be loaded.</p>}
      {subjects?.length === 0 && <Card><h2>No subjects yet</h2><p>Add a subject to see learning activity here.</p>
        <ActionLink href="/subjects">My Subjects</ActionLink>
      </Card>}
      {subjectId && (
        <>
          <div className="grid w-full max-w-lg gap-1 text-sm font-medium">
            <label htmlFor="analytics-subject">Subject</label>
            <select id="analytics-subject" className="min-h-11 w-full rounded-xl border border-line bg-surface px-3"
              value={subjectId} onChange={(event) => setSelection(event.currentTarget.value)}>
              {subjects?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </div>
          <Exploration key={subjectId} subjectId={subjectId} />
        </>
      )}
    </div>
  );
}
