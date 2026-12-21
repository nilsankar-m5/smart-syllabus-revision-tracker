import Dexie, { type EntityTable } from "dexie";
import type { Chapter, Subject, Topic } from "../../types/syllabus";

class SyllabusDatabase extends Dexie {
  subjects!: EntityTable<Subject, "id">;
  chapters!: EntityTable<Chapter, "id">;
  topics!: EntityTable<Topic, "id">;

  constructor() {
    super("smart-syllabus-revision-tracker");
    this.version(1).stores({
      subjects: "id, createdAt",
      chapters: "id, subjectId",
      topics: "id, chapterId",
    });
  }
}

let database: SyllabusDatabase | undefined;

export function getDatabase() {
  database ??= new SyllabusDatabase();
  return database;
}
