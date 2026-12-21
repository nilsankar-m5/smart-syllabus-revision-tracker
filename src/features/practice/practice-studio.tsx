"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ActionLink, Card } from "@/components/ui/surfaces";
import { practiceChapters } from "@/lib/db/practice";
import { listSubjects } from "@/lib/db/syllabus";
import { PracticeDeck } from "./practice-deck";

const filterField = "min-h-11 min-w-0 w-full rounded-xl border border-line bg-surface px-3 text-sm";

export function PracticeStudio() {
  const params = useSearchParams();
  const initialSubject = params.get("subject") ?? "";
  const initialChapter = params.get("chapter") ?? "";
  const initialCard = params.get("card") ?? "";
  return <StudioSelection key={initialSubject + ":" + initialChapter + ":" + initialCard}
    initialSubject={initialSubject} initialChapter={initialChapter} initialCard={initialCard} />;
}

function StudioSelection({ initialSubject, initialChapter, initialCard }: { initialSubject: string; initialChapter: string; initialCard: string }) {
  const subjects = useLiveQuery(() => listSubjects().catch(() => null));
  const [subject, setSubject] = useState(initialSubject);
  const [chapter, setChapter] = useState(initialChapter);
  const subjectId = subjects?.find(({ id }) => id === subject)?.id ?? subjects?.[0]?.id;
  const chapterResults = useLiveQuery(() => subjectId ? practiceChapters(subjectId).catch(() => null) : [], [subjectId]);
  const chapters = chapterResults?.filter((row) => row.subjectId === subjectId);

  if (!subjects || !subjectId || !chapters) {
    return (
      <div className="grid gap-5">
        <h1>Practice Studio</h1>
        {subjects === null || chapterResults === null ? <p role="alert">Practice collections could not be loaded.</p>
          : subjects?.length === 0 ? <Card><h2>No subjects yet</h2><p>Create a subject and chapter to start practising.</p>
              <ActionLink href="/subjects">My Subjects</ActionLink></Card>
          : <p role="status">Loading practice collections…</p>}
      </div>
    );
  }

  const chapterId = chapters.find(({ id }) => id === chapter)?.id;
  const filters = (
    <div className="grid min-w-0 gap-4 sm:grid-cols-2">
      <div className="grid min-w-0 gap-1 text-sm font-medium">
        <label htmlFor="practice-subject">Subject</label>
        <select id="practice-subject" className={filterField} value={subjectId}
          onChange={(event) => { setSubject(event.currentTarget.value); setChapter(""); }}>
          {subjects.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </div>
      <div className="grid min-w-0 gap-1 text-sm font-medium">
        <label htmlFor="practice-chapter">Scope</label>
        <select id="practice-chapter" className={filterField} value={chapterId ?? ""}
          onChange={(event) => setChapter(event.currentTarget.value)}>
          <option value="">All chapters</option>
          {chapters.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
        </select>
      </div>
    </div>
  );
  return <PracticeDeck key={subjectId + ":" + (chapterId ?? "")} subjectId={subjectId} chapterId={chapterId}
    chapters={chapters} filters={filters} initialCard={subjectId === initialSubject && chapterId === initialChapter ? initialCard : undefined} />;
}
