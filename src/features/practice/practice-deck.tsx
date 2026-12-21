"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Card } from "@/components/ui/surfaces";
import { RecordDialog } from "@/features/subjects/record-dialog";
import { FlashcardRecall } from "@/features/revision/flashcard-recall";
import { deletePractice, listPractice, recordPractice } from "@/lib/db/practice";
import { checkAnswer } from "@/lib/learning/check-answer";
import type { PracticeItem, StudyDocument } from "@/types/imported-material";
import type { Chapter } from "@/types/syllabus";
import { PracticeEditor } from "./practice-editor";

const modes = { flashcard: "Flashcards", "fill-in-the-blank": "Fill in the Blanks" } as const;
type Mode = keyof typeof modes;

function pageLabel(pages: number[], document: StudyDocument) {
  const labels = pages.map((number) => document.pages.find(({ pageNumber }) => pageNumber === number)?.pageLabel || number);
  return labels.length ? `${labels.length === 1 ? "page" : "pages"} ${labels.join(", ")}` : "";
}

function PracticePrompt({ item, document, index, count }: {
  item: PracticeItem;
  document?: StudyDocument;
  index: number;
  count: number;
}) {
  const answerId = useId();
  const [visible, setVisible] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [response, setResponse] = useState("");
  const [feedback, setFeedback] = useState<ReturnType<typeof checkAnswer>>();
  const [historyError, setHistoryError] = useState(false);
  const blank = item.kind === "fill-in-the-blank";

  function log(action: "reveal" | "check") {
    setHistoryError(false);
    void recordPractice(item.id, action).catch(() => setHistoryError(true));
  }

  function toggleAnswer() {
    if (!visible && !revealed) {
      setRevealed(true);
      log("reveal");
    }
    setVisible(!visible);
  }

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = checkAnswer(response, item.answer);
    setFeedback(result);
    if (result !== "empty") log("check");
  }

  return (
    <div className="grid w-full min-w-0 gap-4">
      <div>
        <h2>{blank ? "Complete the statement" : item.kind === "source-question" ? "Source question" : "Flashcard"}</h2>
        <p className="mt-2" aria-live="polite">{blank ? "Question" : "Card"} <span className="text-black">{index + 1}</span> of <span className="text-black">{count}</span></p>
      </div>
      <h3 className="mt-3 wrap-anywhere whitespace-pre-wrap text-xl font-semibold sm:text-2xl">{item.prompt}</h3>
      <form onSubmit={check} className="grid gap-3">
        {blank && <label className="grid gap-1 text-sm font-medium">
          Your answer
          <input value={response} onChange={(event) => { setResponse(event.currentTarget.value); setFeedback(undefined); }}
            className="w-full rounded-xl border border-line bg-surface px-3 py-2" />
        </label>}
        <div className="flex flex-wrap gap-2">
          {blank && <button type="submit" className="action">Check answer</button>}
          <button type="button" className="action" aria-expanded={visible} aria-controls={answerId} onClick={toggleAnswer}>
            {visible ? "Hide answer" : blank ? "Show answer" : "Reveal answer"}
          </button>
        </div>
      </form>
      {feedback && <p role="status">{
        feedback === "match" ? "This matches the saved answer."
          : feedback === "empty" ? "Enter a response to compare with the saved answer."
          : "This differs from the saved wording. Try again or show the answer."
      }</p>}
      <div id={answerId} hidden={!visible} className="rounded-xl border border-line bg-surface p-4">
        <h4 className="mb-2 text-sm font-semibold">Saved answer</h4>
        <div className="wrap-anywhere whitespace-pre-wrap">{item.answer}</div>
        {document && item.answerSourcePages.length > 0 && (
          <p className="mt-2">Answer source · {pageLabel(item.answerSourcePages, document)}</p>
        )}
      </div>
      {item.kind === "flashcard" && <FlashcardRecall id={item.id} visible={visible} />}
      {document && <p className="wrap-anywhere">Source · {document.fileName}{item.sourcePages.length > 0 && ` · ${pageLabel(item.sourcePages, document)}`}</p>}
      {historyError && <p role="status">This practice action could not be saved to history.</p>}
    </div>
  );
}

