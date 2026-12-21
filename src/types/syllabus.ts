export interface Subject {
  id: string;
  name: string;
  remarks: string;
  createdAt: number;
}

export interface Chapter {
  id: string;
  subjectId: string;
  title: string;
  createdAt: number;
}

export interface Topic {
  id: string;
  chapterId: string;
  title: string;
  createdAt: number;
}
