"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, Plus } from "lucide-react";
import { useState } from "react";
import { ActionLink, Card } from "@/components/ui/surfaces";
import { createSubject, listSubjects } from "@/lib/db/syllabus";
import { RecordDialog, type RecordAction } from "./record-dialog";

export function SubjectsList() {
  const [action, setAction] = useState<RecordAction>();
  const subjects = useLiveQuery(() => listSubjects().catch(() => null));

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1>My Subjects</h1>
          <p className="mt-3 text-muted-copy">Your academic library, organized by subject.</p>
        </div>
        <button className="action gap-2" type="button" onClick={() => setAction({
          heading: "Add Subject", label: "Subject name", remarks: "", save: createSubject,
        })}>
          <Plus size={16} aria-hidden="true" /> Add Subject
        </button>
      </div>
      {subjects === undefined && <p role="status">Loading subjects…</p>}
      {subjects === null && <p role="alert">Subjects could not be loaded. Check that browser storage is available.</p>}
      {subjects?.length === 0 && <Card><p>Add a subject to start organizing your units and topics.</p></Card>}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,24rem),1fr))] gap-6">
        {subjects?.map(({ id, name, chapterCount }, index) => (
          <Card key={id} tone={index === 0 ? "blue" : "surface"}>
            <h2 className="wrap-anywhere">{name}</h2>
            <p><span className="text-black">{chapterCount}</span> {chapterCount === 1 ? "chapter" : "chapters"}</p>
            <div className="flex w-full flex-wrap items-end justify-between gap-5 pt-3">
              <BookOpen className="card-icon" aria-hidden="true" />
              <ActionLink href={`/subjects/${id}`}>Open subject</ActionLink>
            </div>
          </Card>
        ))}
      </div>
      {action && <RecordDialog action={action} onClose={() => setAction(undefined)} />}
    </div>
  );
}
