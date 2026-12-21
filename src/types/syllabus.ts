import type { ImportedContent } from "./imported-material";

export interface Subject {
  id: string;
  name: string;
  remarks: string;
  createdAt: number;
}

export interface Chapter extends ImportedContent {
  id: string;
  subjectId: string;
  title: string;
  createdAt: number;
}

export interface Topic extends ImportedContent {
  id: string;
  chapterId: string;
  title: string;
  createdAt: number;
}
