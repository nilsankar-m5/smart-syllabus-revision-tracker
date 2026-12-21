import type { RecallRating, SM2State } from "../lib/revision/sm2";

export interface ManualSession {
  id: string;
  kind: "manual";
  subjectId: string;
  chapterId?: string;
  date: string;
  durationMinutes?: number;
  createdAt: number;
  updatedAt: number;
  sequence: number;
}

export interface FlashcardSchedule extends SM2State {
  id: string;
  kind: "flashcard";
  practiceItemId: string;
  subjectId: string;
  chapterId: string;
  topicId?: string;
  date: string;
  reviewedOn: string;
  quality: RecallRating;
}
