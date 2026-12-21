export interface TextRun {
  str: string;
  transform: number[];
  width: number;
  height: number;
  fontName: string;
}

export interface Line {
  text: string;
  x: number;
  y: number;
  right: number;
  size: number;
  font: string;
  firstFont: string;
  wideGap: boolean;
}

export interface RawPage {
  pageNumber: number;
  pageLabel: string | null;
  width: number;
  height: number;
  rotation: number;
  text: string;
  lines: Line[];
  items: TextRun[];
}

export interface CleanPage {
  pageNumber: number;
  pageLabel: string | null;
  text: string;
  removed: { type: string; text: string; x: number; y: number }[];
}

export interface Extraction<Page> {
  source: string;
  pages: Page[];
}

export interface Location {
  pageNumber: number;
  rawLine: number;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  font: string;
}

export interface Section {
  id: string;
  type: string;
  title: string;
  number?: string | null;
  heading: Location[];
  content: { pageNumber: number; rawLines: number[]; text: string }[];
  children: Section[];
  contentMarkers?: (Location & { type: string })[];
  sourcePages?: number[];
  pageStart?: number;
  pageEnd?: number;
}

export interface Evidence {
  topicId: string;
  topic: string;
  pages: number[];
  evidence: { pageNumber: number; rawLines: number[]; rawItems: number[] }[];
}

export interface Definition {
  id?: string;
  term: string;
  definition: string;
  hasNamedAlias?: boolean;
  kind?: string;
  source?: Evidence;
}

export interface SourceAnswer {
  text: string;
  source: Evidence;
}

export interface SourceQuestion {
  number: number | null;
  family: string;
  text: string;
  hints: string[];
  source: Evidence;
  scope?: string;
  embeddedStatus?: string;
  inlineSolution?: SourceAnswer;
  context?: string;
}

export interface ReviewFlag {
  type: string;
  source?: Evidence;
  flags?: string[];
  message?: string;
  definitionId?: string;
  questionId?: string;
  text?: string;
  key?: string;
  entries?: SourceAnswer[];
}
