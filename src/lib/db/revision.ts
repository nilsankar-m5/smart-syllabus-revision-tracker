import type { FlashcardSchedule, ManualSession } from "../../types/revision";
import { localDate, parseCalendarDate } from "../revision/dates";
import { scheduleRecall, type RecallRating } from "../revision/sm2";
import { getDatabase } from "./database";
import { SyllabusError } from "./syllabus-input";

export const flashcardScheduleId = (practiceItemId: string) => `flashcard:${practiceItemId}`;

export function readSchedule(practiceItemId: string) {
  return getDatabase().revision_schedules.get(flashcardScheduleId(practiceItemId));
}

export function rateFlashcard(practiceItemId: string, quality: RecallRating) {
  const db = getDatabase();
  const reviewedOn = localDate();
  const id = flashcardScheduleId(practiceItemId);
  return db.transaction("rw", [db.practice_items, db.revision_schedules], async () => {
    const item = await db.practice_items.get(practiceItemId);
    if (item?.kind !== "flashcard") throw new SyllabusError("This flashcard is no longer available.");
    const current = await db.revision_schedules.get(id);
    const next: FlashcardSchedule = {
      ...scheduleRecall(current?.kind === "flashcard" ? current : undefined, quality, reviewedOn),
      id, kind: "flashcard", practiceItemId, quality, reviewedOn,
      subjectId: item.subjectId, chapterId: item.chapterId, topicId: item.topicId,
    };
    await db.revision_schedules.put(next);
  });
}

function validateSessionDate(date: string) {
  if (!parseCalendarDate(date) || date === "9999-12-31" || date.startsWith("0000")) {
    throw new SyllabusError("Choose a valid calendar date.");
  }
}

export function createRevisionSession(subjectId: string, chapterId: string | undefined, date: string, durationMinutes?: number) {
  validateSessionDate(date);
  if (durationMinutes !== undefined && (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 1440)) {
    throw new SyllabusError("Enter a duration between 1 and 1,440 minutes.");
  }
  const db = getDatabase();
  return db.transaction("rw", [db.subjects, db.chapters, db.revision_schedules], async () => {
    if (!await db.subjects.get(subjectId)) throw new SyllabusError("Choose an available subject.");
    if (chapterId && (await db.chapters.get(chapterId))?.subjectId !== subjectId) {
      throw new SyllabusError("Choose a chapter in the selected subject.");
    }
    const now = Date.now();
    const record: ManualSession = {
      id: crypto.randomUUID(), kind: "manual", subjectId, chapterId, date, durationMinutes, createdAt: now, updatedAt: now, sequence: 0,
    };
    await db.revision_schedules.add(record);
  });
}

export function rescheduleRevisionSession(id: string, date: string) {
  validateSessionDate(date);
  const db = getDatabase();
  return db.transaction("rw", db.revision_schedules, async () => {
    const session = await db.revision_schedules.get(id);
    if (session?.kind !== "manual") throw new SyllabusError("This session is no longer available.");
    await db.revision_schedules.put({ ...session, date, updatedAt: Date.now(), sequence: session.sequence + 1 });
  });
}

export function deleteRevisionSession(id: string) {
  const db = getDatabase();
  return db.transaction("rw", db.revision_schedules, async () => {
    if ((await db.revision_schedules.get(id))?.kind === "manual") await db.revision_schedules.delete(id);
  });
}

export function readRevisionPlans() {
  const db = getDatabase();
  return db.transaction("r", [db.subjects, db.chapters, db.practice_items, db.revision_schedules], async () => {
    const plans = await db.revision_schedules.orderBy("date").toArray();
    const subjects = new Map((await db.subjects.toArray()).map((subject) => [subject.id, subject.name]));
    const chapters = new Map((await db.chapters.toArray()).map((chapter) => [chapter.id, chapter.title]));
    const cardIds = plans.flatMap((plan) => plan.kind === "flashcard" ? [plan.practiceItemId] : []);
    const cards = new Map((await db.practice_items.bulkGet(cardIds)).flatMap((item) => item ? [[item.id, item.prompt] as const] : []));
    return {
      sessions: plans.flatMap((plan) => plan.kind === "manual" ? [{
        ...plan, subject: subjects.get(plan.subjectId) ?? "Subject", chapter: plan.chapterId ? chapters.get(plan.chapterId) : undefined,
      }] : []),
      recommendations: plans.flatMap((plan) => {
        if (plan.kind !== "flashcard") return [];
        const prompt = cards.get(plan.practiceItemId);
        return prompt ? [{ ...plan, prompt, subject: subjects.get(plan.subjectId), chapter: chapters.get(plan.chapterId) }] : [];
      }),
    };
  });
}
