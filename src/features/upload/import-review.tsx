import type { ImportDraft, ReviewedPractice, ReviewedTopic } from "@/types/imported-material";
import { titleLimit } from "@/lib/db/syllabus-input";

export const fieldClass = "w-full rounded-xl border border-line bg-app px-3 py-2 text-sm text-ink";

function PageSource({ pages }: { pages: number[] }) {
  if (!pages.length) return null;
  return <span className="text-xs text-muted-copy">{pages.length === 1 ? "Page" : "Pages"} {pages.join(", ")}</span>;
}

function SectionFields({ section, label, update }: {
  section: ReviewedTopic;
  label: string;
  update: (patch: { title?: string; text?: string }) => void;
}) {
  return (
    <div className="grid gap-3">
      <label className="grid gap-1 text-sm font-medium">
        {label} title
        <input className={fieldClass} maxLength={titleLimit} value={section.title}
          onChange={(event) => update({ title: event.currentTarget.value })} />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        {label} text
        <textarea className={fieldClass} rows={4} value={section.text}
          onChange={(event) => update({ text: event.currentTarget.value })} />
      </label>
    </div>
  );
}

const practiceNames = {
  flashcard: "Flashcard",
  "fill-in-the-blank": "Fill in the blank",
  "source-question": "Source question",
};

export function ImportReview({ draft, onChange }: { draft: ImportDraft; onChange: (draft: ImportDraft) => void }) {
  function updateSection(chapterKey: string, sectionKey: string, patch: { title?: string; text?: string }) {
    onChange({
      ...draft,
      chapters: draft.chapters.map((chapter) => {
        if (chapter.key !== chapterKey) return chapter;
        if (chapter.key === sectionKey) return { ...chapter, ...patch };
        return { ...chapter, topics: chapter.topics.map((topic) => topic.key === sectionKey ? { ...topic, ...patch } : topic) };
      }),
    });
  }

  function updatePractice(key: string, patch: Partial<ReviewedPractice>) {
    onChange({ ...draft, practice: draft.practice.map((item) => item.key === key ? { ...item, ...patch } : item) });
  }

  return (
    <div className="grid gap-4">
      <p>{draft.pages.length} {draft.pages.length === 1 ? "page" : "pages"} extracted. Expand a row to review or edit its content.</p>
      {draft.notices.length > 0 && (
        <details className="rounded-xl bg-study-amber px-3 py-2">
          <summary className="cursor-pointer text-sm font-medium">Review notes ({draft.notices.length})</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {draft.notices.map((notice) => <li key={notice}>{notice}</li>)}
          </ul>
        </details>
      )}
      {draft.chapters.map((chapter, index) => (
        <details key={chapter.key} className="rounded-xl border border-line p-3">
          <summary className="cursor-pointer wrap-anywhere font-medium">
            {chapter.title || "Untitled chapter"} <span className="ml-1"><PageSource pages={chapter.sourcePages} /></span>
          </summary>
          <div className="mt-3 grid gap-4">
            <SectionFields section={chapter} label={`Chapter ${index + 1}`}
              update={(patch) => updateSection(chapter.key, chapter.key, patch)} />
            {chapter.topics.map((topic, topicIndex) => (
              <details className="rounded-xl border border-line p-3" key={topic.key}>
                <summary className="cursor-pointer wrap-anywhere text-sm font-medium">
                  {topic.title || "Untitled topic"} <span className="ml-1"><PageSource pages={topic.sourcePages} /></span>
                </summary>
                <div className="mt-3">
                  <SectionFields section={topic} label={`Topic ${index + 1}.${topicIndex + 1}`}
                    update={(patch) => updateSection(chapter.key, topic.key, patch)} />
                </div>
              </details>
            ))}
          </div>
        </details>
      ))}
      {draft.practice.length > 0 && (
        <details className="rounded-xl border border-line p-3">
          <summary className="cursor-pointer font-medium">Practice items ({draft.practice.filter(({ included }) => included).length} selected)</summary>
          <div className="mt-3 grid gap-4">
            {draft.practice.map((item, index) => (
              <fieldset className="grid gap-2 rounded-xl border border-line p-3" key={item.key}>
                <legend className="px-1 text-sm font-medium">{practiceNames[item.kind]} {index + 1}</legend>
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" className="mt-1 accent-accent" checked={item.included}
                    onChange={(event) => updatePractice(item.key, { included: event.currentTarget.checked })} />
                  Include this item
                </label>
                <PageSource pages={item.sourcePages} />
                {item.flags.length > 0 && <p>{item.flags.map((flag) => flag.replaceAll("_", " ")).join(", ")}</p>}
                <label className="grid gap-1 text-sm">
                  Prompt
                  <textarea className={fieldClass} rows={2} value={item.prompt}
                    onChange={(event) => updatePractice(item.key, { prompt: event.currentTarget.value })} />
                </label>
                <label className="grid gap-1 text-sm">
                  Answer
                  <textarea className={fieldClass} rows={2} value={item.answer}
                    onChange={(event) => updatePractice(item.key, { answer: event.currentTarget.value })} />
                </label>
                {item.answerSourcePages.length > 0 && <span className="text-xs">Answer source · <PageSource pages={item.answerSourcePages} /></span>}
              </fieldset>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
