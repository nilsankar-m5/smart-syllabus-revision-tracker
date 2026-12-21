import { expect, it } from "vitest";
import { summarizeExploration } from "../../src/lib/analytics/exploration";
import type { ReadingActivity } from "../../src/types/reading";

it("counts current topics once and keeps chapter overviews separate", () => {
  const reading: ReadingActivity = {
    id: "visit", kind: "reading", subjectId: "subject", chapterId: "chapter", topicId: "topic",
    firstViewedAt: 1, lastViewedAt: 2, progress: 0,
  };
  const summary = summarizeExploration(
    [{ id: "chapter", title: "Chapter A" }, { id: "empty", title: "Empty chapter" }],
    [{ id: "topic", chapterId: "chapter" }, { id: "unvisited", chapterId: "chapter" }],
    [reading, reading, { ...reading, id: "overview", topicId: undefined },
      { ...reading, id: "old", topicId: "removed-topic" }],
    2,
  );
  expect(summary).toMatchObject({
    total: 2, explored: 1, openedSections: 2, personalNotes: 2,
    chapters: [{ total: 2, explored: 1 }, { total: 0, explored: 0 }],
  });
});
