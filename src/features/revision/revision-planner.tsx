"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ActionLink, Card } from "@/components/ui/surfaces";
import { RecordDialog } from "@/features/subjects/record-dialog";
import { buildRevisionCalendar } from "@/lib/calendar/revision-calendar";
import { practiceChapters } from "@/lib/db/practice";
import { createRevisionSession, deleteRevisionSession, readRevisionPlans, rescheduleRevisionSession } from "@/lib/db/revision";
import { listSubjects } from "@/lib/db/syllabus";
import { SyllabusError } from "@/lib/db/syllabus-input";
import { displayDate } from "@/lib/revision/dates";
import type { ManualSession } from "@/types/revision";

const field = "min-h-11 w-full min-w-0 rounded-xl border border-line bg-app px-3 text-sm";
const textButton = "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-accent-text hover:bg-selected";
const maximumDate = "9999-12-30";

function practiceHref(subject: string, chapter?: string, card?: string) {
  const params = new URLSearchParams({ subject });
  if (chapter) params.set("chapter", chapter);
  if (card) params.set("card", card);
  return `/practice?${params}`;
}

function RescheduleForm({ session, onClose }: { session: ManualSession; onClose: () => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const date = String(new FormData(event.currentTarget).get("date"));
    setSaving(true);
    setError("");
    try {
      await rescheduleRevisionSession(session.id, date);
      onClose();
    } catch (cause) {
      setError(cause instanceof SyllabusError ? cause.message : "The new date could not be saved. Your current plan is still available.");
      setSaving(false);
    }
  }

  return (
    <form className="mt-2 grid gap-2" onSubmit={save}>
      <label className="grid gap-1 text-sm">New date
        <input type="date" name="date" min="0001-01-01" max={maximumDate} required className={field} defaultValue={session.date} />
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="action" disabled={saving}>Save date</button>
        <button type="button" className={textButton} disabled={saving} onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}

export function RevisionPlanner() {
  const suggested = useSearchParams().get("subject") ?? "";
  const [selection, setSelection] = useState<string>();
  const [chapter, setChapter] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [rescheduling, setRescheduling] = useState<string>();
  const [deleting, setDeleting] = useState<ManualSession>();
  const subjects = useLiveQuery(() => listSubjects().catch(() => null));
  const subjectId = subjects?.find(({ id }) => id === (selection ?? suggested))?.id ?? subjects?.[0]?.id;
  const chapterResults = useLiveQuery(() => subjectId ? practiceChapters(subjectId).catch(() => null) : [], [subjectId]);
  const chapters = chapterResults?.filter((entry) => entry.subjectId === subjectId);
  const chapterId = chapters?.find(({ id }) => id === chapter)?.id;
  const plans = useLiveQuery(() => readRevisionPlans().catch(() => null));

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!subjectId || saving) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const duration = String(data.get("duration") ?? "");
    setSaving(true);
    setError("");
    try {
      await createRevisionSession(subjectId, chapterId, String(data.get("date")), duration ? Number(duration) : undefined);
      form.reset();
    } catch (cause) {
      setError(cause instanceof SyllabusError ? cause.message : "The session could not be saved. Try again.");
    } finally {
      setSaving(false);
    }
  }

  function exportCalendar() {
    if (!plans?.sessions.length) return;
    const url = URL.createObjectURL(new Blob([buildRevisionCalendar(plans.sessions)], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "revision-plans.ics";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="grid gap-6">
      <header><h1>Revision Planner</h1><p className="mt-3 text-muted-copy">Plan study sessions at your own pace.</p></header>
      <div className="grid min-w-0 gap-5 min-[1024px]:grid-cols-2">
        <Card>
          <div className="grid w-full min-w-0 content-start gap-5">
            <h2>Plan a revision session</h2>
            {subjects?.length === 0 ? <div><p>Add a subject before planning a session.</p><ActionLink href="/subjects">My Subjects</ActionLink></div>
              : subjects === null || chapterResults === null ? <p role="alert">The subject list could not be loaded.</p>
                : <form className="grid gap-4" onSubmit={create}>
                  <div className="grid gap-1 text-sm"><label htmlFor="revision-subject">Subject</label>
                    <select className={field} id="revision-subject" value={subjectId ?? ""} disabled={!subjectId || saving}
                      onChange={(event) => { setSelection(event.target.value); setChapter(""); }}>
                      {!subjectId && <option value="">Loading subjects…</option>}
                      {subjects?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                    </select>
                  </div>
                  <div className="grid gap-1 text-sm"><label htmlFor="revision-chapter">Chapter</label>
                    <select className={field} id="revision-chapter" value={chapterId ?? ""} disabled={!chapters || saving}
                      onChange={(event) => setChapter(event.target.value)}>
                      <option value="">All chapters</option>
                      {chapters?.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
                    </select>
                  </div>
                  <label className="grid gap-1 text-sm">Preferred date
                    <input className={field} type="date" name="date" min="0001-01-01" max={maximumDate} required disabled={saving} />
                  </label>
                  <label className="grid gap-1 text-sm">Duration in minutes (optional)
                    <input className={field} type="number" name="duration" min={1} max={1440} step={1} disabled={saving} />
                  </label>
                  {error && <p role="alert">{error}</p>}
                  <button type="submit" className="action justify-self-start disabled:opacity-60" disabled={!subjectId || !chapters || saving}>Add session</button>
                </form>}
          </div>
        </Card>
        <Card>
          <div className="grid w-full min-w-0 content-start gap-4">
            <h2>Your revision plans</h2>
            <p>Start, reschedule or remove a session anytime.</p>
            {plans === undefined && <p role="status">Loading revision plans…</p>}
            {plans === null && <p role="alert">Revision plans could not be loaded.</p>}
            {plans?.sessions.length === 0 && <p>No manual sessions planned yet.</p>}
            {plans?.sessions.map((session) => (
              <article key={session.id} className="rounded-xl border border-line p-3">
                <h3 className="wrap-anywhere font-semibold">{session.subject}</h3>
                <p className="wrap-anywhere"><time dateTime={session.date}>{displayDate(session.date)}</time> · {session.chapter ?? "All chapters"}
                  {session.durationMinutes !== undefined && ` · ${session.durationMinutes} min`}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  <Link className={textButton} href={practiceHref(session.subjectId, session.chapterId)}>Start</Link>
                  <button className={textButton} type="button" onClick={() => setRescheduling(session.id)}>Reschedule</button>
                  <button className={textButton} type="button" onClick={() => setDeleting(session)}>Remove</button>
                </div>
                {rescheduling === session.id && <RescheduleForm key={session.id} session={session} onClose={() => setRescheduling(undefined)} />}
              </article>
            ))}
            <button type="button" className="action justify-self-start disabled:opacity-60" disabled={!plans?.sessions.length}
              onClick={exportCalendar}>Export calendar (.ics)</button>
          </div>
        </Card>
      </div>
      <Card>
        <div className="grid w-full min-w-0 gap-3">
          <h2>Recommended flashcard revisions</h2>
          {plans?.recommendations.length === 0 && <p>Rate a flashcard in Practice Studio to see its recommended revision date here.</p>}
          {plans?.recommendations.map((item) => (
            <article key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3">
              <div className="min-w-0">
                <h3 className="wrap-anywhere font-semibold">{item.prompt}</h3>
                <p className="wrap-anywhere">{item.subject} · {item.chapter} · <time dateTime={item.date}>{displayDate(item.date)}</time></p>
              </div>
              <Link className={textButton} href={practiceHref(item.subjectId, item.chapterId, item.practiceItemId)}>Open flashcard</Link>
            </article>
          ))}
        </div>
      </Card>
      {deleting && <RecordDialog action={{
        heading: "Remove revision session", message: "Remove this manual revision session?",
        remove: () => deleteRevisionSession(deleting.id),
      }} onClose={() => setDeleting(undefined)} />}
    </div>
  );
}
