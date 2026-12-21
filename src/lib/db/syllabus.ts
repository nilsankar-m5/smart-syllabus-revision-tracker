import { getDatabase } from "./database";
import { SyllabusError, validateSubject, validateTitle } from "./syllabus-input";

function newRecord() {
  return { id: crypto.randomUUID(), createdAt: Date.now() };
}

export function creationOrder(
  a: { createdAt: number; id: string; sourceOrder?: number },
  b: { createdAt: number; id: string; sourceOrder?: number },
) {
  return a.createdAt - b.createdAt || (a.sourceOrder ?? 0) - (b.sourceOrder ?? 0) || a.id.localeCompare(b.id);
}

export function listSubjects() {
  const db = getDatabase();
  return db.transaction("r", [db.subjects, db.chapters], async () => {
    const subjects = await db.subjects.orderBy("createdAt").toArray();
    const counts = new Map<string, number>();
    await db.chapters.orderBy("subjectId").eachKey((id) => {
      const subjectId = String(id);
      counts.set(subjectId, (counts.get(subjectId) ?? 0) + 1);
    });

    return subjects.map((subject) => ({
      ...subject,
      chapterCount: counts.get(subject.id) ?? 0,
    }));
  });
}

export function readSubject(id: string) {
  const db = getDatabase();
  return db.transaction("r", [db.subjects, db.chapters, db.topics, db.documents], async () => {
    const subject = await db.subjects.get(id);
    if (!subject) return null;

    const chapters = await db.chapters.where("subjectId").equals(id).toArray();
    const topics = await db.topics.where("chapterId").anyOf(chapters.map(({ id }) => id)).toArray();
    const topicsByChapter = new Map<string, typeof topics>();

    for (const topic of topics.sort(creationOrder)) {
      const existing = topicsByChapter.get(topic.chapterId);
      if (existing) existing.push(topic);
      else topicsByChapter.set(topic.chapterId, [topic]);
    }

    return {
      subject,
      documents: await db.documents.where("subjectId").equals(id).toArray(),
      chapters: chapters.sort(creationOrder).map((chapter) => ({
        ...chapter,
        topics: topicsByChapter.get(chapter.id) ?? [],
      })),
    };
  });
}

export function createSubject(name: string, remarks: string) {
  return getDatabase().subjects.add({ ...newRecord(), ...validateSubject(name, remarks) });
}

export async function updateSubject(id: string, name: string, remarks: string) {
  const updated = await getDatabase().subjects.update(id, validateSubject(name, remarks));
  if (!updated) throw new SyllabusError("This subject is no longer available.");
}

export function deleteSubject(id: string) {
  const db = getDatabase();
  return db.transaction("rw", [db.subjects, db.chapters, db.topics, db.documents, db.practice_items, db.notes, db.learning_logs, db.revision_schedules], async () => {
    const chapters = db.chapters.where("subjectId").equals(id);
    const chapterIds = await chapters.primaryKeys();
    await db.topics.where("chapterId").anyOf(chapterIds).delete();
    await chapters.delete();
    await db.practice_items.where("subjectId").equals(id).delete();
    await db.documents.where("subjectId").equals(id).delete();
    await db.notes.where("subjectId").equals(id).delete();
    await db.learning_logs.where("subjectId").equals(id).delete();
    await db.revision_schedules.where("subjectId").equals(id).delete();
    await db.subjects.delete(id);
  });
}

export function createChapter(subjectId: string, title: string) {
  const db = getDatabase();
  const chapter = { ...newRecord(), subjectId, title: validateTitle(title, "Unit title") };

  return db.transaction("rw", [db.subjects, db.chapters], async () => {
    if (!await db.subjects.get(subjectId)) throw new SyllabusError("This subject is no longer available.");
    return db.chapters.add(chapter);
  });
}

export async function updateChapter(id: string, title: string) {
  const updated = await getDatabase().chapters.update(id, { title: validateTitle(title, "Unit title") });
  if (!updated) throw new SyllabusError("This unit is no longer available.");
}

export function deleteChapter(id: string) {
  const db = getDatabase();
  return db.transaction("rw", [db.chapters, db.topics, db.practice_items, db.notes, db.learning_logs, db.revision_schedules], async () => {
    await db.topics.where("chapterId").equals(id).delete();
    await db.practice_items.where("chapterId").equals(id).delete();
    await db.notes.where("chapterId").equals(id).delete();
    await db.learning_logs.where("chapterId").equals(id).delete();
    await db.revision_schedules.where("chapterId").equals(id).delete();
    await db.chapters.delete(id);
  });
}

export function createTopic(chapterId: string, title: string) {
  const db = getDatabase();
  const topic = { ...newRecord(), chapterId, title: validateTitle(title, "Topic title") };

  return db.transaction("rw", [db.chapters, db.topics], async () => {
    if (!await db.chapters.get(chapterId)) throw new SyllabusError("This unit is no longer available.");
    return db.topics.add(topic);
  });
}

export async function updateTopic(id: string, title: string) {
  const updated = await getDatabase().topics.update(id, { title: validateTitle(title, "Topic title") });
  if (!updated) throw new SyllabusError("This topic is no longer available.");
}

export function deleteTopic(id: string) {
  const db = getDatabase();
  return db.transaction("rw", [db.topics, db.practice_items, db.notes, db.learning_logs, db.revision_schedules], async () => {
    await db.practice_items.where("topicId").equals(id).delete();
    await db.notes.where("topicId").equals(id).delete();
    await db.learning_logs.where("topicId").equals(id).delete();
    await db.revision_schedules.where("topicId").equals(id).delete();
    await db.topics.delete(id);
  });
}
