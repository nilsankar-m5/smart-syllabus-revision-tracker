import type { DocumentType, ImportDraft, PracticeItem, ReviewedTopic } from "../../types/imported-material";
import type { Chapter, Topic } from "../../types/syllabus";
import { sampleManagementDraft } from "../learning/sample-management-draft";
import { getDatabase } from "./database";
import { remarksLimit, SyllabusError, validateTitle } from "./syllabus-input";

interface ImportDetails {
  subjectId?: string;
  subjectName: string;
  remarks: string;
  type: DocumentType;
  draft: ImportDraft;
}

const sampleSubjectId = "sample-management-notes";

export async function saveReviewedImport(input: ImportDetails & { approved: boolean }) {
  if (!input.approved) throw new SyllabusError("Confirm your review before saving.");
  return writeImport(input);
}

export function addSampleSubject() {
  return writeImport({
    subjectName: "Management · Sample",
    remarks: "Synthetic study notes for exploring the study workspace.",
    type: "study-notes",
    draft: sampleManagementDraft,
  }, sampleSubjectId);
}

async function writeImport(input: ImportDetails, sampleId?: string) {
  const { draft } = input;
  if (!draft.chapters.length) throw new SyllabusError("Keep at least one chapter before saving.");
  const remarks = input.remarks.trim();
  if (!remarks || remarks.length > remarksLimit) {
    throw new SyllabusError(`Enter subject remarks of 1–${remarksLimit} characters.`);
  }

  const subjectId = sampleId ?? input.subjectId ?? crypto.randomUUID();
  const subjectName = input.subjectId ? undefined : validateTitle(input.subjectName, "Subject name");
  const documentId = crypto.randomUUID();
  const createdAt = Date.now();
  const chapterRows: Chapter[] = [];
  const topicRows: Topic[] = [];
  const references = new Map<string, { chapterId: string; topicId?: string }>();

  function importedRow(section: ReviewedTopic, label: string, sourceOrder: number) {
    return {
      id: crypto.randomUUID(),
      title: validateTitle(section.title, label),
      text: section.text,
      sourcePages: section.sourcePages,
      sourceOrder,
      documentId,
      createdAt,
    };
  }

  for (const [index, section] of draft.chapters.entries()) {
    const chapter = { ...importedRow(section, "Chapter title", index), subjectId };
    chapterRows.push(chapter);
    references.set(section.key, { chapterId: chapter.id });
    for (const [topicIndex, entry] of section.topics.entries()) {
      const topic = { ...importedRow(entry, "Topic title", topicIndex), chapterId: chapter.id };
      topicRows.push(topic);
      references.set(entry.key, { chapterId: chapter.id, topicId: topic.id });
    }
  }
  const practiceRows = draft.practice.filter(({ included }) => included).map((entry): PracticeItem => {
    const reference = references.get(entry.sectionKey);
    if (!reference) throw new SyllabusError("A practice item has no matching chapter or topic.");
    const prompt = entry.prompt.trim();
    const answer = entry.answer.trim();
    if (!prompt || !answer) throw new SyllabusError("Provide a prompt and answer for each included practice item, or exclude it.");
    return {
      id: crypto.randomUUID(), subjectId, documentId, ...reference, kind: entry.kind,
      prompt, answer, sourcePages: entry.sourcePages, answerSourcePages: entry.answerSourcePages, createdAt,
    };
  });

  const db = getDatabase();
  await db.transaction("rw", [db.subjects, db.documents, db.chapters, db.topics, db.practice_items], async () => {
    if (sampleId && await db.subjects.get(sampleId)) return;

    if (subjectName !== undefined) {
      await db.subjects.add({ id: subjectId, name: subjectName, remarks, createdAt });
    } else {
      const updated = await db.subjects.update(subjectId, { remarks });
      if (!updated) throw new SyllabusError("The selected subject is no longer available.");
    }
    await db.documents.add({
      id: documentId, subjectId, fileName: draft.fileName, type: input.type, remarks, pages: draft.pages, createdAt,
    });
    await db.chapters.bulkAdd(chapterRows);
    await db.topics.bulkAdd(topicRows);
    await db.practice_items.bulkAdd(practiceRows);
  });
  return subjectId;
}