export function PracticeDeck({ subjectId, chapterId, chapters, filters, embedded = false, initialCard = "" }: {
  subjectId: string;
  chapterId?: string;
  chapters: Chapter[];
  filters?: ReactNode;
  embedded?: boolean;
  initialCard?: string;
}) {
  const [mode, setMode] = useState<Mode>("flashcard");
  const [position, setPosition] = useState({ id: initialCard, index: 0 });
  const [editing, setEditing] = useState<"new" | PracticeItem>();
  const [deleting, setDeleting] = useState<PracticeItem>();
  const [revision, setRevision] = useState(0);
  const all = useLiveQuery(() => listPractice(subjectId, chapterId).catch(() => null), [subjectId, chapterId]);
  const entries = all?.filter(({ item }) => mode === "flashcard" ? item.kind !== "fill-in-the-blank" : item.kind === mode) ?? [];
  const exact = entries.findIndex(({ item }) => item.id === position.id);
  const index = exact >= 0 ? exact : Math.max(0, Math.min(position.index, entries.length - 1));
  const current = entries[index];
  const canAdd = Boolean(chapterId || chapters.length);
  const navButton = "action justify-center disabled:cursor-not-allowed disabled:opacity-55";
  const managementButton = "min-h-11 rounded-lg px-3 text-sm font-medium text-accent-text hover:bg-selected";

  function move(to: number) {
    setPosition({ id: entries[to].item.id, index: to });
  }

  return (
    <div className="grid min-w-0 gap-5">
      {!embedded && <div><h1>{modes[mode]}</h1><p className="mt-3 text-muted-copy">Practise concepts from your own study materials.</p></div>}
      {filters}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Practice type" className="flex flex-wrap gap-2">
          {(["flashcard", "fill-in-the-blank"] as const).map((kind) => (
            <button key={kind} type="button" aria-pressed={mode === kind}
              className="min-h-11 rounded-lg bg-surface px-4 py-2 text-sm font-medium hover:bg-selected aria-pressed:bg-selected"
              onClick={() => { setMode(kind); setPosition({ id: "", index: 0 }); }}>
              {modes[kind]}
            </button>
          ))}
        </div>
        {canAdd && all && <button type="button" className={managementButton} onClick={() => setEditing("new")}>+ Add practice item</button>}
      </div>
      {all === undefined && <p role="status">Loading practice items…</p>}
      {all === null && <p role="alert">Practice items could not be loaded. Check that browser storage is available.</p>}
      {all && !current && <Card><h2>No {mode === "flashcard" ? "flashcards" : "fill-in-the-blank items"} yet</h2>
        <p>{canAdd ? "Add a practice item or import a document to get started." : "Add a chapter to this subject before creating practice items."}</p>
      </Card>}
      {current && <>
        <Card tone="blue">
          <PracticePrompt key={current.item.id + ":" + revision} {...current} index={index} count={entries.length} />
        </Card>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={managementButton} onClick={() => setEditing(current.item)}>Edit item</button>
          <button type="button" className={managementButton} onClick={() => setDeleting(current.item)}>Delete item</button>
        </div>
        <nav aria-label="Practice navigation" className="flex flex-wrap justify-between gap-3">
          <button className={navButton} type="button" disabled={index === 0} onClick={() => move(index - 1)}>Previous</button>
          <button className={navButton} type="button" disabled={index === entries.length - 1} onClick={() => move(index + 1)}>Next</button>
        </nav>
      </>}
      {editing && (
        <PracticeEditor subjectId={subjectId} chapterId={chapterId} chapters={chapters} mode={mode}
          item={editing === "new" ? undefined : editing} onClose={() => setEditing(undefined)}
          onSaved={(id) => { setPosition({ id, index }); setRevision(revision + 1); }} />
      )}
      {deleting && <RecordDialog action={{
        heading: "Delete practice item", message: "Delete this practice item and its practice history?",
        remove: async () => { await deletePractice(deleting.id); setPosition({ id: "", index }); },
      }} onClose={() => setDeleting(undefined)} />}
    </div>
  );
}
