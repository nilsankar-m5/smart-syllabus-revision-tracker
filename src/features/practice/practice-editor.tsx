"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createPractice, editPractice } from "@/lib/db/practice";
import { SyllabusError } from "@/lib/db/syllabus-input";
import type { PracticeItem } from "@/types/imported-material";
import type { Chapter } from "@/types/syllabus";

type Mode = "flashcard" | "fill-in-the-blank";
const field = "w-full rounded-xl border border-line bg-app px-3 py-2 text-sm";

export function PracticeEditor({ subjectId, chapters, chapterId, item, mode, onSaved, onClose }: {
  subjectId: string;
  chapters: Chapter[];
  chapterId?: string;
  item?: PracticeItem;
  mode: Mode;
  onSaved: (id: string) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const chapterField = useId();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { dialog.current?.showModal(); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const data = new FormData(event.currentTarget);
    const prompt = String(data.get("prompt") ?? "");
    const answer = String(data.get("answer") ?? "");
    setSaving(true);
    setError("");
    try {
      let id: string;
      if (item) {
        await editPractice(item.id, prompt, answer);
        id = item.id;
      } else {
        id = await createPractice(subjectId, String(data.get("chapter") ?? chapterId ?? ""), mode, prompt, answer);
      }
      onSaved(id);
      dialog.current?.close();
    } catch (cause) {
      setError(cause instanceof SyllabusError ? cause.message : "The item could not be saved. Please try again.");
      setSaving(false);
    }
  }

  return (
    <dialog ref={dialog} className="about-dialog max-h-[90dvh] overflow-y-auto" aria-labelledby={heading}
      onClose={onClose} onCancel={(event) => { if (saving) event.preventDefault(); }}>
      <h2 id={heading}>{item ? "Edit practice item" : mode === "flashcard" ? "Add flashcard" : "Add fill-in-the-blank item"}</h2>
      <form className="grid gap-4" onSubmit={submit} aria-busy={saving}>
        {!item && !chapterId && (
          <div className="grid gap-1 text-sm font-medium">
            <label htmlFor={chapterField}>Chapter</label>
            <select className={field} id={chapterField} name="chapter" defaultValue="" required>
              <option value="" disabled>Choose a chapter</option>
              {chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.title}</option>)}
            </select>
          </div>
        )}
        <div className="grid gap-1 text-sm font-medium">
          <label htmlFor={heading + "-prompt"}>Prompt</label>
          <textarea id={heading + "-prompt"} name="prompt" className={field} rows={3} required
            defaultValue={item?.prompt} />
        </div>
        <div className="grid gap-1 text-sm font-medium">
          <label htmlFor={heading + "-answer"}>Saved answer</label>
          <textarea id={heading + "-answer"} name="answer" className={field} rows={3} required
            defaultValue={item?.answer} />
        </div>
        {mode === "fill-in-the-blank" && <p className="text-sm text-muted-copy">Use underscores to mark the blank in your prompt.</p>}
        {error && <p role="alert" className="rounded-lg bg-study-amber p-3">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="min-h-11 rounded-lg px-4 hover:bg-selected" disabled={saving}
            onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="submit" className="action" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </dialog>
  );
}
