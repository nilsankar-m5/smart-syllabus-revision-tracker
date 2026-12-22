"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { Card } from "@/components/ui/surfaces";
import { RecordDialog, type RecordAction } from "@/features/subjects/record-dialog";
import { readStorageOverview, resetStudyData } from "@/lib/db/data-management";
import { deleteSubject } from "@/lib/db/syllabus";
import { sidebarPreferenceKey } from "@/lib/sidebar-preference";

function storageSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const units = bytes < 1024 * 1024 ? [1024, "KiB"] as const : [1024 * 1024, "MiB"] as const;
  return `${(bytes / units[0]).toLocaleString(undefined, { maximumFractionDigits: 1 })} ${units[1]}`;
}

export function DataManagement() {
  const overview = useLiveQuery(() => readStorageOverview().catch(() => null));
  const [action, setAction] = useState<RecordAction>();

  function openReset() {
    setAction({
      heading: "Reset All Data",
      message: "Permanently remove all study materials, including the sample, and clear notes, practice history, revision plans and reading progress from this browser.",
      confirmation: "DELETE",
      remove: async (confirmation) => {
        await resetStudyData(confirmation);
        try {
          localStorage.removeItem(sidebarPreferenceKey);
        } catch {
          // Storage may be unavailable. A reload still restores the default state.
        }
        window.location.replace("/data-management");
      },
    });
  }

  return (
    <div className="grid gap-5">
      <header><h1>Data Management</h1><p className="mt-3 text-muted-copy">Your study data is stored locally in this browser.</p></header>
      <Card>
        <h2>Storage overview</h2>
        <p>Clearing browser site data may remove your study materials. Imported PDFs are processed locally.</p>
        {overview === undefined && <p role="status">Reading local storage…</p>}
        {overview === null && <p role="alert">The storage overview could not be loaded.</p>}
        {overview && <dl className="flex flex-wrap gap-x-8 gap-y-3 py-2">
          {([
            ["Subjects", overview.subjects.length],
            ["Documents", overview.documents],
            ["Estimated data size", storageSize(overview.bytes)],
          ] as const).map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse gap-1">
              <dt className="text-sm text-muted-copy">{label}</dt>
              <dd className="text-xl font-semibold text-black">{value}</dd>
            </div>
          ))}
        </dl>}
      </Card>
      <Card>
        <h2>Stored subjects</h2>
        {overview?.subjects.length === 0 && <p>No subjects are stored in this browser.</p>}
        {overview?.subjects.map((subject) => (
          <article key={subject.id} className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3">
            <div className="min-w-0">
              <h3 className="wrap-anywhere font-semibold">{subject.name}</h3>
              <p>{subject.documents} {subject.documents === 1 ? "document" : "documents"}</p>
            </div>
            <button type="button" className="min-h-11 rounded-lg px-4 text-sm font-medium text-accent-text hover:bg-selected"
              onClick={() => setAction({
                heading: "Delete subject", message: `Delete “${subject.name}” and all its related local data?`,
                remove: () => deleteSubject(subject.id),
              })}>Delete</button>
          </article>
        ))}
      </Card>
      <Card tone="amber">
        <h2>Reset All Data</h2>
        <p>Resetting clears personal materials, the sample and all learning progress. To add a fresh sample afterward, choose Try Sample on Home.</p>
        <button type="button" className="action justify-self-end" onClick={openReset}>Reset All Data</button>
      </Card>
      {action && <RecordDialog action={action} onClose={() => setAction(undefined)} />}
    </div>
  );
}
