import type { CleanPage, Line, RawPage, TextRun } from "./types";

interface Viewport {
  width: number;
  height: number;
  convertToViewportPoint(x: number, y: number): number[];
}

export const compact = (text: string) => text.replace(/[^\S\r\n]+/gu, ' ').trim();

function position(item: TextRun, width: number, height: number, viewport: Viewport) {
  const [x, y] = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
  return { ...item, x, y, width: item.width, size: item.height, pageWidth: width, pageHeight: height };
}

export function reconstruct(items: TextRun[], viewport: Viewport): Line[] {
  const runs = items.filter((item) => compact(item.str))
    .map((item) => position(item, viewport.width, viewport.height, viewport))
    .sort((a, b) => a.y - b.y || a.x - b.x);
  const rows: { y: number; runs: ReturnType<typeof position>[] }[] = [];
  for (const run of runs) {
    const row = rows.at(-1);
    if (!row || run.y - row.y > 3.5) {
      rows.push({ y: run.y, runs: [run] });
    } else {
      row.runs.push(run);
    }
  }
  return rows.flatMap(({ y, runs }) => {
    runs.sort((a, b) => a.x - b.x);
    // Keep left-side footer text and the aligned folio independently auditable.
    const groups = y >= viewport.height * 0.96
      ? [runs.filter((r) => r.x < viewport.width * 0.8), runs.filter((r) => r.x >= viewport.width * 0.8)]
      : [runs];
    return groups.filter((group) => group.length).map((group) => {
      let text = '';
      let wideGap = false;
      let right = 0;
      let size = 0;
      for (const [index, run] of group.entries()) {
        const previous = group[index - 1];
        if (previous) {
          const gap = run.x - (previous.x + previous.width);
          wideGap ||= gap > Math.max(run.size, 8);
          if (gap > 0.6 && !/\s$/u.test(text) && !/^\s/u.test(run.str)) text += ' ';
        }
        text += run.str;
        right = Math.max(right, run.x + run.width);
        size = Math.max(size, run.size);
      }
      return {
        text, y, x: group[0].x, right, size, font: group[group.length - 1].fontName,
        firstFont: group[0].fontName, wideGap,
      };
    });
  });
}

function marginKey(line: Line, page: RawPage) {
  const { x, y } = line;
  const band = y < page.height * 0.045 ? 'header' : y >= page.height * 0.96 ? 'footer' : null;
  if (!band) return null;
  const value = compact(line.text);
  if (!/\p{L}/u.test(value) && !(band === 'footer' && x > page.width * 0.8 && value === String(page.pageNumber))) {
    return null;
  }
  const label = /^\d+$/u.test(value) ? '<physical page number>' : value;
  return JSON.stringify([band, Math.round(x / 6), label]);
}

export function joinBodyLines(lines: Line[], pageWidth: number) {
  const paragraphs: string[] = [];
  let previous: Line | undefined;
  for (const line of lines) {
    const current = compact(line.text);
    const gap = previous ? line.y - previous.y : 0;
    const join = previous && line.size >= 10 && line.size <= 13
      && Math.abs(previous.size - line.size) < 0.25 && previous.font === line.firstFont
      && gap >= line.size * 1.45 && gap <= line.size * 1.85
      && (Math.abs(previous.x - line.x) <= 3 || /^[•▪]\s/u.test(previous.text))
      && previous.right >= pageWidth * 0.83 && !previous.wideGap && !line.wideGap
      && /[\p{L},]$/u.test(compact(previous.text)) && /^\p{Ll}/u.test(current)
      && /\s/u.test(current) && !/[=+∑√<>≤≥]/u.test(previous.text + current);
    if (join) {
      paragraphs[paragraphs.length - 1] += ' ' + current;
    } else {
      if (previous && gap > Math.max(previous.size, line.size) * 2.1) paragraphs.push('');
      paragraphs.push(current);
    }
    previous = line;
  }
  return paragraphs.join('\n');
}

export function preprocess(pages: RawPage[]) {
  const occurrences = new Map<string, Set<number>>();
  for (const page of pages) {
    for (const line of page.lines) {
      const key = marginKey(line, page);
      if (!key) continue;
      const seen = occurrences.get(key) ?? new Set<number>();
      seen.add(page.pageNumber);
      occurrences.set(key, seen);
    }
  }
  const threshold = Math.max(3, Math.ceil(pages.length * 0.6));
  const repeated = new Set([...occurrences].filter(([, seen]) => seen.size >= threshold).map(([key]) => key));
  const cleaned = pages.map((page): CleanPage => {
    const removed: CleanPage["removed"] = [];
    const body = page.lines.filter((line) => {
      const key = marginKey(line, page);
      if (key && repeated.has(key)) {
        removed.push({ type: JSON.parse(key)[0], text: compact(line.text), x: line.x, y: line.y });
        return false;
      }
      return true;
    });
    return { pageNumber: page.pageNumber, pageLabel: page.pageLabel, text: joinBodyLines(body, page.width), removed };
  });
  return { cleaned };
}
