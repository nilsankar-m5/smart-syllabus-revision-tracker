import Dexie, { type EntityTable } from "dexie";
import type { Chapter, Subject, Topic } from "../../types/syllabus";
import type { PracticeItem, StudyDocument } from "../../types/imported-material";

class SyllabusDatabase extends Dexie {
  subjects!: EntityTable<Subject, "id">;
  chapters!: EntityTable<Chapter, "id">;
  topics!: EntityTable<Topic, "id">;
  documents!: EntityTable<StudyDocument, "id">;
  practice_items!: EntityTable<PracticeItem, "id">;

  constructor() {
    super("smart-syllabus-revision-tracker");
    this.version(1).stores({
      subjects: "id, createdAt",
      chapters: "id, subjectId",
      topics: "id, chapterId",
    });
    this.version(2).stores({
      documents: "id, subjectId",
      practice_items: "id, subjectId, chapterId, topicId",
    });
  }
}

let database: SyllabusDatabase | undefined;

export function getDatabase() {
  database ??= new SyllabusDatabase();
  return database;
}
