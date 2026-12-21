import type { PracticeKind } from "../../types/imported-material";
import type { PracticeActivity } from "../../types/practice";
import { getDatabase } from "./database";
import { creationOrder } from "./syllabus";
import { flashcardScheduleId } from "./revision";
import { SyllabusError } from "./syllabus-input";

export function practiceChapters(subjectId: string) {
  return getDatabase().chapters.where("subjectId").equals(subjectId).toArray().then((chapters) => chapters.sort(creationOrder));
}

export function listPractice(subjectId: string, chapterId?: string) {
  const db = getDatabase();
  return db.transaction("r", [db.practice_items, db.documents], async () => {
    const items = await db.practice_items.where(chapterId ? "chapterId" : "subjectId").equals(chapterId ?? subjectId)
      .filter((item) => item.subjectId === subjectId).toArray();
    const ids = [...new Set(items.flatMap(({ documentId }) => documentId ? [documentId] : []))];
    const documents = await db.documents.bulkGet(ids);
    const byId = new Map(documents.flatMap((document) => document ? [[document.id, document] as const] : []));
    return items.sort(creationOrder).map((item) => ({
      item, document: item.documentId ? byId.get(item.documentId) : undefined,
    }));
  });
}

function validatePracticeText(prompt: string, answer: string) {
  const values = { prompt: prompt.trim(), answer: answer.trim() };
  if (!values.prompt || !values.answer) throw new SyllabusError("Enter a prompt and an answer.");
  return values;
}

export function createPractice(subjectId: string, chapterId: string, kind: Exclude<PracticeKind, "source-question">, prompt: string, answer: string) {
  const values = validatePracticeText(prompt, answer);
  const db = getDatabase();
  return db.transaction("rw", [db.chapters, db.practice_items], async () => {
    const chapter = await db.chapters.get(chapterId);
    if (chapter?.subjectId !== subjectId) throw new SyllabusError("Choose a chapter in the selected subject.");
    return db.practice_items.add({
      ...values, id: crypto.randomUUID(), subjectId, chapterId, kind, sourcePages: [], answerSourcePages: [], createdAt: Date.now(),
    });
  });
}

export async function editPractice(id: string, prompt: string, answer: string) {
  const updated = await getDatabase().practice_items.update(id, validatePracticeText(prompt, answer));
  if (!updated) throw new SyllabusError("This practice item is no longer available.");
}

export function deletePractice(id: string) {
  const db = getDatabase();
  return db.transaction("rw", [db.practice_items, db.learning_logs, db.revision_schedules], async () => {
    await db.learning_logs.where("practiceItemId").equals(id).delete();
    await db.revision_schedules.delete(flashcardScheduleId(id));
    await db.practice_items.delete(id);
  });
}

export function recordPractice(id: string, action: PracticeActivity["action"]) {
  const db = getDatabase();
  return db.transaction("rw", [db.practice_items, db.learning_logs], async () => {
    const item = await db.practice_items.get(id);
    if (!item) throw new SyllabusError("This practice item is no longer available.");
    const activity: PracticeActivity = {
      id: crypto.randomUUID(), kind: "practice", practiceItemId: item.id, subjectId: item.subjectId,
      chapterId: item.chapterId, topicId: item.topicId, itemKind: item.kind, action, occurredAt: Date.now(),
    };
    await db.learning_logs.add(activity);
  });
}
