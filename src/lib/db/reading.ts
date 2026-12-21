import type { ReadingActivity, ReadingTarget } from "../../types/reading";
import { getDatabase } from "./database";
import { creationOrder } from "./syllabus";
import { SyllabusError } from "./syllabus-input";

export const noteLimit = 10_000;

export function chapterHref({ subjectId, chapterId, topicId }: ReadingTarget) {
  const path = `/subjects/${encodeURIComponent(subjectId)}/chapters/${encodeURIComponent(chapterId)}`;
  return topicId ? `${path}?topic=${encodeURIComponent(topicId)}` : path;
}

function readingKey({ chapterId, topicId }: ReadingTarget) {
  return `reading:${chapterId}:${topicId ?? ""}`;
}

async function lookupTarget(db: ReturnType<typeof getDatabase>, target: ReadingTarget) {
  const chapter = await db.chapters.get(target.chapterId);
  if (chapter?.subjectId !== target.subjectId) return null;
  if (!target.topicId) return chapter;
  const topic = await db.topics.get(target.topicId);
  return topic?.chapterId === chapter.id ? topic : null;
}

export function readChapter(subjectId: string, chapterId: string) {
  const db = getDatabase();
  return db.transaction("r", [db.subjects, db.chapters, db.topics, db.documents], async () => {
    const [subject, chapter] = await Promise.all([db.subjects.get(subjectId), db.chapters.get(chapterId)]);
    if (!subject || chapter?.subjectId !== subject.id) return null;
    const topics = (await db.topics.where("chapterId").equals(chapter.id).toArray()).sort(creationOrder);
    const document = chapter.documentId ? await db.documents.get(chapter.documentId) : undefined;
    return { subject, chapter, topics, document };
  });
}

export function startReading(target: ReadingTarget) {
  const db = getDatabase();
  return db.transaction("rw", [db.chapters, db.topics, db.learning_logs], async () => {
    const record = await lookupTarget(db, target);
    if (!record?.text?.trim()) throw new SyllabusError("This reading material is no longer available.");
    const id = readingKey(target);
    const existing = await db.learning_logs.get(id);
    const previous = existing?.kind === "reading" ? existing : undefined;
    const now = Date.now();
    const activity: ReadingActivity = {
      ...target, id, kind: "reading", firstViewedAt: previous?.firstViewedAt ?? now,
      lastViewedAt: now, progress: previous?.progress ?? 0,
    };
    await db.learning_logs.put(activity);
    return previous?.progress ?? 0;
  });
}

export async function saveReadingProgress(target: ReadingTarget, progress: number) {
  if (!Number.isFinite(progress)) return;
  await getDatabase().learning_logs.update(readingKey(target), (activity) => {
    if (activity.kind === "reading") activity.progress = Math.min(1, Math.max(0, progress));
  });
}

export function latestReading() {
  const db = getDatabase();
  return db.transaction("r", [db.learning_logs, db.subjects, db.chapters, db.topics], async () => {
    const activity = await db.learning_logs.orderBy("lastViewedAt").last();
    if (activity?.kind !== "reading") return null;
    const item = await lookupTarget(db, activity);
    const subject = await db.subjects.get(activity.subjectId);
    if (!subject || !item) return null;
    return { href: chapterHref(activity), subject: subject.name, title: item.title };
  });
}

export function listNotes(target: ReadingTarget) {
  return getDatabase().notes.where("chapterId").equals(target.chapterId)
    .filter((note) => note.subjectId === target.subjectId && note.topicId === target.topicId)
    .reverse().sortBy("createdAt");
}

function validateNote(body: string) {
  const text = body.trim();
  if (!text) throw new SyllabusError("Write a note before saving.");
  if (text.length > noteLimit) throw new SyllabusError(`Notes must be ${noteLimit.toLocaleString()} characters or fewer.`);
  return text;
}

export function createNote(target: ReadingTarget, body: string) {
  const db = getDatabase();
  return db.transaction("rw", [db.chapters, db.topics, db.notes], async () => {
    if (!await lookupTarget(db, target)) throw new SyllabusError("This reading section is no longer available.");
    const now = Date.now();
    await db.notes.add({ ...target, id: crypto.randomUUID(), body: validateNote(body), createdAt: now, updatedAt: now });
  });
}

export async function updateNote(id: string, body: string) {
  const updated = await getDatabase().notes.update(id, { body: validateNote(body), updatedAt: Date.now() });
  if (!updated) throw new SyllabusError("This note is no longer available.");
}

export function deleteNote(id: string) {
  return getDatabase().notes.delete(id);
}
