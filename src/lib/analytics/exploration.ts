import type { PracticeActivity } from "../../types/practice";
import type { ReadingActivity } from "../../types/reading";
import type { Chapter, Topic } from "../../types/syllabus";

export function summarizeExploration(
  chapters: Pick<Chapter, "id" | "title">[],
  topics: Pick<Topic, "id" | "chapterId">[],
  logs: (ReadingActivity | PracticeActivity)[],
  personalNotes: number,
) {
  const byChapter = new Map(chapters.map(({ id, title }) => [id, { id, title, total: 0, explored: 0 }]));
  const topicChapters = new Map(topics.map(({ id, chapterId }) => [id, chapterId]));
  const exploredTopics = new Set<string>();
  const openedSections = new Set<string>();
  const flashcards = new Set<string>();
  let answersChecked = 0;

  for (const log of logs) {
    if (log.kind === "reading") {
      if (!byChapter.has(log.chapterId)) continue;
      if (log.topicId && topicChapters.get(log.topicId) !== log.chapterId) continue;
      openedSections.add(log.id);
      if (log.topicId) exploredTopics.add(log.topicId);
    } else if (log.itemKind === "flashcard" && log.action === "reveal") {
      flashcards.add(log.practiceItemId);
    } else if (log.itemKind === "fill-in-the-blank" && log.action === "check") {
      answersChecked++;
    }
  }

  let total = 0;
  let explored = 0;
  for (const topic of topics) {
    const chapter = byChapter.get(topic.chapterId);
    if (!chapter) continue;
    chapter.total++;
    total++;
    if (exploredTopics.has(topic.id)) {
      chapter.explored++;
      explored++;
    }
  }

  return {
    total, explored, chapters: [...byChapter.values()], openedSections: openedSections.size,
    flashcards: flashcards.size, answersChecked, personalNotes,
  };
}
