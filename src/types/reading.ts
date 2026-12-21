export interface ReadingTarget {
  subjectId: string;
  chapterId: string;
  topicId?: string;
}

export interface PersonalNote extends ReadingTarget {
  id: string;
  body: string;
  createdAt: number;
  updatedAt: number;
}

export interface ReadingActivity extends ReadingTarget {
  id: string;
  kind: "reading";
  firstViewedAt: number;
  lastViewedAt: number;
  progress: number;
}
