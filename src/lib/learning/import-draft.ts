import type { ImportDraft, ReviewedChapter, ReviewedPractice, ReviewedTopic } from "../../types/imported-material";
import { buildLearning, flatten } from "./learning";
import { identify } from "./identify";
import { joinBodyLines, preprocess } from "./preprocess";
import type { Extraction, RawPage, Section } from "./types";

function reviewSection(section: Section, pages: RawPage[]): ReviewedTopic {
  return {
    key: section.id,
    title: section.number ? `${section.number} ${section.title}` : section.title,
    text: section.content.map(({ pageNumber, rawLines, text }) => {
      const page = pages[pageNumber - 1];
      return page ? joinBodyLines(rawLines.map((line) => page.lines[line - 1]), page.width) : text;
    }).join("\n\n"),
    sourcePages: section.sourcePages ?? [],
  };
}

export function buildImportDraft(raw: Extraction<RawPage>): ImportDraft {
  const { cleaned } = preprocess(raw.pages);
  const structure = identify(raw, { source: raw.source, pages: cleaned });
  const learning = buildLearning(raw, structure);
  const chapters: ReviewedChapter[] = structure.sections.map((section) => ({
    ...reviewSection(section, raw.pages),
    topics: flatten(section.children).map((topic) => reviewSection(topic, raw.pages)),
  }));

  if (structure.frontMatter.length) {
    const pages = structure.frontMatter.filter(({ lines }) => lines.length > 0);
    if (pages.length) chapters.unshift({
      key: "front-matter",
      title: "Front matter",
      text: pages.map(({ lines }) => lines.map(({ text }) => text).join("\n")).join("\n\n"),
      sourcePages: pages.map(({ pageNumber }) => pageNumber),
      topics: [],
    });
  }

  const practice: ReviewedPractice[] = [];
  for (const [kind, items] of [
    ["flashcard", learning.practice.flashcards],
    ["fill-in-the-blank", learning.practice.fillInTheBlanks],
  ] as const) {
    for (const item of items) {
      if (!item.source) continue;
      practice.push({
        key: `${kind}-${practice.length + 1}`,
        sectionKey: item.source.topicId,
        kind,
        prompt: item.prompt,
        answer: item.answer,
        sourcePages: item.source.pages,
        answerSourcePages: item.source.pages,
        included: true,
        flags: [],
      });
    }
  }
  for (const question of learning.existingQuestions) {
    const answer = question.answer ?? question.inlineSolution;
    practice.push({
      key: question.id,
      sectionKey: question.source.topicId,
      kind: "source-question",
      prompt: question.text,
      answer: answer?.text ?? "",
      sourcePages: question.source.pages,
      answerSourcePages: answer?.source.pages ?? [],
      included: Boolean(answer) && question.flags.length === 0,
      flags: question.flags,
    });
  }

  const notices = [
    ...(structure.sections.some(({ type }) => type === "unclassified")
      ? ["Some text had no confident heading. Review its placement before saving."]
      : []),
    ...structure.flags.map(({ reason, lines }) => `Page ${lines[0].pageNumber}. ${reason}`),
    ...learning.review.flatMap((entry) => {
      if (entry.type === "question_review") return [];
      const page = entry.source?.pages[0];
      const flag = entry.message ?? (entry.flags ?? [entry.type])
        .map((value) => value.replaceAll("_", " ")).join(", ");
      return [page ? `Page ${page}. ${flag}` : flag];
    }),
    ...raw.pages.filter(({ text }) => !text.trim()).map(({ pageNumber }) => `Page ${pageNumber} has no selectable text.`),
  ];

  return {
    fileName: raw.source,
    pages: raw.pages.map(({ pageNumber, pageLabel }) => ({ pageNumber, pageLabel })),
    chapters,
    practice,
    notices: [...new Set(notices)],
  };
}
