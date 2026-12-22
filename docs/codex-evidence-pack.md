# Codex Evidence Pack

## Lifecycle evidence through M12

| Stage | Status | Evidence |
| --- | --- | --- |
| Understand | Evidence present | The [approved requirements](../AGENTS.md) define the study problem, local storage and privacy boundaries, and supportive study workflow. |
| Plan | Evidence present | The requirements record the approved milestone scope. The [15 Figma references](#figma-reference-inventory), [architecture](architecture.md), and [database schema](database-schema.md) capture the approved design and implementation decisions. |
| Build | M12 source published | The milestone records below cover implementation from the UI foundation through the on-demand sample. Public `main` matches the [reviewed M12 commit](https://github.com/nilsankar-m5/smart-syllabus-revision-tracker/commit/1b1a7870aedfd4ceb84e6218c948700136ff918a). |
| Test | Live M12 checks completed with one retry | Five of six live Chrome scenarios passed on the first run. The route animation scenario passed on a focused rerun. The [audit below](#final-production-and-competition-submission-audit) distinguishes these results from hosted CI. |
| Review | Evidence present | M10 records the tracked-history audit, browser-specific fixes, contrast improvements and targeted axe-core scan. M12 records the Next.js diagnostic fix, staged release audit and the final browser findings below. |
| Document | Public links verified | The [README](../README.md) links to AGENTS.md, this Evidence Pack, architecture, schema and release checklist, and includes local test commands. The published release-status wording still predates this audit. |
| Ship | Vercel success recorded for M12 | Vercel marked the M12 commit deployment successful, and the public production alias served the audited M12 features. The public dashboard did not expose the alias-to-deployment mapping. [Vercel deployment](https://vercel.com/nilsankar-m5/smart-study/AA5e7DRH1RAhk1LDs78gPT5tEEb4) |
| Automate | Hosted Chromium failure investigated | The M12 hosted workflow passed lint, TypeScript, unit tests and the production build. Chromium passed 17 tests and timed out on the route-motion scenario. The local test correction passed focused checks and awaits hosted verification. [Quality checks run #2](https://github.com/nilsankar-m5/smart-syllabus-revision-tracker/actions/runs/51085513014) |

## M1 · Project Foundation

| Lifecycle stage | Evidence |
| --- | --- |
| Understand | [Approved project requirements](../AGENTS.md) define the local-first study workflow, privacy constraints and a supportive learning environment. |
| Plan | The Engineer approved the milestone sequence and the presentation, application logic and IndexedDB boundaries. The Figma inventory below records the visual baseline. |
| Build | Verified the existing App Router and strict TypeScript configuration, Tailwind through Turbopack, and installed dependencies. No feature code was written in M1. |
| Test | Ran the focused checks listed below. |
| Review | Inspected the Figma exports, PoC boundaries and synthetic fixtures. Excluded the original academic PDF and generated extracts and reports from Git. |
| Document | Updated the root README and created this evidence record. |
| Ship | Deployment and remote publication are pending later milestones. |
| Automate | CI is pending M11. |

Codex used PowerShell, Git, local image inspection, and the installed Node.js toolchain. Model and reasoning settings were unavailable to record.

## Foundation checks

- Node.js 24.22.1 and npm 12.2.3. The declared dependency tree resolved under `npm ls --depth=0`, including Next.js 16.5.3, React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.3, Dexie 4.4.7, Dexie React Hooks 4.4.0, PDF.js 6.5.438, Lucide React 1.94.0, Recharts 3.11.3 and Motion 15.0.3.
- `next typegen` and `tsc --noEmit` passed.
- `npm run lint` exited successfully with one warning for unused `embeddedStatus` in the PoC.
- The PoC Node.js suite passed all five synthetic tests. Browser PDF extraction, production build and browser flows were outside these focused checks.
- Vitest and Playwright were absent from the installed top-level dependencies. Their setup is pending the milestones that need them.
- Repository branch `main` had no configured remotes. The repository-local author matched the approved Git identity.

## Figma reference inventory

The 15 PNGs in `design/` were opened and reviewed as thumbnails. Sample data in these references is illustrative. AGENTS.md governs any conflicts.

| Export | Approved reference |
| --- | --- |
| 01 · Design System.png | Design System |
| 02 Expanded sidebar.png | Home with expanded sidebar |
| 03 Collapsed sidebar.png | Home with collapsed sidebar |
| 04 Upload Documents.png | Upload Documents |
| 05 My Subjects.png | My Subjects |
| 06 Financial Management.png | Subject Workspace |
| 07 Financial Management.png | Chapter Workspace |
| 08 Focus Reading Mode.png | Focus Reading Mode |
| 09 Flashcards.png | Practice Studio · Flashcards |
| 10 Fill in the Blanks.png | Practice Studio · Fill in the Blanks |
| 11 Revision Planner.png | Revision Planner |
| 12 Learning Analytics.png | Learning Analytics |
| 13 Data Management.png | Data Management |
| 14 User Guide.png | User Guide |
| 15 About.png | About Modal |

## Learning engine integration reference

| PoC file | Reuse in M4 |
| --- | --- |
| `src/preprocess.mjs` | Adapt PDF.js glyph reconstruction and recurring margin cleanup. |
| `src/identify.mjs` | Adapt numbered heading and section identification with source references. |
| `src/learning.mjs` | Adapt glossary and definition extraction, existing question and answer matching, deterministic practice generation and review flags. |
| `src/extract.mjs` | Use the PDF.js extraction and page metadata flow as a reference. Replace Node filesystem access with browser input and a locally bundled worker. |
| `src/structure.mjs`, `src/learning-cli.mjs` | Use the pipeline order as a reference. These Node-only wrappers read and write local files. |
| `test/learning.test.mjs` | Port synthetic cases for definition rules, numbered continuations, glossary geometry and answer matching, ambiguous practice prompts, and aliases. |

Production modules will live under `src/lib/pdf/` and `src/lib/learning/`. The PoC's prior academic-PDF validation does not establish broader compatibility. Manual review remains mandatory before saving extracted materials.

## M2 · UI Foundation

- Built the Inter-based Modern Slate & Indigo shell, reusable cards and action links, Home, responsive sidebar and seven static placeholder routes. The sidebar preference is saved locally. The mobile drawer and About placeholder use native modal dialogs.
- Compared the desktop expanded and collapsed screenshots with the corresponding Figma references and inspected the mobile screenshot. The Home layout omits Continue Learning until real reading activity exists. Secondary copy uses a darker palette companion for contrast.
- Ran Next.js route type generation and TypeScript checking successfully. ESLint reported zero errors and the existing PoC unused-variable warning.
- Ran focused Playwright checks with local Chrome at widths of 1440, 768 and 390 CSS pixels. Verified all sidebar destinations and current-page state, Home shortcuts to upload and the guide, desktop collapse persistence after reload, About opening and Escape dismissal, drawer navigation and focus restoration, light appearance with a dark OS preference, and no horizontal overflow at tablet and mobile widths.
- Browser testing surfaced a Next.js warning with parameterized placeholders and a hydration mismatch under reduced motion. Static routes and client-side Motion playback resolved those findings. The final reduced-motion browser sessions recorded zero console errors. Motion emitted its expected reduced-motion notice. Moved the Next.js development badge away from the About button and verified mouse activation.
- Production build and full accessibility audit remain pending later milestones. Existing workspace changes to package manifests were left outside the M2 commit.

### M2 · Sidebar refinement

- Updated the desktop toggle and mobile opener with three progressively shorter strokes. The desktop sidebar uses a 400 ms ease-in-out Motion transition between its existing widths. The adjacent content follows the sidebar edge, labels fade, and navigation icons retain fixed positions. Reduced motion and saved-state restoration do not animate the sidebar.
- Isolated Playwright checks in Chrome sampled intermediate widths and label opacity in both directions. Verified the fixed left edge, matching content boundary, stationary Home icon, 80 px and 272 px endpoints, reload persistence, collapsed navigation, instant reduced-motion changes, and the mobile glyph and drawer flow. The reduced-motion session recorded no console errors. Motion emitted its expected reduced-motion notice.
- TypeScript, focused ESLint and whitespace checks passed. No production build was run for this refinement.

## M3 · Database and Subject Management

- Verified the manual dependency updates with manifest and lockfile comparison, registry review, `npm ls --depth=0`, and the Vitest 5.1.2 and Playwright 1.66.1 CLIs. Recorded those changes separately as local commit `084c881`.
- Documented the [Dexie v1 physical schema](database-schema.md) before implementing the three hierarchy stores. The repository uses indexed parent lookups, transactional existence checks, and atomic cascades. Future milestones own the remaining stores and must extend deletion to their related records.
- Implemented My Subjects cards with stored chapter counts, and the Subject Workspace with validated add, edit and delete dialogs for subjects, units and topics. Reviewed desktop captures against Figma exports 05 and 06. Checked the workspace at 390 CSS pixels, including section switching and absence of horizontal overflow.
- Vitest passed 3 validation tests. Playwright passed 2 Chromium scenarios in fresh contexts using synthetic subjects. The scenarios verified whitespace rejection, CRUD, deep-link reload, chapter and subject cascades, unrelated data preservation, and database rollback after an injected final-delete failure. The existing localhost dev server was used for these checks.
- Next.js route type generation, TypeScript, and staged whitespace checks passed. Root ESLint reported zero errors and one existing unused-variable warning in the PoC. Playwright also emitted a Node color-environment warning.
- Study Notes, Add Material, Practice and Revision Planner remain entry points for later milestones. No production build or cross-browser suite was run.

## M4 · PDF and Learning Engine Integration

- Ported the PoC geometry, margin cleanup, numbered heading detection, glossary and definition extraction, source answer matching, deterministic practice, and ambiguity rules to strict TypeScript. Added generic explicit chapter and topic labels for documents whose headings share the body font size. Question keys stay within their detected chapter when explicit chapter boundaries exist.
- Built the Upload Documents flow from Figma export 04. Users can create a subject or select an existing one, edit chapter and topic text and titles, edit or exclude practice items, and explicitly confirm the review before saving. Unanswered and flagged source questions start excluded. No answer is invented.
- PDF.js reads the file in the browser through a same-origin worker bundled by Turbopack. Dexie v2 saves the reviewed hierarchy, text, document metadata and selected practice in a single transaction. Raw PDFs and glyph data remain transient. The supplied synthetic PDF is the only PDF added to Git.
- Vitest passed all 10 unit tests across three files, including the PoC behaviors and exact upload limits. All five Playwright scenarios passed in Chrome against both dev and production. The suite exercised the supplied two-page fixture, local worker with zero external requests during import, approval gating and edits, new and existing subject import, rollback after an injected IndexedDB write failure, persistence, imported-data cascades and v1 data migration. It rejected a non-PDF, disguised and corrupted PDFs, a textless PDF, and PDFs exceeding 10 MB, 100 pages or 200,000 extracted characters.
- Compared the production upload screen with the desktop Figma reference and verified stacking without horizontal overflow at 390 px. A production browser check confirmed the M2 sidebar width, label fade and workspace alignment. Production build, route type generation, TypeScript, and whitespace checks passed. The first build exposed a prerender issue on the existing subject route, fixed by isolating pathname reads behind Suspense. ESLint reported zero errors and the existing PoC warning. PDF.js emitted TrueType hint warnings for the supplied fixture while extraction succeeded. Playwright also emitted a Node color-environment warning.
- Cross-browser compatibility, encrypted PDF fixtures and broader document layouts remain unverified. The pipeline depends on selectable text and can misread complex layouts, graphical formulas and irregular headings. Reading and interactive practice remain for later milestones.

## M5 · Reading Workspace

- Built chapter and topic reading from the approved Chapter Workspace and Focus Reading Mode references. Subject Workspace Study actions open the reviewed text with document and page references. Study Notes lists imported notes documents. Previous and Next stay within the current chapter. Focus mode expands the reader and keeps the chapter identity and topic navigation available.
- Added independent personal-note CRUD and a Dexie v3 reading activity record per non-empty reading target. Positions are stored as a fraction of the reader's scroll range, which allows approximate restoration after reflow. Home links to the latest reading target after an activity record exists. Notes and reading activity follow transactional hierarchy deletion. See the [physical schema](database-schema.md).
- All six Playwright scenarios passed in isolated Chrome contexts against the production build. The new scenario used the synthetic PDF with extended reviewed text and covered navigation, source display, independent chapter navigation collapse, focus, note validation and CRUD, note isolation, saved position after reload and topic changes, Home resume, and deletion of notes and history with a subject. The five subject and import regression scenarios also passed, including the version-one database upgrade.
- Compared desktop chapter and focus captures with Figma exports 07 and 08. Checked the stacked layout at 390 CSS pixels without horizontal overflow and measured a wider reader in focus mode. Next.js route type generation, TypeScript, production build, focused ESLint and staged whitespace checks passed. An earlier root lint run reported the existing PoC warning. Playwright emitted a Node color-environment warning.
- Practise is an in-workspace placeholder until M6. Browser verification covered Chromium. Reading activity records an opened text section and scroll position.

## M6 · Practice Studio

- Implemented subject and chapter filters, flashcard reveal and hide, fill-in-the-blank answer comparison, Previous and Next controls, manual item management and empty states. The same deck powers the reader's chapter-scoped Practise tab. Imported source questions appear as reveal cards. Both imported and manually created items can be edited or deleted, and imported document and page references are preserved when editing.
- Added local practice activity in Dexie v4. The first reveal per item visit and each non-empty check records an event. Attempts and matching outcomes are excluded from storage. Checks compare normalized text and do not evaluate conceptual understanding.
- All 11 Vitest checks and seven Playwright scenarios passed against the production build in Chrome. The new scenario verified both filter levels, empty collections, item navigation, answer reveal and checking, item management, retained source references, persisted activity and deletion of related history. The reading regression exercised the embedded practice controls. A dev run surfaced an ambiguous source assertion and a transient upload test failure. Both scenarios passed in the final production run.
- Reviewed desktop screenshots against the Flashcards and Fill in the Blanks Figma exports. Verified filter stacking and no horizontal overflow at 390 CSS pixels. Production build, TypeScript, focused ESLint and staged whitespace checks passed. Playwright emitted a Node color-environment warning.
- Cross-browser behavior remains unverified. Flashcard scheduling and assessment ratings are reserved for M7.

## M7 · Revision Planner

- Implemented classical per-flashcard SM-2 with Again (1), Hard (3), Medium (4) and Easy (5). Ratings are voluntary after answer reveal. Study plans and recommendations remain independently persisted, and the planner opens the exact recommended flashcard.
- Added subject-wide and chapter-wide plans, in-place rescheduling, starting practice at any time, deletion and downloadable calendar export. Plans use date-only values. The export writes all-day events, preserves the session UID after rescheduling and includes an optional duration as description text.
- All 15 Vitest tests passed. The new tests cover initial and later SM-2 intervals, failure reset, ease floor, ceiling rounding, invalid dates, leap and daylight-saving cases, and calendar escaping and line folding.
- Seven existing Playwright scenarios and the new planner scenario passed against the production build in isolated Chrome contexts. The planner scenario passed on a focused rerun after correcting a locator that included hidden route headings. It verified both session scopes, rollback after an injected reschedule failure, persistence after reload, start before the preferred date, the local date at a time-zone boundary, exact flashcard reopening and an actual .ics download containing only the two manual sessions.
- Compared the desktop screen with Figma export 11 and checked the stacked 390 px layout without horizontal overflow. TypeScript, focused ESLint, production build and staged whitespace checks passed. Chrome was the only browser verified. Calendar file contents were checked directly. Import into external calendar applications remains unverified.

## M8 · Learning Analytics and Data Management

- Added subject and chapter exploration based on persisted reading logs and current topics. The activity panel counts distinct reading sections and flashcards, fill-in-the-blank checks, and stored personal notes. See the [measurement definitions](database-schema.md#m8--analytics-and-data-management).
- Added an application-specific storage overview, subject deletion, and exact typed DELETE confirmation. Reset clears IndexedDB tables atomically and restores the app's sidebar preference. Estimated bytes describe serialized application records and exclude browser storage overhead.
- A focused Vitest exploration test and three Playwright scenarios passed against the production build in isolated Chrome contexts. The M8 scenarios checked subject-scoped activity, chapter totals, deduplication, storage counts, cancellation, all-store subject cascades, typed confirmation, rollback after an injected clear failure, and reset with unrelated IndexedDB, localStorage and sessionStorage preserved.
- The added M7 check downloaded calendar files before and after rescheduling. It verified stable distinct UIDs, incremented sequence, exclusive leap-day end date, UTC timestamp, escaped names, line framing and preservation of the untouched event. The check used the relevant [iCalendar specification](https://www.rfc-editor.org/rfc/rfc5545.html) requirements. Previously passed M7 scenarios were not repeated.
- Compared both desktop screens with Figma exports 12 and 13 and checked 390 px layouts. TypeScript, focused ESLint, production build and staged whitespace checks passed. Playwright emitted a Node color-environment warning. External calendar import and cross-browser verification remain pending.

## M9 · Application Completion

- Replaced the User Guide placeholder with eight keyboard-operable sections and shortcuts to Upload Documents, My Subjects and Practice Studio. The guide describes the implemented workflows, limits, activity counts and local data controls.
- Completed About with the approved project and developer information, lab accent, website, tagline and copyright. Displays the package version (0.1.0). Replaced the starter favicon with the app's book icon and removed the unused module placeholder.
- Improved short-viewport dialog scrolling, About's accessible label and initial focus, and focus outlines in forced-colors mode. Compared Guide and About desktop captures with Figma exports 14 and 15.
- Both focused Playwright checks passed against the production build in Chrome. Verified all eight guide disclosures by keyboard, skip-link focus, guide shortcut routing, About content and focus restoration, nested mobile drawer and About dismissal, and no horizontal overflow on the eight main routes at 320 CSS pixels. Production build, TypeScript, focused ESLint and staged whitespace checks passed. Playwright emitted a Node color-environment warning.
- Full accessibility and cross-browser regression review remains for M10.

## M10 · Repository Cleanup, Testing and Review

- Inspected tracked source, tests, assets, configuration and all local Git history. The only PDF path in history is the designated synthetic fixture. The history scan found no extracted-content directories, tracked build caches, environment files, private key markers, or recognized credential token patterns. This was a targeted scan of local history.
- Verified all five original PoC synthetic cases and seven production learning and PDF-limit cases before retiring the PoC. Preserved the PoC source and test baseline in commit `d4b57d3` and the integration history in M4. M10 retained the remaining synthetic assertions in the production tests. Moved the old generated extraction output to ignored local storage at `.local-poc-evidence/`; it was excluded from Git. Removed the unused starter SVGs and unused Recharts dependency. Added ignore rules for academic PDFs while retaining the supplied synthetic fixture.
- All 16 Vitest tests passed with unit discovery isolated from Playwright. ESLint passed without warnings, strict TypeScript passed with unused-symbol checks, the installed dependency tree resolved, and the production build passed.
- Ran all 13 Playwright scenarios on each local production browser engine. Chromium and Firefox passed all 13 on the first run. WebKit initially passed 11, with a skip-link focus failure and a timeout in the revision test. Made the skip-link focus explicit and narrowed the revision locator to the loaded subject workspace. The guide, reading and revision scenarios then passed on all three engines. The suite covered local PDF worker requests, transactional import and deletion rollback, database upgrades, private notes, revision date handling and calendar download, application-only reset and narrow layouts.
- Improved small action-text contrast and named both complementary landmarks on the chapter screen. A temporary axe-core 4.14.1 audit detected one duplicate landmark before the fix and zero violations or incomplete checks across the final 12 audited desktop and mobile states in Chromium. Keyboard and focus behaviour were exercised in Playwright. This is a targeted automated accessibility review.
- Actual Safari devices, manual screen-reader testing, an encrypted PDF fixture and import into external calendar apps remain unverified. No remote or deployment was created.

## M11A · Local Release Preparation

- Finalized local setup and usage instructions, architecture and algorithms, repository guidance, limitations, and a release checklist. The lifecycle table distinguishes completed local work from pending hosted verification.
- Added a GitHub Actions workflow for ESLint, route generation, TypeScript, Vitest, one production build and browser tests on the three verified Playwright engines. Prepared Vercel configuration for the Next.js preset and standardized the Node major at 24.x.
- Locally parsed the workflow YAML and deployment JSON, confirmed manifest and lockfile parity, resolved documentation links, and ran an offline npm install dry run, TypeScript and focused ESLint. Ran one Chromium smoke scenario using Playwright's new production-server mode and the existing M10 build. The smoke passed with Node's existing color-environment notice. Reused the M10 full verification and did not rerun its production build or complete suites.
- At the end of M11A, hosted CI, publication, deployment and competition submission were still pending.

### Final UI animation refinement

- Route navigation now moves content 12 pixels from left to right while fading in over 300 ms. The initial rendered page, sidebar and header keep their positions.
- About rises and fades in over 350 ms, and reverses that motion before native dialog closure. Escape and Close restore focus to the button that opened it, including from the mobile drawer. Reduced motion skips both effects.
- All three focused Chrome Playwright scenarios passed. The checks sampled intermediate position and opacity, verified the stationary shell, checked modal focus and dismissal, and covered switching to reduced motion before reopening About. TypeScript and focused ESLint passed. No production build was repeated.

### Home and About timing follow-up

- Home entries alternate horizontally, use a 1,200 ms non-bouncing ease-out, and start 180 ms apart. The sequence accounts for whether Continue Learning is present.
- About uses one 800 ms motion value for the panel's vertical movement and fade and for the existing backdrop color's opacity. The value reverses on close. Reduced motion applies the final appearance immediately.
- All four focused Chrome checks passed, covering alternating offsets, staggering, stationary shell, intermediate computed backdrop opacity, keyboard focus restoration and reduced-motion reopening. TypeScript and focused ESLint passed. No production build was repeated.

### Home card entrance precision

- Upload Documents starts at minus half its own height. Browse My Subjects starts at minus half its own width, and Continue Learning starts at plus half its own width. All three animate from zero to full opacity with the existing 1,200 ms ease-out and 180 ms stagger. Home clips the moving cards within the content area with clearance for focus outlines.
- Focused Chrome checks passed across the initial run and the targeted rerun. The Home test samples rendered frames before and during travel, checks the half-size distances and stagger, confirms the shell is stationary, and verifies 320 px horizontal overflow and reduced-motion behavior. The About checks passed without a change to its implementation.

Upload Documents was subsequently switched to enter from half its own width on the right. The focused Chrome Home scenario passed with the revised horizontal start, unchanged stagger, and mobile clipping and reduced-motion checks.

## M11B · Production Deployment Verification

Verified on 22 December 2026 using Playwright with Chrome 159.0.8154.113. The run used fresh browser contexts on the live URL and the repository's two-page synthetic fixture, `tests/fixtures/sample-management-notes.pdf`. The Reset All scenario ran in its own context with synthetic records. The checks used the deployed build without a local rebuild.

- **Publication and CI.** Confirmed the repository is public and verified that Quality checks run #1 succeeded for `52630e2` on `main`. The hosted job reported success for ESLint, route types and TypeScript, Vitest, the production build, and Playwright on Chromium, Firefox and WebKit. Public GitHub deployment records did not expose a commit-to-Vercel deployment link. [Public repository](https://github.com/nilsankar-m5/smart-syllabus-revision-tracker) · [Hosted workflow](https://github.com/nilsankar-m5/smart-syllabus-revision-tracker/actions/runs/51063958601)
- **Production access and layout.** Vercel returned HTTP 200 without authentication for Home, My Subjects, Upload Documents, Practice Studio, Revision Planner, Learning Analytics, Data Management and User Guide. Verified sidebar links, collapse and preference restoration at 1440 × 900, plus drawer links, dismissal and no horizontal overflow on the tested routes in Pixel 7 emulation. The About scenario also checked keyboard focus restoration and all eight routes at 320 CSS pixels.
- **Import and reading.** Verified two-page extraction, mandatory review, edited content, new subject creation, reload persistence, source references, and storage of document metadata. The import test also exercised rollback and retry after a simulated IndexedDB write failure. Opened the subject and chapter routes and verified topic navigation, focus mode, personal notes and reading position after reload.
- **Practice and revision.** Verified flashcard reveal, fill-in-the-blank checking and local activity history. Created, started and rescheduled manual sessions. A Hard rating produced the expected first SM-2 interval of one day, with ease 2.36. Verified the recommendation reopened the correct flashcard. Downloaded and inspected the `.ics` file for both manual sessions.
- **Analytics and data.** Confirmed subject and chapter exploration and counts based on recorded actions. Verified the storage overview, subject deletion and exact typed `DELETE` confirmation. Reset cleared application records while preserving unrelated test storage.
- **Worker and browser diagnostics.** Both desktop and mobile emitted a same-origin PDF.js worker event and extracted two pages without any cross-origin requests in the probe. A direct request to the worker asset returned HTTP 200 with a JavaScript content type. Recorded the PDF.js TrueType warning `TT: undefined function: 21`, cancelled Next.js prefetch/icon requests during navigation, and one unattributed mobile console 404 that did not recur on the diagnostic rerun. The declared SVG icon returned 200 and a direct request to the conventional `/favicon.ico` path returned 404. No uncaught page exceptions or workflow-blocking network failures were observed. Playwright also printed a Node color-environment notice.
- **Node.js override.** `package.json` sets `engines.node` to `24.x`, which takes precedence over the Vercel Project Settings selection. The dashboard selection and exact build/runtime versions are outside the evidence available from the public response. Configuration was reviewed without changes. [Vercel Node.js version precedence](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions#version-overrides-in-packagejson)
- **Readiness.** All seven selected live Chromium scenarios passed. The verified workflows are ready for competition submission review. Live Firefox, WebKit and physical mobile devices, external calendar import, preview deployment, and the exact production deployment commit remain unverified. Competition submission is pending Engineer approval.

## M12 · On-Demand Sample Experience

- Prepared `src/lib/learning/sample-management-draft.ts` ahead of time by running `extractPdf` and `buildImportDraft` on the original 170,047-byte synthetic fixture. The resulting draft contains two chapters, three topics, three flashcards, three fill-in-the-blank exercises and source-page metadata.
- **Try Sample** inserts the prepared content into IndexedDB and opens My Subjects. The reserved subject ID is checked inside the write transaction, including when two tabs try to add the sample. First visits and resets leave sample creation to the user. The separate **Download sample PDF** link downloads the original file. Personal PDF imports retain mandatory review.
- Reset still requires `DELETE` and atomically clears the application stores, including sample content and progress. Retained the preview's version 6 schema for browsers that already opened it. [Physical schema](database-schema.md#version-6--sample-compatibility)
- Reproduced Next.js's unrendered-segment insight for `src/app/page.tsx` in development. The layout's client startup gate returned a status in place of its route children during prerendering, so Next.js could not validate Home. Removing that gate lets the layout render Home in the static shell with Cache Components, Partial Prefetching and validation still enabled.
- Updated the README, User Guide and Data Management wording to explain the on-demand sample and reset behavior.
- Ten focused Chrome Playwright scenarios passed against the local production build. They covered the Home shell with JavaScript disabled, Home animations, concurrent sample insertion with zero PDF requests and workers, reload persistence, reading and practice, the byte-identical download at 320 CSS pixels, the personal import review gate, and reset rollback and fresh insertion. The development probe verified direct Home HTML and the User Guide → Home → Upload Documents → Home navigation without the dropped-segment diagnostic or browser errors.
- All seven focused Vitest checks passed, as did ESLint, TypeScript and the production build. The isolated development probe used a fallback font because it could not reach the Inter font endpoint.

### Final UI refinements

- Centered the About book icon, title, version and introduction. Retained the left-aligned developer details, circled Info icon and modal animation. The portfolio link opens in a new tab with `target="_blank"` and `rel="noopener noreferrer"`. A focused Playwright probe used an intercepted destination response to verify the target URL, the absence of an opener, and continued access to the About modal in the original tab.
- Upload Documents enters from the left and Browse My Subjects from the right, each starting at half its own width. Browse My Subjects is clipped within its grid cell while it moves, with clearance for focus outlines. Continue Learning keeps its entrance. All three retain the 1,200 ms ease-out and 180 ms stagger, with entrances skipped under reduced motion.
- Reviewed Home and About captures at 1440 px and 320 px. All six focused Chrome Playwright scenarios passed against the local production build, covering animation direction and stagger, overflow, reduced motion, modal focus restoration, Try Sample and Reset All Data. Focused ESLint, TypeScript and the production build passed.

### Release status

- Final release preparation verified 16 relative documentation links and both release URLs as written. The two focused Chrome Playwright checks passed for keyboard navigation in the revised User Guide and the About modal, including the portfolio link attributes. Focused ESLint and TypeScript passed. The earlier local production build and broader focused results were reused.
- The staged release review found no recognized credential patterns or private or generated build paths. The only tracked PDF matched the previously committed synthetic fixture byte for byte.
- M12 was initially verified locally before publication. The final hosted and production results follow below.

### Final production and competition submission audit

Audited on 22 December 2026 against public `main` at `1b1a7870aedfd4ceb84e6218c948700136ff918a`, which matched the local checkout. Production verification used Chrome Playwright with fresh contexts and synthetic records. The reset ran in an isolated context. No local build was run for this audit.

- **Hosted CI.** Quality checks run #2 completed with failure at 14:45:08 UTC. Install, ESLint, route types and TypeScript, all 16 unit tests, production build, and browser installation succeeded. The authenticated job log confirmed that Chromium passed 17 of 18 browser tests. The shell loop stopped at the Chromium failure before running Firefox or WebKit. The exact failure and correction are recorded below. [Failed workflow](https://github.com/nilsankar-m5/smart-syllabus-revision-tracker/actions/runs/51085513014) · [Hosted job](https://github.com/nilsankar-m5/smart-syllabus-revision-tracker/actions/runs/51085513014/job/157741561927)
- **Production.** The Vercel commit status for `1b1a787` changed from pending to success at 14:42:54 UTC. The public production URL responded HTTP 200 from Vercel and served the verified M12 sample and About behavior. The public deployment overview did not expose the production alias mapping or runtime Node version. [Commit status](https://github.com/nilsankar-m5/smart-syllabus-revision-tracker/commit/1b1a7870aedfd4ceb84e6218c948700136ff918a) · [Vercel deployment](https://vercel.com/nilsankar-m5/smart-study/AA5e7DRH1RAhk1LDs78gPT5tEEb4) · [Production site](https://smart-study-nine-delta.vercel.app/)
- **Live sample and reset.** Verified one sample subject after simultaneous Try Sample clicks in two tabs, with no sample PDF requests or worker creation during insertion. Verified persistence after reload, sample reading and practice, and the separate 170,047-byte PDF download matching the synthetic fixture. Reset rejected incorrect confirmation, rolled back a simulated write failure, and cleared personal and sample records while preserving unrelated browser storage. Try Sample then loaded a fresh copy. The live favicon also returned HTTP 200.
- **Live About and motion.** Verified the centered About introduction, left-aligned developer details, circled Info icon, desktop and mobile focus restoration, and live portfolio link. The link opened a new tab at the expected address, returned HTTP 200, and had no opener. The Home checks verified entrance directions, stagger, clipping, no horizontal overflow at 320 px, and reduced motion. The first combined run passed five of six scenarios. One scenario timed out waiting for the transient Home-to-Guide route animation. The exact scenario passed on rerun. A separate frame capture after hydration measured 18 animated frames on that route and independently verified About entrance, exit, reduced motion, and restored focus. The live timeout does not identify the failing hosted assertion.
- **Submission documentation.** All five relative documentation links in the published README returned HTTP 200, including AGENTS.md, the Evidence Pack, architecture, schema and release checklist. The README contains the two public URLs and commands for setup, lint, route generation, TypeScript, Vitest, a build and Playwright. Its statement that M12 is pending publication predates the verified M12 deployment. The lifecycle table covers all eight stages. Earlier model and reasoning settings are still unavailable in the recorded evidence. The organizer's public page describes submission, and the participant-specific submission form was outside this audit. [Published README](https://github.com/nilsankar-m5/smart-syllabus-revision-tracker/blob/1b1a7870aedfd4ceb84e6218c948700136ff918a/README.md) · [Build with Codex program](https://www.geeksforgeeks.org/build-with-codex)
- **Readiness.** The failed M12 hosted browser step is the release audit blocker. The audit update remains local pending review. Live Firefox, WebKit and physical mobile verification, preview verification, and import into external calendar apps remain outside the verified scope.

### Hosted Chromium failure investigation

- The authenticated log identified `moves only route content and reverses the About entrance before restoring focus` in `tests/e2e/application-completion.spec.ts`. On deployed commit `1b1a787`, the wait at line 94 timed out at 30 seconds while requiring the User Guide heading and an intermediate main-content frame with negative horizontal translation and opacity below 1. The test stopped before checking the About modal. [Hosted job](https://github.com/nilsankar-m5/smart-syllabus-revision-tracker/actions/runs/51085513014/job/157741561927#step:10:10)
- The test could click the server-rendered link before hydration. Holding client scripts reproduced a full document navigation to User Guide with zero animated route frames. Once hydrated, the same link produced a client-side navigation with animated frames. The hosted log did not record whether its click reloaded the document or its post-click observer missed the transition.
- The test now waits for Home's client-rendered card entrance to finish and starts watching for the animated frame as it clicks User Guide. The frame predicate, existing timeouts and modal checks are unchanged. The correction changes the test only.
- The corrected Chromium scenario passed three consecutive runs against the unchanged live M12 deployment. With client scripts deliberately held and then released, the readiness-gated probe stayed in the same document and captured 18 animated User Guide frames. Focused ESLint, TypeScript and `git diff --check` passed. No local rebuild or hosted rerun was needed for this focused check.
- The README now records that M12 is live. The investigation and correction await approval and a new hosted run. The failed run remains the latest hosted result, and this correction has not been pushed or deployed.
