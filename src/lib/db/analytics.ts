import { summarizeExploration } from "../analytics/exploration";
import { getDatabase } from "./database";
import { creationOrder } from "./syllabus";

export function readAnalytics(subjectId: string) {
  const db = getDatabase();
  return db.transaction("r", [db.chapters, db.topics, db.learning_logs, db.notes], async () => {
    const chapters = await db.chapters.where("subjectId").equals(subjectId).toArray();
    const [topics, logs, notes] = await Promise.all([
      db.topics.where("chapterId").anyOf(chapters.map(({ id }) => id)).toArray(),
      db.learning_logs.where("subjectId").equals(subjectId).toArray(),
      db.notes.where("subjectId").equals(subjectId).count(),
    ]);
    return summarizeExploration(chapters.sort(creationOrder), topics, logs, notes);
  });
}
