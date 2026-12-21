import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildLearning } from './learning.mjs';

const directory = process.argv[2] ?? 'output';
const read = async (name) => JSON.parse(await readFile(join(directory, name), 'utf8'));
const [raw, structure] = await Promise.all([read('raw-text.json'), read('document-structure.json')]);
const materials = buildLearning(raw, structure);
const { definitions, existingQuestions, practice, review } = materials;
const matched = existingQuestions.filter(({ answer }) => answer);
const samples = [
  ...practice.flashcards.slice(0, 1),
  ...practice.fillInTheBlanks.slice(0, 1),
  ...matched.slice(0, 1).map((item) => ({ prompt: item.text, answer: item.answer.text, source: item.source })),
];
const report = [
  '# Learning materials report',
  '',
  '- Source **' + materials.source + '**',
  '- Definitions **' + definitions.length + '** (' + definitions.filter(({kind}) => kind === 'glossary').length + ' glossary rows)',
  '- Existing prompts **' + existingQuestions.length + '**',
  '- Numbered keys linked **' + matched.length + '** (' + matched.filter(({status}) => status === 'review').length + ' flagged)',
  '- Flashcards **' + practice.flashcards.length + '**',
  '- Fill-in-the-blanks **' + practice.fillInTheBlanks.length + '**',
  '- Review records **' + review.length + '**',
  '',
  '## Representative output',
  '',
  ...samples.flatMap(({ prompt, answer, source }) => [
    'Page ' + source.pages.join(', ') + ' · ' + source.topic, '', '~~~text', prompt, 'Answer — ' + answer, '~~~', '',
  ]),
  '## Method and limitations',
  '',
  '- Glossary recovery uses aligned separator glyphs and their neighboring text columns. Body definitions use explicit wording and conservative copular patterns.',
  '- Numbered keys match by assessment family and question number. Hints and worked solution excerpts remain distinct from answer keys. A match establishes the source pairing, while the review status still identifies incomplete text or unresolved references.',
  '- Flashcards ask for the definition of a term. Fill-in-the-blanks ask for the term associated with the supplied definition. Normalized duplicates, repeated definitions, alternative wordings, self-revealing answers and short definitions are screened before export.',
  '- Source text and answer keys may contain errors. Implicit definitions, open-ended prompts outside identified assessment blocks or selected markers, and graphics-only text are outside full coverage.',
  '- The JSON records source pages and one-based raw line or item positions. The review array contains the details of exclusions, incomplete materials and unresolved key references.',
  '',
].join('\n');
await Promise.all([
  writeFile(join(directory, 'learning-materials.json'), JSON.stringify(materials, null, 2) + '\n'),
  writeFile(join(directory, 'learning-report.md'), report),
]);
console.log('Extracted ' + definitions.length + ' definitions and ' + existingQuestions.length + ' existing prompts.');
