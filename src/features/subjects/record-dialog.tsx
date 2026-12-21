"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { remarksLimit, SyllabusError, titleLimit } from "@/lib/db/syllabus-input";

export type RecordAction =
  | {
      heading: string;
      label: string;
      value?: string;
      remarks?: string;
      multiline?: boolean;
      maxLength?: number;
      save: (value: string, remarks: string) => Promise<unknown>;
    }
  | { heading: string; message: string; remove: () => Promise<unknown> };

export function RecordDialog({ action, onClose }: { action: RecordAction; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fieldId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const deleting = "remove" in action;

  useEffect(() => { dialog.current?.showModal(); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      if ("remove" in action) await action.remove();
      else await action.save(String(data.get("title") ?? ""), String(data.get("remarks") ?? ""));
      dialog.current?.close();
    } catch (cause) {
      setError(cause instanceof SyllabusError ? cause.message : "The change could not be saved. Please try again.");
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className="about-dialog" aria-labelledby="record-dialog-heading" onClose={onClose}
      onCancel={(event) => { if (busy) event.preventDefault(); }}>
      <h2 id="record-dialog-heading">{action.heading}</h2>
      <form className="grid gap-4" onSubmit={submit} aria-busy={busy}>
        {deleting ? (
          <p>{action.message}</p>
        ) : (
          <>
            <div className="grid gap-2 text-sm font-semibold">
              <label htmlFor={fieldId}>{action.label}</label>
              {action.multiline ? (
                <textarea id={fieldId} required name="title" maxLength={action.maxLength} defaultValue={action.value} rows={6}
                  className="rounded-lg border border-line bg-app px-3 py-2 font-normal" />
              ) : (
                <input id={fieldId} required name="title" maxLength={titleLimit} defaultValue={action.value}
                  className="rounded-lg border border-line bg-app px-3 py-2 font-normal" />
              )}
            </div>
            {action.remarks !== undefined && (
              <label className="grid gap-2 text-sm font-semibold">
                Remarks (optional)
                <textarea name="remarks" maxLength={remarksLimit} defaultValue={action.remarks} rows={3}
                  className="rounded-lg border border-line bg-app px-3 py-2 font-normal" />
              </label>
            )}
          </>
        )}
        {error && <p role="alert" className="rounded-lg bg-study-amber p-3 text-sm">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="rounded-lg px-4 hover:bg-selected" disabled={busy}
            onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button type="submit" className="action disabled:opacity-60" disabled={busy}>
            {busy ? "Saving…" : deleting ? "Delete" : "Save"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
