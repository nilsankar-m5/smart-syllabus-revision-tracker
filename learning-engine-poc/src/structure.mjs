import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { identify } from './identify.mjs';

const directory = process.argv[2] ?? 'output';
const read = async (name) => JSON.parse(await readFile(join(directory, name), 'utf8'));
const [raw, cleaned] = await Promise.all([read('raw-text.json'), read('cleaned-text.json')]);
const structure = identify(raw, cleaned);
const { metadata, frontMatter, sections, flags } = structure;
const range = (start, end) => start === end ? 'p. ' + start : 'pp. ' + start + '–' + end;
const label = (node) => (node.number ? node.number + '. ' : '') + node.title;
const outlineRows = (nodes, indent = '') => nodes.flatMap((node) => [
  indent + label(node) + ' [' + node.type.replaceAll('_', ' ') + ', ' + range(node.pageStart, node.pageEnd) + ']',
  ...outlineRows(node.children, indent + '  '),
]);
const descendants = (nodes) => nodes.flatMap((node) => [node, ...descendants(node.children)]);
const all = descendants(sections);
const outline = [
  [metadata.subject ?? 'Unknown subject', metadata.unit ? 'Unit ' + metadata.unit : 'Unit unknown', metadata.courseCode].filter(Boolean).join(' | '),
  '',
  ...frontMatter.map(({ type, pageNumber }) => type.replaceAll('_', ' ') + ' [p. ' + pageNumber + ']'),
  '',
  ...outlineRows(sections),
  '',
].join('\n');
const report = [
  '# Structure report',
  '',
  '- Subject **' + (metadata.subject ?? 'Unknown') + '**',
  '- Unit **' + (metadata.unit ?? 'Unknown') + '**',
  '- Course code **' + (metadata.courseCode ?? 'Unknown') + '**',
  '- Numbered headings **' + all.filter(({ number }) => number).length + '**',
  '- Unnumbered headings **' + all.filter(({ number, type }) => !number && type !== 'unclassified').length + '**',
  '- Embedded content markers **' + all.reduce((count, { contentMarkers }) => count + (contentMarkers?.length ?? 0), 0) + '**',
  '- Estimated body font size **' + structure.bodyFontSize + ' pt**',
  '',
  '## Detected structure',
  '',
  '~~~text',
  outline.trimEnd(),
  '~~~',
  '',
  '## Content flagged for review',
  '',
  ...flags.map(({ reason, lines }) => '- Page ' + lines[0].pageNumber + ' — **' + lines.map(({ text }) => text).join(' / ') + '**. ' + reason),
  ...(flags.length ? [] : ['No flags produced by the configured heuristics.']),
  '',
  '## Method and limits',
  '',
  '- Front matter is separated using cover typography, a contents label, and the first credible numbered body heading.',
  '- Body detection uses numbering, relative font size, font identifiers, alignment, vertical spacing and academic labels. Wrapped title lines are combined when spacing and font agree.',
  '- Numbered subsections attach by number prefix. Unnumbered headings attach to the preceding numbered topic, and their text continues until the next recognized heading.',
  '- Content uses original reconstructed lines, excluding recorded P2 margin removals. Page and raw line references are one-based. Parent page ranges include descendants.',
  '- Small or inconsistently formatted headings, multicolumn text and headings broken across two pages can require review. Graphic-only text and formulas are outside the input text layer.',
  '',
].join('\n');
await Promise.all([
  writeFile(join(directory, 'document-structure.json'), JSON.stringify(structure, null, 2) + '\n'),
  writeFile(join(directory, 'document-outline.txt'), outline),
  writeFile(join(directory, 'structure-report.md'), report),
]);
console.log('Identified ' + all.length + ' structure nodes and ' + flags.length + ' review flags.');
