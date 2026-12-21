export type DocumentType = "syllabus" | "study-notes";
export type PracticeKind = "flashcard" | "fill-in-the-blank" | "source-question";

export interface PageReference {
  pageNumber: number;
  pageLabel: string | null;
}

export interface ImportedContent {
  documentId?: string;
  text?: string;
  sourcePages?: number[];
  sourceOrder?: number;
}

export interface StudyDocument {
  id: string;
  subjectId: string;
  fileName: string;
  type: DocumentType;
  remarks: string;
  pages: PageReference[];
  createdAt: number;
}

export interface PracticeItem {
  id: string;
  subjectId: string;
  documentId?: string;
  chapterId: string;
  topicId?: string;
  kind: PracticeKind;
  prompt: string;
  answer: string;
  sourcePages: number[];
  answerSourcePages: number[];
  createdAt: number;
}

export interface ReviewedTopic {
  key: string;
  title: string;
  text: string;
  sourcePages: number[];
}

export interface ReviewedChapter extends ReviewedTopic {
  topics: ReviewedTopic[];
}

export interface ReviewedPractice {
  key: string;
  sectionKey: string;
  kind: PracticeKind;
  prompt: string;
  answer: string;
  sourcePages: number[];
  answerSourcePages: number[];
  included: boolean;
  flags: string[];
}

export interface ImportDraft {
  fileName: string;
  pages: PageReference[];
  chapters: ReviewedChapter[];
  practice: ReviewedPractice[];
  notices: string[];
}
