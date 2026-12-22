"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Card } from "@/components/ui/surfaces";
import { saveReviewedImport } from "@/lib/db/imports";
import { listSubjects } from "@/lib/db/syllabus";
import {
  remarksLimit,
  SyllabusError,
  titleLimit,
} from "@/lib/db/syllabus-input";
import { buildImportDraft } from "@/lib/learning/import-draft";
import { extractPdf } from "@/lib/pdf/extract";
import { PdfImportError } from "@/lib/pdf/limits";
import type { DocumentType, ImportDraft } from "@/types/imported-material";
import { fieldClass, ImportReview } from "./import-review";

export function UploadDocuments() {
  const router = useRouter();
  const initialSubject = useSearchParams().get("subject") ?? "";
  const subjects = useLiveQuery(() => listSubjects().catch(() => null));
  const ready = subjects !== undefined;
  const [selection, setSelection] = useState<string>();
  const selectedId =
    selection ??
    (subjects?.some(({ id }) => id === initialSubject) ? initialSubject : "");
  const selectedSubject = subjects?.find(({ id }) => id === selectedId);
  const [name, setName] = useState("");
  const [remarksOverride, setRemarks] = useState<string>();
  const remarks = remarksOverride ?? selectedSubject?.remarks ?? "";
  const [type, setType] = useState<DocumentType>("study-notes");
  const [draft, setDraft] = useState<ImportDraft>();
  const [approved, setApproved] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const extraction = useRef<AbortController>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => () => extraction.current?.abort(), []);

  async function choosePdf(file: File) {
    extraction.current?.abort();
    const controller = new AbortController();
    extraction.current = controller;
    setDraft(undefined);
    setApproved(false);
    setError("");
    setSaveError("");
    setExtracting(true);

    try {
      const raw = await extractPdf(file, controller.signal);
      if (!controller.signal.aborted) setDraft(buildImportDraft(raw));
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(
          cause instanceof PdfImportError
            ? cause.message
            : "The PDF could not be processed in this browser.",
        );
      }
    } finally {
      if (!controller.signal.aborted) setExtracting(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !approved || saving) return;
    setSaving(true);
    setSaveError("");

    try {
      const subjectId = await saveReviewedImport({
        subjectId: selectedId || undefined,
        subjectName: name,
        remarks,
        type,
        draft,
        approved,
      });
      router.replace(`/subjects/${subjectId}`);
    } catch (cause) {
      setSaveError(
        cause instanceof SyllabusError
          ? cause.message
          : "The import could not be saved. Your review is still available.",
      );
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-7">
      <div>
        <h1>Upload Documents</h1>
        <p className="mt-3 text-muted-copy">
          Import, review and organize your study materials.
        </p>
      </div>
      <form
        onSubmit={save}
        className="grid items-start gap-5 min-[1024px]:grid-cols-2"
      >
        <Card>
          <fieldset disabled={!ready || saving} className="grid w-full gap-5">
            <h2>Document details</h2>
            <div className="grid gap-2 text-sm font-medium">
              <label htmlFor="upload-subject">Subject</label>
              <select
                id="upload-subject"
                className={fieldClass}
                value={selectedId}
                onChange={(event) => {
                  setSelection(event.currentTarget.value);
                  setRemarks(undefined);
                  setApproved(false);
                }}
              >
                <option value="">Create a new subject</option>
                {subjects?.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            {subjects === null && (
              <p role="alert">Existing subjects could not be loaded.</p>
            )}
            {!selectedId && (
              <label className="grid gap-2 text-sm font-medium">
                Subject name
                <input
                  className={fieldClass}
                  value={name}
                  required
                  maxLength={titleLimit}
                  onChange={(event) => {
                    setName(event.currentTarget.value);
                    setApproved(false);
                  }}
                />
              </label>
            )}
            <div className="grid gap-2 text-sm font-medium">
              <label htmlFor="upload-type">Document type</label>
              <select
                id="upload-type"
                className={fieldClass}
                value={type}
                onChange={(event) => {
                  setType(event.currentTarget.value as DocumentType);
                  setApproved(false);
                }}
              >
                <option value="study-notes">Study notes</option>
                <option value="syllabus">Syllabus</option>
              </select>
            </div>
            <label className="grid gap-2 text-sm font-medium">
              Subject remarks
              <textarea
                className={fieldClass}
                required
                rows={3}
                maxLength={remarksLimit}
                value={remarks}
                onChange={(event) => {
                  setRemarks(event.currentTarget.value);
                  setApproved(false);
                }}
              />
            </label>
            <div>
              <button
                type="button"
                className="action"
                onClick={() => fileInput.current?.click()}
              >
                Choose PDF
              </button>
              <input
                ref={fileInput}
                type="file"
                aria-label="PDF document"
                className="hidden"
                accept=".pdf,application/pdf"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (file) void choosePdf(file);
                }}
              />
              <p className="mt-2">
                PDF only · up to 10 MB, 100 pages and 200,000 extracted
                characters
              </p>
              {extracting && (
                <p role="status" className="mt-2">
                  Extracting selectable text…
                </p>
              )}
              {draft && <p className="mt-2 wrap-anywhere">{draft.fileName}</p>}
              {error && (
                <p role="alert" className="mt-2 rounded-lg bg-study-amber p-3">
                  {error}
                </p>
              )}
            </div>
          </fieldset>
        </Card>
        <Card>
          <fieldset disabled={saving} className="grid w-full gap-4">
            <h2>Review extracted content</h2>
            {draft ? (
              <>
                <ImportReview
                  draft={draft}
                  onChange={(next) => {
                    setDraft(next);
                    setApproved(false);
                  }}
                />
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1 accent-accent"
                    checked={approved}
                    onChange={(event) =>
                      setApproved(event.currentTarget.checked)
                    }
                  />
                  I reviewed the chapters, topics and selected practice items.
                </label>
              </>
            ) : (
              <p>Choose a PDF to review its extracted content before saving.</p>
            )}
            {saveError && (
              <p role="alert" className="rounded-lg bg-study-amber p-3">
                {saveError}
              </p>
            )}
            <button
              type="submit"
              className="action justify-self-start disabled:cursor-not-allowed disabled:opacity-60"
              disabled={!ready || !draft || !approved || saving}
            >
              {saving ? "Saving…" : "Save to subject"}
            </button>
          </fieldset>
        </Card>
      </form>
    </div>
  );
}
