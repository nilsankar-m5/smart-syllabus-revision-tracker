import type { CleanPage, Extraction, Line, Location, RawPage, Section } from "./types";

type Row = Line & { candidate: string; pageNumber: number; lineNumber: number };
type SourcePage = ReturnType<typeof sourceRows>[number];
type Heading = { number: string | null; title: string; type: string };

function explicitHeading(text: string): Heading | null {
  const match = text.match(/^(chapter|unit|topic)\s+\d+(?:\.\d+)*\s*[:–—-]\s*(\p{L}.{0,144})$/iu);
  if (!match || /[?!=]$/u.test(text)) return null;
  return {
    number: null,
    title: text,
    type: /^topic$/iu.test(match[1]) ? "explicit_topic" : "chapter",
  };
}

const normalize = (text: string) => text.normalize('NFKC').replace(/\s+/gu, ' ').trim();
const tocTitle = /^(?:table of )?contents$/iu;
const unitTitle = /^unit\s*[:–—-]?\s*(\d+)(?:\s*[-–—:]\s*(.+))?$/iu;

function classify(title: string) {
  if (/^(?:(?:learning|unit|lesson)\s+)?objectives?$/iu.test(title)) return 'learning_objectives';
  if (/^(?:unit\s+)?summary$/iu.test(title)) return 'summary';
  if (/^glossary(?: of .+)?$/iu.test(title)) return 'glossary';
  if (/^(?:self[- ]assessment|terminal|review|practice|assessment|discussion) questions\b/iu.test(title)) return 'assessment';
  if (/^(?:answers\b|answer key\b|solutions$)/iu.test(title)) return 'answers';
  if (/^case stud(?:y|ies)\b/iu.test(title)) return 'case_study';
  if (/^(?:references|bibliography|further reading)$/iu.test(title)) return 'references';
  return 'topic';
}

function sourceRows(raw: Extraction<RawPage>, cleaned: Extraction<CleanPage>) {
  return raw.pages.map((page, index) => {
    const clean = cleaned.pages[index];
    if (clean?.pageNumber !== page.pageNumber) throw new Error('Raw and cleaned page numbers differ.');
    const removed = new Set(clean.removed.map(({ x, y }) => x + ':' + y));
    return {
      pageNumber: page.pageNumber, width: page.width, height: page.height, margin: clean.removed,
      rows: page.lines.flatMap((line, n) => {
        const text = normalize(line.text);
        return !text || removed.has(line.x + ':' + line.y) ? [] : [{
          ...line, candidate: text, pageNumber: page.pageNumber, lineNumber: n + 1,
        }];
      }),
    };
  });
}

