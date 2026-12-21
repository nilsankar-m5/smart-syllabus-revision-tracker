"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { ChevronDown, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionLink, Card } from "@/components/ui/surfaces";
import { chapterHref } from "@/lib/db/reading";
import {
  createChapter, createTopic, deleteChapter, deleteSubject, deleteTopic,
  readSubject, updateChapter, updateSubject, updateTopic,
} from "@/lib/db/syllabus";
import { RecordDialog, type RecordAction } from "./record-dialog";

const tabStyle = "inline-flex min-h-11 items-center rounded-lg bg-surface px-4 py-2 text-sm font-medium hover:bg-selected aria-pressed:bg-selected";
const editStyle = "min-h-11 rounded-lg px-3 text-sm font-medium text-accent-text hover:bg-selected";

export function SubjectWorkspace({ id }: { id: string }) {
  const router = useRouter();
  const [action, setAction] = useState<RecordAction>();
  const [showNotes, setShowNotes] = useState(false);
  const workspace = useLiveQuery(async () => {
    try {
      return { data: await readSubject(id) };
    } catch {
      return { error: true };
    }
  }, [id]);

  if (!workspace) return <p role="status">Loading subject…</p>;
  if (workspace.error) return <p role="alert">This subject could not be loaded. Check that browser storage is available.</p>;
  if (!workspace.data) {
    return <Card><h1>Subject unavailable</h1><p>This subject is no longer in your library.</p><ActionLink href="/subjects">My Subjects</ActionLink></Card>;
  }

  const { subject, chapters, documents } = workspace.data;
  const studyDocuments = documents.filter(({ type }) => type === "study-notes");

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="wrap-anywhere">{subject.name}</h1>
          {subject.remarks && <p className="mt-3 wrap-anywhere whitespace-pre-wrap text-muted-copy">{subject.remarks}</p>}
        </div>
        <ActionLink href={`/upload?subject=${encodeURIComponent(id)}`}>+ Add Material</ActionLink>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={tabStyle} aria-pressed={!showNotes} onClick={() => setShowNotes(false)}>Units &amp; Topics</button>
        <button type="button" className={tabStyle} aria-pressed={showNotes} onClick={() => setShowNotes(true)}>Study Notes</button>
        <Link className={tabStyle} href={`/practice?subject=${encodeURIComponent(id)}`}>Practice</Link>
        <Link className={tabStyle} href={`/revision?subject=${encodeURIComponent(id)}`}>Revision Planner</Link>
      </div>
      <Card>
        {showNotes ? (
          <div className="grid w-full gap-4">
            <h2>Study Notes</h2>
            {studyDocuments.length === 0 && <p>No study notes have been imported for this subject.</p>}
            {studyDocuments.map((document) => (
              <div key={document.id} className="grid gap-2 rounded-xl border border-line px-4 py-3">
                <h3 className="wrap-anywhere font-semibold">{document.fileName}</h3>
                {chapters.filter(({ documentId }) => documentId === document.id).map((chapter) => (
                  <Link key={chapter.id} className={`${editStyle} flex items-center wrap-anywhere`}
                    href={chapterHref({ subjectId: id, chapterId: chapter.id })}>{chapter.title}</Link>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div className="grid w-full gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2>Units &amp; Topics</h2><p className="mt-2">Explore chapters and topics.</p></div>
              <button className="action gap-2" type="button" onClick={() => setAction({
                heading: "Add Unit", label: "Unit title", save: (title) => createChapter(id, title),
              })}>
                <Plus size={16} aria-hidden="true" /> Add Unit
              </button>
            </div>
            {chapters.length === 0 && <p>Add a unit to organize topics in this subject.</p>}
            {chapters.map((chapter) => (
              <details className="group rounded-2xl border border-line" key={chapter.id}>
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-4 py-3 font-medium">
                  <span className="wrap-anywhere">{chapter.title}</span>
                  <ChevronDown className="shrink-0 text-accent group-open:rotate-180" size={18} aria-hidden="true" />
                </summary>
                <div className="grid gap-3 px-4 pb-4">
                  <div className="flex flex-wrap gap-1">
                    <Link className={`${editStyle} inline-flex items-center`} href={chapterHref({ subjectId: id, chapterId: chapter.id })}>
                      Study chapter
                    </Link>
                    <button type="button" className={editStyle} onClick={() => setAction({
                      heading: "Edit Unit", label: "Unit title", value: chapter.title, save: (title) => updateChapter(chapter.id, title),
                    })}>Edit unit</button>
                    <button type="button" className={editStyle} onClick={() => setAction({
                      heading: "Delete Unit", message: `Delete “${chapter.title}” and all its topics?`, remove: () => deleteChapter(chapter.id),
                    })}>Delete unit</button>
                    <button type="button" className={editStyle} onClick={() => setAction({
                      heading: "Add Topic", label: "Topic title", save: (title) => createTopic(chapter.id, title),
                    })}>+ Add Topic</button>
                  </div>
                  {chapter.topics.length === 0 && <p>No topics yet.</p>}
                  <ul className="grid gap-2">
                    {chapter.topics.map((topic) => (
                      <li key={topic.id} className="flex flex-wrap items-center justify-between gap-x-3 rounded-xl border border-line bg-app px-3 py-1">
                        <span className="min-w-0 wrap-anywhere">{topic.title}</span>
                        <div className="flex flex-wrap">
                          <Link className={`${editStyle} inline-flex items-center`} aria-label={`Study ${topic.title}`}
                            href={chapterHref({ subjectId: id, chapterId: chapter.id, topicId: topic.id })}>Study</Link>
                          <button type="button" className={editStyle} onClick={() => setAction({
                            heading: "Edit Topic", label: "Topic title", value: topic.title, save: (title) => updateTopic(topic.id, title),
                          })}>Edit topic</button>
                          <button type="button" className={editStyle} onClick={() => setAction({
                            heading: "Delete Topic", message: `Delete “${topic.title}”?`, remove: () => deleteTopic(topic.id),
                          })}>Delete topic</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            ))}
          </div>
        )}
      </Card>
      <div className="flex flex-wrap gap-1">
        <button type="button" className={editStyle} onClick={() => setAction({
          heading: "Edit Subject", label: "Subject name", value: subject.name, remarks: subject.remarks,
          save: (name, remarks) => updateSubject(id, name, remarks),
        })}>Edit subject</button>
        <button type="button" className={editStyle} onClick={() => setAction({
          heading: "Delete Subject", message: `Delete “${subject.name}” and all its units and topics?`,
          remove: async () => { await deleteSubject(id); router.replace("/subjects"); },
        })}>Delete subject</button>
      </div>
      {action && <RecordDialog action={action} onClose={() => setAction(undefined)} />}
    </div>
  );
}
