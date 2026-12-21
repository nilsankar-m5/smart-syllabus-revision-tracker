import type { identify } from "./identify";
import type { Definition, Evidence, Extraction, RawPage, ReviewFlag, Section, SourceAnswer, SourceQuestion } from "./types";

type Row = { pageNumber: number; rawLine: number; text: string };
type PickEvidence = { pageNumber: number; rawLine?: number; rawItems?: number[] };

export function flatten(nodes: Section[]): Section[] {
  return nodes.flatMap((node) => [node, ...flatten(node.children)]);
}

const tidy = (text: string) => text.replace(/\s+/gu, ' ').trim();
const key = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const numbered = /^(?:Answer\s+)?(\d{1,3})(?:[.):]\s*|\s+)(?!\d)(.+)$/iu;
const splitSentences = (text: string) => text.match(/.+?[.!?][)\]”"]*(?=\s+\p{Lu}|$)|.+$/gu) ?? [];

function locate(node: Section, rows: PickEvidence[]): Evidence {
  const refs = new Map<number, Evidence['evidence'][number]>();
  for (const { pageNumber, rawLine, rawItems } of rows) {
    const ref = refs.get(pageNumber) ?? { pageNumber, rawLines: [], rawItems: [] };
    refs.set(pageNumber, ref);
    if (rawLine && !ref.rawLines.includes(rawLine)) ref.rawLines.push(rawLine);
    if (rawItems) ref.rawItems.push(...rawItems);
  }
  return { topicId: node.id, topic: node.title, pages: [...refs.keys()], evidence: [...refs.values()] };
}

function readRows(node: Section): Row[] {
  return node.content.flatMap(({ pageNumber, rawLines, text }) =>
    text.split('\n').map((line, index) => ({ pageNumber, rawLine: rawLines[index], text: tidy(line) })));
}