function estimateBodySize(rows: Row[]) {
  const counts = new Map<number, number>();
  for (const { size, candidate } of rows) {
    if (candidate.length < 45 || !size) continue;
    const key = Math.round(size * 4) / 4;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 12;
}

function heading(row: Row, previous: Row | undefined, bodySize: number, width: number, height: number): Heading | null {
  const { candidate: text, size, x, y, font, wideGap } = row;
  const explicit = explicitHeading(text);
  if (explicit && !wideGap && x <= width * 0.23) return explicit;
  const numbered = text.match(/^(\d+(?:\.\d+)*)(?:\.)?\s+(\p{L}.*)$/u);
  const title = numbered?.[2] ?? text;
  const number = numbered?.[1] ?? null;
  const type = classify(title);
  if ((!number && type === 'topic') || wideGap || x > width * 0.23 || size < bodySize * 1.12
      || title.length > 145 || /[?!=]$/u.test(title) || !font) return null;
  const separated = !previous || y - previous.y >= bodySize * 1.45;
  if (!separated) return null;
  if (number && !number.includes('.') && y > height * 0.24 && size < bodySize * 1.45) return null;
  return { number, title, type };
}

function continuation(first: Row, row: Row | undefined, bodySize: number, width: number) {
  return row && !explicitHeading(row.candidate) && row.pageNumber === first.pageNumber
    && row.font === first.font && Math.abs(row.size - first.size) < 0.3
    && row.y - first.y >= first.size * 0.85 && row.y - first.y <= first.size * 1.45
    && row.x >= first.x - 2 && row.x <= first.x + bodySize * 2.5
    && first.right >= width * 0.6 && !row.wideGap && /^\p{L}/u.test(row.candidate)
    && !/[?!.:]$/u.test(row.candidate) && classify(row.candidate) === 'topic';
}

const location = ({ pageNumber, lineNumber, text, x, y, size, font }: Row): Location =>
  ({ pageNumber, rawLine: lineNumber, text, x, y, fontSize: size, font });

function metadataFrom(pages: SourcePage[], cover: SourcePage[]) {
  const frontRows = cover.flatMap((page) => page.rows);
  const unitIndex = frontRows.findIndex((row) => unitTitle.test(row.candidate));
  const label = unitIndex >= 0 ? frontRows[unitIndex].candidate.match(unitTitle) : null;
  const next = frontRows[unitIndex + 1];
  const adjacent = label && next && next.pageNumber === frontRows[unitIndex].pageNumber
    && !unitTitle.test(next.candidate) ? next : null;
  const header = pages.flatMap((page) => page.margin).find(({ type, text }) =>
    type === 'header' && /^[A-Z0-9-]*\d[A-Z0-9-]*\s*:/iu.test(text));
  const headerParts = header?.text.match(/^([^:]+):\s*(.+)$/u);
  const footer = pages.flatMap((page) => page.margin).map(({ text }) => text.match(unitTitle)).find(Boolean);
  return {
    subject: label?.[2] ?? adjacent?.candidate ?? headerParts?.[2] ?? footer?.[2] ?? null,
    unit: Number(label?.[1] ?? footer?.[1]) || null,
    courseCode: headerParts?.[1].trim() ?? null,
    unitEvidence: unitIndex >= 0 ? location(frontRows[unitIndex]) : null,
    subjectEvidence: label?.[2] ? location(frontRows[unitIndex])
      : adjacent ? location(adjacent) : header?.text ?? footer?.[0] ?? null,
  };
}

function addLine(section: Section, row: Row) {
  let block = section.content.at(-1);
  if (!block || block.pageNumber !== row.pageNumber) {
    block = { pageNumber: row.pageNumber, rawLines: [], text: '' };
    section.content.push(block);
  }
  block.text += (block.rawLines.length ? '\n' : '') + row.text;
  block.rawLines.push(row.lineNumber);
}

export function identify(raw: Extraction<RawPage>, cleaned: Extraction<CleanPage>) {
  if (raw.source !== cleaned.source || raw.pages.length !== cleaned.pages.length) {
    throw new Error('Raw and cleaned inputs must come from the same extraction.');
  }
  const pages = sourceRows(raw, cleaned);
  const bodySize = estimateBodySize(pages.flatMap((page) => page.rows));
  const tocIndex = pages.findIndex((page) => page.rows.slice(0, 5).some((row) => tocTitle.test(row.candidate)));
  const firstAcademic = pages.findIndex(({ rows, width, height }, index) =>
    index > tocIndex && rows.some((row, i) => {
      const match = heading(row, rows[i - 1], bodySize, width, height);
      return match?.number || match?.type === 'chapter' || match?.type === 'explicit_topic';
    }));
  const frontEnd = tocIndex >= 0 ? tocIndex : firstAcademic;
  const cover = frontEnd >= 0 ? pages.slice(0, frontEnd).filter(({ rows }) =>
    rows.some(({ candidate, size }) => unitTitle.test(candidate) || size > bodySize * 1.8)) : [];
  const metadata = metadataFrom(pages, cover);
  const flags = [];
  const frontMatter = [];
  const sections: Section[] = [];
  const numbered = new Map<string, Section>();
  let current: Section | undefined;
  let currentTopic: Section | undefined;
  let currentChapter: Section | undefined;
  const subsectionFonts = new Set<string>();

  for (const [index, page] of pages.entries()) {
    const { rows, width, height, pageNumber } = page;
    const inToc = tocIndex >= 0 && index >= tocIndex && (firstAcademic < 0 || index < firstAcademic);
    const frontType = cover.includes(page) ? 'cover' : inToc ? 'table_of_contents'
      : frontEnd >= 0 && index < frontEnd ? 'unclassified_front_matter' : null;
    if (frontType) {
      frontMatter.push({ type: frontType, pageNumber, lines: rows.map(location) });
      for (const [i, row] of rows.entries()) {
        const following = rows[i + 1];
        if (frontType === 'cover' && metadata.courseCode && metadata.subject && following
            && /^(?=.*\d)[A-Z][A-Z0-9-]{3,}$/u.test(row.candidate)
            && row.candidate !== metadata.courseCode && following.size > bodySize * 1.7
            && following.candidate.toLowerCase() !== metadata.subject.toLowerCase()) {
          flags.push({ type: 'conflicting_cover_identity', reason: 'A large course-code and title pair differs from the document metadata.', lines: [location(row), location(following)] });
        }
        if (inToc && /^[\p{P}\p{S}]+$/u.test(row.candidate)) {
          flags.push({ type: 'isolated_toc_mark', reason: 'A standalone mark may be a table or text-layer artifact.', lines: [location(row)] });
        }
      }
      continue;
    }

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      let match = heading(row, rows[i - 1], bodySize, width, height);
      const caseStudy = currentTopic?.type === 'case_study';
      const shortStyledLabel = subsectionFonts.has(row.font) && !row.wideGap
        && row.x < width * 0.17 && row.candidate.length < 85 && /^\p{L}/u.test(row.candidate);
      const following = rows[i + 1];
      const possibleCaption = caseStudy && shortStyledLabel && following
        && (following.y - row.y > bodySize * 4 || (following.wideGap && following.size < bodySize * 0.8));
      if (!match && caseStudy && shortStyledLabel && !possibleCaption && /:$/u.test(row.candidate)) {
        const title = row.candidate.slice(0, -1);
        const type = classify(title);
        match = { number: null, title, type: type === 'topic' ? 'case_study_subtopic' : type };
      }
      const parentNumber = match?.number?.split('.').slice(0, -1).join('.');
      const parent = parentNumber ? numbered.get(parentNumber)
        : match?.type === 'chapter' ? undefined
        : match?.number || match?.type === 'explicit_topic' ? currentChapter : currentTopic ?? currentChapter;
      const valid = (!parentNumber || parent) && (!match?.number || !numbered.has(match.number));
      if (!match || !valid) {
        if (match) flags.push({ type: 'uncertain_heading', reason: 'Numbering is repeated or its parent section has not been found.', lines: [location(row)] });
        if (!current) {
          current = { id: 'unclassified-' + pageNumber, type: 'unclassified', title: 'Unclassified content', heading: [], content: [], children: [] };
          sections.push(current);
        }
        if (shortStyledLabel) {
          const label = row.candidate;
          const markerType = /^activity\s*[-–—:]?\s*\d*:?$/iu.test(label) ? 'activity'
            : /^caselet:?$/iu.test(label) ? 'caselet'
            : /^solved (?:problem|example)(?:\s*[-–—:]?\s*\d+)?$/iu.test(label) ? 'worked_example' : null;
          if (markerType) {
            current.contentMarkers ??= [];
            current.contentMarkers.push({ type: markerType, ...location(row) });
          } else if (possibleCaption) {
            current.contentMarkers ??= [];
            current.contentMarkers.push({ type: 'possible_exhibit_caption', ...location(row) });
            flags.push({ type: 'possible_exhibit_caption', reason: 'A large vertical gap or compact table follows this styled label.', lines: [location(row)] });
          } else if (caseStudy) {
            flags.push({ type: 'possible_case_study_label', reason: 'Styled text could be a caption or an unnumbered topic.', lines: [location(row)] });
          }
        }
        addLine(current, row);
        continue;
      }
      const headingRows = [location(row)];
      while (continuation(rows[i], rows[i + 1], bodySize, width)) {
        i++;
        match.title += ' ' + rows[i].candidate;
        headingRows.push(location(rows[i]));
      }
      if (parent?.type === 'answers') match.type = 'answer_subsection';
      if (match.type === 'chapter') {
        numbered.clear();
        currentTopic = undefined;
      }
      current = {
        ...match, id: (!currentChapter ? match.number : null) ?? 'p' + pageNumber + '-l' + row.lineNumber,
        heading: headingRows, pageStart: pageNumber, content: [], children: [],
      };
      (parent?.children ?? sections).push(current);
      if (match.type === 'chapter') currentChapter = current;
      if (match.type === 'explicit_topic') {
        current.type = 'topic';
        currentTopic = current;
      }
      if (match.number) {
        numbered.set(match.number, current);
        if (parentNumber) subsectionFonts.add(row.font);
        currentTopic = current;
      }
    }
  }
  function finish(section: Section) {
    section.children.forEach(finish);
    const refs = [...section.heading, ...section.content].map(({ pageNumber }) => pageNumber);
    section.sourcePages = [...new Set([...refs, ...section.children.flatMap(({ sourcePages }) => sourcePages ?? [])])].sort((a,b) => a-b);
    section.pageStart = section.sourcePages[0];
    section.pageEnd = section.sourcePages.at(-1);
  }
  sections.forEach(finish);
  return { source: raw.source, metadata, bodyFontSize: bodySize, frontMatter, sections, flags };
}
