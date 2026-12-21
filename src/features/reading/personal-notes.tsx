"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { Card } from "@/components/ui/surfaces";
import { RecordDialog, type RecordAction } from "@/features/subjects/record-dialog";
import { createNote, deleteNote, listNotes, noteLimit, updateNote } from "@/lib/db/reading";
import type { ReadingTarget } from "@/types/reading";

const noteAction = "min-h-11 rounded-lg px-3 text-sm font-medium text-accent-text hover:bg-selected";

export function PersonalNotes({ target }: { target: ReadingTarget }) {
  const [action, setAction] = useState<RecordAction>();
  const notes = useLiveQuery(
    () => listNotes(target).catch(() => null),
    [target.subjectId, target.chapterId, target.topicId],
  );
  const noteField = { label: "Note", multiline: true, maxLength: noteLimit };

  return (
    <Card>
      <div className="grid w-full gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2>My Notes</h2>
            <p className="mt-2">Personal notes for this {target.topicId ? "topic" : "chapter"}.</p>
          </div>
          <button type="button" className="action" onClick={() => setAction({
            ...noteField, heading: "Add Note", save: (body) => createNote(target, body),
          })}>Add note</button>
        </div>
        {notes === undefined && <p role="status">Loading notes…</p>}
        {notes === null && <p role="alert">Notes could not be loaded. Check that browser storage is available.</p>}
        {notes?.length === 0 && <p>No personal notes yet.</p>}
        {notes?.map((note) => (
          <div key={note.id} className="rounded-xl border border-line bg-app p-3">
            <p className="wrap-anywhere whitespace-pre-wrap">{note.body}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              <button type="button" className={noteAction} onClick={() => setAction({
                ...noteField, heading: "Edit Note", value: note.body, save: (body) => updateNote(note.id, body),
              })}>Edit note</button>
              <button type="button" className={noteAction} onClick={() => setAction({
                heading: "Delete Note", message: "Delete this personal note?", remove: () => deleteNote(note.id),
              })}>Delete note</button>
            </div>
          </div>
        ))}
      </div>
      {action && <RecordDialog action={action} onClose={() => setAction(undefined)} />}
    </Card>
  );
}
