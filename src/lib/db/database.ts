import Dexie, { type EntityTable, type Table } from "dexie";
import type { Chapter, Subject, Topic } from "../../types/syllabus";
import type { PracticeItem, StudyDocument } from "../../types/imported-material";
import type { PersonalNote, ReadingActivity } from "../../types/reading";
import type { PracticeActivity } from "../../types/practice";
import type { FlashcardSchedule, ManualSession } from "../../types/revision";

interface StudySetting {
  id: "built-in-sample-initialized";
}

class SyllabusDatabase extends Dexie {
  subjects!: EntityTable<Subject, "id">;
  chapters!: EntityTable<Chapter, "id">;
  topics!: EntityTable<Topic, "id">;
  documents!: EntityTable<StudyDocument, "id">;
  practice_items!: EntityTable<PracticeItem, "id">;
  notes!: EntityTable<PersonalNote, "id">;
  learning_logs!: EntityTable<ReadingActivity | PracticeActivity, "id">;
  revision_schedules!: Table<ManualSession | FlashcardSchedule, string>;
  settings!: EntityTable<StudySetting, "id">;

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
    this.version(3).stores({
      notes: "id, subjectId, chapterId, topicId",
      learning_logs: "id, subjectId, chapterId, topicId, lastViewedAt",
    });
    this.version(4).stores({
      learning_logs: "id, subjectId, chapterId, topicId, lastViewedAt, practiceItemId",
    });
    this.version(5).stores({
      revision_schedules: "id, subjectId, chapterId, topicId, date",
    });
    this.version(6).stores({ settings: "id" });
  }
}

let database: SyllabusDatabase | undefined;

export function getDatabase() {
  database ??= new SyllabusDatabase();
  return database;
}
