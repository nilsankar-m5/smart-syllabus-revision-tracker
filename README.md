# Smart Syllabus & Revision Tracker

A local-first study workspace by H Nilsankar Singha of Nilsankar’s Lab, developed for the GeeksforGeeks × OpenAI Build with Codex competition. Organize syllabuses, read study notes, practise concepts and plan revisions at your own pace.

[GitHub repository](https://github.com/nilsankar-m5/smart-syllabus-revision-tracker) · [Production site](https://smart-study-nine-delta.vercel.app/)

M12 is live on the production site. The [production audit](docs/codex-evidence-pack.md#final-production-and-competition-submission-audit) records the verified live results and the hosted browser-test failure.

## Set up locally

Use Node.js 24.x and npm. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The app needs no account, environment secrets or database server.

## Use the app

Choose **Try Sample** on Home to load predefined chapters, reading text, flashcards and fill-in-the-blank exercises into this browser’s IndexedDB and open My Subjects. The records appear under **Management · Sample**. **Download sample PDF** is a separate action that downloads the original two-page synthetic document for manual upload.

1. Open **Upload Documents**, choose a subject and document type, and select a PDF with selectable text. Review and edit the extracted chapters, topics and practice before confirming the import.
2. Open a subject from **My Subjects**. Use **Study** to read a topic, **My Notes** for personal notes, and **Focus Reading Mode** for a wider reader. Home offers **Continue Learning** after you read study text.
3. Use **Practice Studio** to reveal flashcards, check fill-in-the-blank responses, or create and edit items. An optional recall rating sets the next recommended date for that flashcard.
4. Use **Revision Planner** to add, start, reschedule, remove or export manual sessions. Manual plans are exported as all-day `.ics` events. Recommended flashcard revisions appear separately.
5. Use **Learning Analytics** to see reading, practice and note activity. Use **Data Management** to inspect storage, delete a subject or reset the app by typing `DELETE`. **Reset All Data** clears all app study materials and learning progress, including the sample and its progress. Choose **Try Sample** again to add a fresh copy.

The in-app **User Guide** covers the full workflow. PDFs are processed locally and raw files are discarded after extraction. Study records live in IndexedDB for this browser and site. Clearing site storage may remove them.

On Home, Upload Documents enters from the left and Browse My Subjects from the right. Continue Learning keeps its existing entrance, and Home respects reduced-motion preferences. Open **About** using the sidebar’s circled Info icon. The modal centers the book icon, title, version and introduction, keeps developer details left-aligned, and opens the portfolio in a new tab.

## Verify locally

```sh
npm run lint
npm exec -- next typegen
npm exec -- tsc --noEmit
npm exec -- vitest run
npm run build
npm exec -- playwright install chromium
npm exec -- playwright test
```

Playwright defaults to Chromium and starts the dev server when run with its default settings. Set `PLAYWRIGHT_PRODUCTION=1` after building to test the production server. To use Firefox or WebKit, install that browser and set `PLAYWRIGHT_BROWSER` to `firefox` or `webkit`. `PLAYWRIGHT_BASE_URL` points tests at an already running local server. Tests use isolated browser contexts and synthetic data.

## Project documentation

- [Architecture and algorithms](docs/architecture.md)
- [IndexedDB schema](docs/database-schema.md)
- [Release checklist and known limitations](docs/release-checklist.md)
- [Codex Evidence Pack](docs/codex-evidence-pack.md)
- [Approved project requirements](AGENTS.md)