export function readNumbered(rows: Row[]) {
  const entries: { number: number; fragments: string[]; rows: Row[] }[] = [];
  let current: (typeof entries)[number] | undefined;
  for (const row of rows) {
    if (/^\(?source\s*:/iu.test(row.text)) break;
    const match = row.text.match(numbered);
    if (match) {
      current = { number: Number(match[1]), fragments: [match[2]], rows: [row] };
      entries.push(current);
    } else if (current) {
      current.fragments.push(row.text);
      current.rows.push(row);
    }
  }
  return entries.map(({ number, fragments, rows: evidence }) =>
    ({ number, text: tidy(fragments.join(' ')), rows: evidence }));
}

function glossaryEntries(node: Section, raw: Extraction<RawPage>, review: ReviewFlag[]): Definition[] {
  const entries = [];
  for (const { pageNumber, rawLines } of node.content) {
    const page = raw.pages.find((record) => record.pageNumber === pageNumber);
    if (!page || !rawLines.length) continue;
    const lines = rawLines.map((line) => page.lines[line - 1]);
    const lower = Math.max(...lines.map(({ y }) => y)) + 4;
    const upper = Math.min(...lines.map(({ y }) => y)) - 4;
    const items = page.rotation ? [] : page.items.flatMap((item, index) => {
      const [x, pdfY] = item.transform.slice(4);
      const y = page.height - pdfY;
      return item.str.trim() && y >= upper && y <= lower ? [{ x, y, text: item.str, index: index + 1 }] : [];
    });
    const dash = items.filter(({ text }) => /^[-–—:]$/u.test(text.trim()));
    const aligned = dash.filter((marker) => dash.filter(({ x }) => Math.abs(x - marker.x) < 2).length >= 2)
      .sort((a, b) => a.y - b.y);
    if (!aligned.length) {
      for (const row of readRows(node).filter((row) => row.pageNumber === pageNumber)) {
        const pair = row.text.match(/^(.{2,70}?)\s+(?:[-–—]|:)\s+(.+)$/u);
        if (pair) entries.push({ term: pair[1], definition: pair[2], kind: 'glossary', source: locate(node, [row]) });
      }
      review.push({ type: 'glossary_layout', message: 'Column separators could not be verified. Inline pairs may be incomplete.', source: locate(node, [{ pageNumber }]) });
      continue;
    }
    const join = (runs: typeof items) => tidy(runs.sort((a, b) => a.y - b.y || a.x - b.x).map(({ text }) => text).join(' '));
    for (const [i, marker] of aligned.entries()) {
      const start = i ? (aligned[i - 1].y + marker.y) / 2 : -Infinity;
      const end = i + 1 < aligned.length ? (aligned[i + 1].y + marker.y) / 2 : Infinity;
      const band = items.filter(({ y }) => y >= start && y < end);
      const term = join(band.filter(({ x }) => x < marker.x - 2));
      const definition = join(band.filter(({ x }) => x > marker.x + 2));
      const source = locate(node, [{ pageNumber, rawItems: band.map(({ index }) => index).sort((a,b) => a-b) }]);
      if (term && definition) entries.push({ term, definition, kind: 'glossary', source });
      else review.push({ type: 'incomplete_glossary_row', message: 'One glossary column is empty.', source });
    }
  }
  return entries;
}

function proseGroups(node: Section, raw: Extraction<RawPage>) {
  const groups: Row[][] = [];
  let previous: (Row & { y: number }) | undefined;
  for (const row of readRows(node)) {
    const line = raw.pages[row.pageNumber - 1]?.lines[row.rawLine - 1];
    if (!line) continue;
    const bullet = /^[•▪]/u.test(row.text);
    const samePage = previous?.pageNumber === row.pageNumber;
    const gap = samePage ? line.y - (previous?.y ?? line.y) : 0;
    if (!previous || bullet || (samePage && (gap > 2.1 * line.size || gap <= 0))
        || /[.!?:]$/u.test(previous.text)) groups.push([]);
    groups[groups.length - 1].push({ ...row, text: row.text.replace(/^[•▪]\s*/u, '') });
    previous = { ...row, y: line.y };
  }
  return groups;
}

export function definitionPair(sentence: string) {
  const match = tidy(sentence).match(/^([\p{Lu}][\p{L}\p{N}’' -]{1,75}?)\s+(?:(?:(?:can|may) be|is|are) (?:normally )?defined as|refers? to|means(?=\s+.{12,})|(?:is|are) the(?=\s+process of\b)|(?:is|are) known as(?=.+(?:;|, that is))|(?:is|are) (?:the|a|an)(?=\s+(?:art and science of\b|consideration for\b|[\p{L} -]{1,30}\s(?:that|associated with)\b)))\s+(.+[.!][)\]”"]*)$/u);
  if (!match || match[1].split(' ').length > 8 || /^(?:The|This|These|It|There|Such|Both|They|We|A|An)\b/u.test(match[1])) return null;
  const prefix = match[0].slice(match[1].length, -match[2].length).trim();
  const definition = /^(?:is|are) (?:a|an|the)$/u.test(prefix)
    ? prefix.split(' ')[1] + ' ' + match[2] : match[2];
  return { term: match[1], definition, ...(/known as$/u.test(prefix) ? { hasNamedAlias: true } : {}) };
}

const family = (title: string) => key(title).replace(/\s+\d+$/u, '');
const hint = /\s*\(Hint:\s*([^)]*)\)\)?/giu;

function questionKey(scope: string | undefined, group: string, number: number | null) {
  return `${scope ?? ""}:${group}:${number}`;
}

function linkedQuestions(entries: SourceQuestion[], answers: Map<string, SourceAnswer[]>, ids: Set<string>, review: ReviewFlag[]) {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    const id = questionKey(entry.scope, entry.family, entry.number);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return entries.map((entry, index) => {
    const id = 'q' + (index + 1);
    const identity = questionKey(entry.scope, entry.family, entry.number);
    const candidates = answers.get(identity) ?? [];
    const flags = [];
    const answer = candidates.length === 1 && counts.get(identity) === 1 ? candidates[0] : null;
    if (entry.embeddedStatus) flags.push(entry.embeddedStatus);
    else if (!answer) flags.push(candidates.length ? 'ambiguous_key' : 'no_answer_key');
    if (answer) {
      const references = [...answer.text.matchAll(/\bRefer\s+(\d+(?:\.\d+)+)/giu)].map((match) => match[1]);
      if (references.some((reference) => !ids.has(`${entry.scope ?? ""}:${reference}`))) {
        flags.push('unresolved_answer_reference');
      }
      const prose = answer.text.split(/\bRefer\s+\d/iu)[0].trim();
      if (/\b(?:the|an?|to|of|by|and)\.?$/iu.test(prose)) flags.push('possibly_incomplete_answer');
    }
    if (flags.length) review.push({ type: 'question_review', questionId: id, flags, source: entry.source });
    return { id, ...entry, answer, status: flags.length ? 'review' : 'key_matched', flags };
  });
}

export function makePractice(definitions: Definition[], review: ReviewFlag[]) {
  const byTerm = new Map<string, Set<string>>();
  const byDefinition = new Map<string, Set<string>>();
  const spellings = new Set(definitions.map(({ term }) => key(term)));
  const termKey = (text: string) => {
    const term = key(text);
    const singular = term.slice(0, -1);
    return term.endsWith('s') && spellings.has(singular) ? singular : term;
  };
  for (const entry of definitions) {
    const term = termKey(entry.term);
    const definition = key(entry.definition);
    const wordings = byTerm.get(term) ?? new Set<string>();
    const terms = byDefinition.get(definition) ?? new Set<string>();
    wordings.add(definition);
    terms.add(term);
    byTerm.set(term, wordings);
    byDefinition.set(definition, terms);
  }
  const seen = new Set();
  const flashcards = [];
  const fillInTheBlanks = [];
  for (const entry of definitions) {
    const term = termKey(entry.term);
    const definition = key(entry.definition);
    const pair = term + '\n' + definition;
    if (seen.has(pair)) continue;
    seen.add(pair);
    const flags = [];
    if ((byTerm.get(term)?.size ?? 0) > 1) flags.push('multiple_definition_wordings');
    if ((byDefinition.get(definition)?.size ?? 0) > 1) flags.push('definition_shared_by_multiple_terms');
    if (definition.split(' ').length < 4) flags.push('definition_too_short');
    if ((' ' + definition + ' ').includes(' ' + term + ' ')) flags.push('answer_in_definition');
    if (/\b(?:is|are)\s+(?:also\s+)?(?:normally\s+)?known as\b/iu.test(entry.definition)) flags.push('alias_description');
    if (flags.length) {
      review.push({ type: 'practice_excluded', definitionId: entry.id, flags, source: entry.source });
      continue;
    }
    flashcards.push({ prompt: 'Define ' + entry.term + '.', answer: entry.definition, definitionId: entry.id, source: entry.source });
    if (entry.hasNamedAlias) {
      review.push({ type: 'cloze_excluded', definitionId: entry.id, flags: ['named_alias_in_definition'], source: entry.source });
      continue;
    }
    fillInTheBlanks.push({ prompt: 'Term: ____\nDefinition: ' + entry.definition, answer: entry.term, definitionId: entry.id, source: entry.source });
  }
  return { flashcards, fillInTheBlanks };
}

export function buildLearning(raw: Extraction<RawPage>, structure: ReturnType<typeof identify>) {
  if (raw.source !== structure.source) throw new Error('Inputs must describe the same source.');

  function scopedNodes(sections: Section[], parentScope?: string): { node: Section; scope?: string }[] {
    return sections.flatMap((node) => {
      const scope = node.type === "chapter" ? node.id : parentScope;
      return [{ node, scope }, ...scopedNodes(node.children, scope)];
    });
  }
  const nodes = scopedNodes(structure.sections);
  const review: ReviewFlag[] = [];
  const definitions: Definition[] = [];
  const questions: SourceQuestion[] = [];
  const answers = new Map<string, SourceAnswer[]>();

  for (const { node, scope } of nodes) {
    const rows = readRows(node);
    if (node.type === 'glossary') definitions.push(...glossaryEntries(node, raw, review));
    if (['topic', 'chapter', 'unclassified', 'summary', 'case_study', 'case_study_subtopic'].includes(node.type)) {
      for (const group of proseGroups(node, raw)) {
        const prose = group.map(({ text }) => text).join(' ');
        let cursor = 0;
        for (const sentence of splitSentences(prose)) {
          const start = prose.indexOf(sentence, cursor);
          cursor = start + sentence.length;
          const pair = definitionPair(sentence);
          if (!pair) continue;
          let offset = 0;
          const evidence = group.filter(({ text }) => {
            const overlaps = offset < cursor && offset + text.length > start;
            offset += text.length + 1;
            return overlaps;
          });
          definitions.push({ ...pair, kind: 'explicit_definition', source: locate(node, evidence) });
        }
      }
    }
    if (node.type === 'assessment' || node.type === 'answer_subsection') {
      const group = family(node.title);
      for (const entry of readNumbered(rows)) {
        const source = locate(node, entry.rows);
        if (node.type === 'answer_subsection') {
          const id = questionKey(scope, group, entry.number);
          const list = answers.get(id) ?? [];
          list.push({ text: entry.text, source });
          answers.set(id, list);
        } else {
          const hints = [...entry.text.matchAll(hint)].map((match) => match[1]);
          const text = tidy(entry.text.replace(hint, ' '));
          questions.push({ number: entry.number, family: group, text, hints, source, scope });
        }
      }
    }

    for (const marker of node.contentMarkers ?? []) {
      if (!['activity', 'worked_example', 'caselet'].includes(marker.type)) continue;
      const start = rows.findIndex((row) => row.pageNumber === marker.pageNumber && row.rawLine === marker.rawLine);
      if (start < 0) continue;
      const pageRows = rows.slice(start + 1).filter(({ pageNumber }) => pageNumber === marker.pageNumber);
      let selected: Row[] = [];
      let text;
      let hints: string[] = [];
      let inlineSolution: SourceAnswer | undefined;
      let context;
      if (marker.type === 'activity' || marker.type === 'worked_example') {
        const boundary = pageRows.findIndex((row) => /^(?:Hint\s*:|Solution\b)/iu.test(row.text));
        if (boundary < 1) continue;
        const cue = pageRows[boundary].text;
        selected = pageRows.slice(0, boundary);
        text = tidy(selected.map((row) => row.text).join(' '));
        if (/^Hint\s*:/iu.test(cue)) hints = [cue.replace(/^Hint\s*:\s*/iu, '')];
        else inlineSolution = { text: tidy(pageRows.slice(boundary + 1).map((row) => row.text).join(' ')), source: locate(node, pageRows.slice(boundary + 1)) };
      } else {
        for (const group of proseGroups(node, raw)) {
          if (group[0].pageNumber !== marker.pageNumber || group[0].rawLine <= marker.rawLine) continue;
          const prompt = splitSentences(tidy(group.map((row) => row.text).join(' '))).find((sentence) => /\?$/u.test(sentence));
          if (prompt) {
            text = tidy(prompt);
            selected = group;
            context = tidy(group.map((row) => row.text).join(' '));
            break;
          }
        }
      }
      if (text) questions.push({ number: null, family: marker.type, text, hints, source: locate(node, selected), scope,
        ...(inlineSolution ? { inlineSolution } : {}),
        ...(context ? { context } : {}),
        embeddedStatus: inlineSolution ? 'check_inline_solution_completeness' : 'no_answer_key' });
    }
  }

  for (const [index, entry] of definitions.entries()) entry.id = 'd' + (index + 1);
  const ids = new Set(nodes.flatMap(({ node, scope }) => node.number ? [`${scope ?? ""}:${node.number}`] : []));
  const linked = linkedQuestions(questions, answers, ids, review);
  const seen = new Set();
  const existingQuestions = linked.filter((entry) => {
    const prompt = key(entry.text.replace(/_{2,}/gu, ' blankplaceholder '));
    if (!seen.has(prompt)) { seen.add(prompt); return true; }
    review.push({ type: 'duplicate_question', questionId: entry.id, text: entry.text, source: entry.source });
    return false;
  });
  const questionKeys = new Set(questions.map((entry) => questionKey(entry.scope, entry.family, entry.number)));
  for (const [id, entries] of answers) if (!questionKeys.has(id)) {
    review.push({ type: 'unmatched_answer_key', key: id, entries });
  }
  const practice = makePractice(definitions, review);
  return { source: raw.source, metadata: structure.metadata, definitions, existingQuestions, practice, review };
}
