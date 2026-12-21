# Learning Engine P1 and P2

Requires Node.js 22.13 or newer. From the project directory, install the pinned dependency and run the pipeline against the supplied PDF.

```sh
npm ci
npm run extract
```

To select another source or destination, pass the PDF path and output directory.

```sh
npm run extract -- "path/to/input.pdf" "output"
```

The output directory contains:

- `raw-text.json` with physical page numbers, PDF page labels when available, reconstructed text and original PDF.js glyph-run metadata.
- `cleaned-text.json` with cleaned page text and a per-page record of removed margin text.
- `cleaned-text.txt` with explicit one-based physical page markers.
- `extraction-report.md` with extraction statistics, examples and limitations. The supplied run also includes a manual verification section. Regenerating the report replaces that section.

The pipeline reads the PDF locally and writes the four output files. Extraction and cleaning contain no runtime network calls. The text outputs are deterministic with the same source, code and PDF.js version. Report timing varies per run.

## P3 structure identification

After running extraction, build the structure from the two P1/P2 JSON files.

```sh
npm run structure
```

Pass a directory to read the extraction files and write the structure there.

```sh
npm run structure -- "output"
```

P3 writes `document-structure.json`, `document-outline.txt`, and `structure-report.md`. Structure content links back to physical pages and one-based positions in each raw page's `lines` array. The supplied structure report includes a manual verification section. Rerunning P3 rebuilds the automatic report.

## P4–P6 learning materials

After extraction and structure identification, run:

```sh
npm run learning
node --test test/learning.test.mjs
```

Use `npm run learning -- "output"` to select a directory containing the raw extraction and P3 structure. The command writes `learning-materials.json` and `learning-report.md` there. The supplied report includes manual PDF verification, which is replaced by the automatic report on regeneration.
