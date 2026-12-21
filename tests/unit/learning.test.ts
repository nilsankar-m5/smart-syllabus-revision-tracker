import { expect, it } from "vitest";
import { buildImportDraft } from "../../src/lib/learning/import-draft";
import { identify } from "../../src/lib/learning/identify";
import { buildLearning, definitionPair, makePractice, readNumbered } from "../../src/lib/learning/learning";
import { preprocess } from "../../src/lib/learning/preprocess";
import type { Line, RawPage, ReviewFlag, Section } from "../../src/lib/learning/types";

function line(text: string, y: number, size = 12): Line {
  return { text, x: 10, y, size, right: 400, font: "font", firstFont: "font", wideGap: false };
}

function page(pageNumber: number, lines: Line[]): RawPage {
  return {
    pageNumber, pageLabel: null, width: 600, height: 800, rotation: 0, items: [],
    text: lines.map(({ text }) => text).join("\n"), lines,
  };
}

it("recognizes explicit definitions while declining narrative and incomplete sentences", () => {
  expect(definitionPair("Aperture may be defined as the opening through which light passes.")).toEqual({
    term: "Aperture", definition: "the opening through which light passes.",
  });
  expect(definitionPair("Irrigation means supplying water to crops by artificial methods.")?.term).toBe("Irrigation");
  expect(definitionPair("It is a device that measures distance.")).toBeNull();
  expect(definitionPair("Focal length refers to the distance from")).toBeNull();
  expect(definitionPair("The following is an account of the experiment.")).toBeNull();
});

it("preserves numbered continuations and decimal text", () => {
  const rows = ["1 What changes?", "2.75 units are recorded.", "Answer 2: Explain the result.", "(Source: appendix)"]
    .map((text, i) => ({ text, pageNumber: 3, rawLine: i + 1 }));
  expect(readNumbered(rows).map(({ number, text }) => [number, text])).toEqual([
    [1, "What changes? 2.75 units are recorded."], [2, "Explain the result."],
  ]);
});

it("retains glossary geometry, source answer matching and unresolved reference flags", () => {
  const glyphs: [number, number, string][] = [
    [75, 36, "A movable cover that controls exposure."],
    [10, 38, "Shutter"], [65, 38, "-"],
    [12, 70, "Focal length"], [65, 72, "-"],
    [75, 72, "The distance to the focal plane."],
  ];
  const sourcePage = page(1, [line("First", 38), line("Second", 72)]);
  sourcePage.height = 200;
  sourcePage.items = glyphs.map(([x, y, str]) => ({
    str, transform: [1, 0, 0, 1, x, 200 - y], width: 10, height: 12, fontName: "font",
  }));
  const raw = { source: "fixture.pdf", pages: [sourcePage] };
  const node = (id: string, type: string, title: string, text: string): Section => ({
    id, type, title, heading: [], children: [],
    content: [{ pageNumber: 1, rawLines: text.split("\n").map((_, index) => index + 1), text }],
  });
  const structure = identify(raw, { ...raw, pages: preprocess(raw.pages).cleaned });
  structure.sections = [
    node("1", "glossary", "Glossary", "First\nSecond"),
    node("2", "assessment", "Self-Assessment Questions – 1", "1 What controls exposure?"),
    node("3", "assessment", "Terminal Questions", "1 Describe the focal plane."),
    node("4", "answer_subsection", "Self-Assessment Questions", "1. Shutter"),
    node("5", "answer_subsection", "Terminal Questions", "Answer 1: The surface where an image forms. Refer 8.2"),
  ];
  const result = buildLearning(raw, structure);
  expect(result.definitions.map(({ term }) => term)).toEqual(["Shutter", "Focal length"]);
  expect(result.definitions[0].source?.evidence[0].rawItems).toEqual([1, 2, 3]);
  expect(result.existingQuestions[0].answer?.text).toBe("Shutter");
  expect(result.existingQuestions[1].flags).toEqual(["unresolved_answer_reference"]);
});

it("deduplicates and excludes ambiguous, self-revealing and alias practice", () => {
  const alias = definitionPair("Image plane is known as the focal surface; that is, the surface where the image forms.");
  expect(alias).not.toBeNull();
  if (!alias) throw new Error("Expected a named alias");
  const review: ReviewFlag[] = [];
  const definition = "An opening through which light passes.";
  const practice = makePractice([
    { term: "Aperture", definition }, { term: "aperture", definition },
    { term: "Filter", definition: "A component that removes some wavelengths." },
    { term: "Filters", definition: "A layer that selectively transmits radiation." },
    { term: "Mirror", definition: "A mirror is a reflective surface." },
    { term: "Film", definition: "A sheet with a light-sensitive coating." },
    { term: "Plate", definition: "A sheet with a light-sensitive coating." },
    alias,
  ], review);
  expect(practice.flashcards.map(({ prompt }) => prompt)).toEqual(["Define Aperture.", "Define Image plane."]);
  expect(practice.fillInTheBlanks.map(({ answer }) => answer)).toEqual(["Aperture"]);
  expect(review.flatMap(({ flags }) => flags)).toContain("named_alias_in_definition");
  expect(review.flatMap(({ flags }) => flags)).toContain("multiple_definition_wordings");
});

it("handles numbered headings and removes recurring margins without losing source pages", () => {
  const pages = [1, 2, 3].map((n) => page(n, [
    line("Recurring header", 15),
    line(`${n}. Astronomy`, 100, 20),
    line(`${n}.1 Observations`, 125, 16),
    line("Parallax means the apparent shift in an object relative to its background.", 150),
  ]));
  const draft = buildImportDraft({ source: "astronomy.pdf", pages });
  expect(draft.chapters).toHaveLength(3);
  expect(draft.chapters[0].topics[0].title).toBe("1.1 Observations");
  expect(draft.chapters.map(({ sourcePages }) => sourcePages)).toEqual([[1], [2], [3]]);
  expect(draft.chapters.flatMap(({ topics }) => topics).every(({ text }) => !text.includes("Recurring header"))).toBe(true);
  expect(draft.practice.map(({ kind }) => kind)).toEqual(["flashcard", "fill-in-the-blank"]);
});
