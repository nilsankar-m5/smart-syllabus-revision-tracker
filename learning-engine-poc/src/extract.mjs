import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDocument, version } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { preprocess, reconstruct } from './preprocess.mjs';

const [input = 'Unit1 Financial Management.pdf', output = 'output'] = process.argv.slice(2);
const start = performance.now();
const packageDirectory = new URL('../node_modules/pdfjs-dist/', import.meta.url);
const task = getDocument({
  data: new Uint8Array(await readFile(input)),
  standardFontDataUrl: fileURLToPath(new URL('standard_fonts', packageDirectory)) + '/',
  cMapUrl: fileURLToPath(new URL('cmaps', packageDirectory)) + '/',
  useSystemFonts: false,
});
const pages = [];
try {
  const pdf = await task.promise;
  const labels = await pdf.getPageLabels();
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1 });
    const { items, styles, lang } = await page.getTextContent({ disableNormalization: true });
    const lines = reconstruct(items, viewport);
    pages.push({
      pageNumber, pageLabel: labels?.[pageNumber - 1] ?? null,
      width: viewport.width, height: viewport.height, rotation: viewport.rotation,
      text: lines.map((line) => line.text).join('\n'), lines, items, styles, lang,
    });
    page.cleanup();
  }
} finally {
  await task.destroy();
}
const { cleaned, detected, examples } = preprocess(pages);
const json = (data) => JSON.stringify(data, null, 2) + '\n';
const count = (records) => records.reduce((sum, { text }) => sum + [...text].length, 0);
const pageList = (records) => records.map((page) => page.pageNumber).join(', ') || 'none';
const removalExample = cleaned.find((page) => page.removed.length);

await mkdir(output, { recursive: true });
await Promise.all([
  writeFile(join(output, 'raw-text.json'), json({ source: basename(input), pdfjsVersion: version, pages })),
  writeFile(join(output, 'cleaned-text.json'), json({ source: basename(input), detected, pages: cleaned })),
  writeFile(join(output, 'cleaned-text.txt'), cleaned.map((page) => '[Page ' + page.pageNumber + ']\n' + page.text).join('\n\n') + '\n'),
]);
const elapsed = ((performance.now() - start) / 1000).toFixed(3);
const report = [
  '# Extraction report',
  '',
  '- Source **' + basename(input) + '**',
  '- PDF.js version ' + version,
  '- Total pages processed **' + pages.length + '**',
  '- Raw characters **' + count(pages) + '**',
  '- Cleaned characters **' + count(cleaned) + '**',
  '- Execution time **' + elapsed + ' seconds** including input and data output, excluding this report.',
  '- Counts use Unicode code points in each page text field, including internal newlines. File markers and JSON metadata are excluded.',
  '',
  '## Detected headers and footers',
  '',
  ...detected.map((entry) => '- ' + entry.type + ' — **' + entry.text + '** (' + entry.pages + ' pages)'),
  ...(detected.length ? [] : ['No recurring margin text met the threshold.']),
  '',
  '## Before and after cleaning',
  '',
  ...(removalExample ? ['On page ' + removalExample.pageNumber + ', the following margin items were removed from body text. The original page number is still recorded.', '', '~~~text', ...removalExample.removed.map(({ text }) => text), '~~~', ''] : []),
  ...examples.flatMap((example) => ['Page ' + example.page + ' before', '', '~~~text', example.before, '~~~', '', 'After', '', '~~~text', example.after, '~~~', '']),
  '## Limitations and anomalies',
  '',
  '- Pages without raw text — ' + pageList(pages.filter((page) => !page.text)) + '.',
  '- Pages containing U+FFFD replacement characters — ' + pageList(pages.filter((page) => page.text.includes('\uFFFD'))) + '.',
  '- Images, logos, watermarks and vector artwork are outside text extraction. Text rendered entirely as graphics is unavailable.',
  '- Visual ordering uses horizontal line geometry. Table cell boundaries, superscripts, multi-column layouts and mathematical notation may flatten or sort imperfectly.',
  '- Line joining is conservative. Some legitimate wraps remain, and the pipeline retains page boundaries.',
  '- Raw PDF.js items preserve source order, transformation matrices, dimensions, font identifiers and style references. Reconstructed line coordinates use a top-left origin.',
  '',
].join('\n');
await writeFile(join(output, 'extraction-report.md'), report);
console.log('Processed ' + pages.length + ' pages in ' + elapsed + ' s.');
