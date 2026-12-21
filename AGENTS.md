<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->


# Smart Syllabus & Revision Tracker

## 1. Project Identity

- Project: Smart Syllabus & Revision Tracker
- Developer: H Nilsankar Singha
- Development identity: Nilsankar's Lab
- Website: https://nilsankar.vercel.app/
- GitHub account: nilsankar-m5
- Competition: GeeksforGeeks × OpenAI Build with Codex

## 2. Project Objective

Build a local-first, document-driven learning application that helps students organize syllabuses, read study materials, practise concepts, plan revisions and understand their learning activity.

The application must provide a calm, supportive learning environment without unnecessary academic pressure.

## 3. Development Methodology

Follow the Build While Learning methodology:

- Strategic: Understand the problem and establish requirements.
- Tactical: Establish UI/UX, architecture, algorithms and implementation plans.
- Operational: Implement, test, review, document and deploy.

Strategic and tactical decisions have been approved by the Engineer.

Do not independently expand the approved scope.

Implement only the assigned milestone. Report results and wait for approval before proceeding to another milestone.

## 4. Approved Technology Stack

- Next.js with App Router
- React
- TypeScript
- Tailwind CSS
- IndexedDB
- Dexie.js
- Dexie React Hooks
- PDF.js through pdfjs-dist
- Lucide React
- Motion (formerly Framer Motion)
- Vitest
- Playwright
- GitHub Actions
- Vercel

Use the installed package versions and relevant local documentation.

Do not introduce additional dependencies without justification and approval.

Do not reinstall or recreate the existing Next.js project unnecessarily.

## 5. Architecture

Use a modular, local-first architecture consisting of:

### Presentation Layer

Next.js, React components, Tailwind CSS and Motion.

### Application Logic Layer

- PDF processing engine
- Deterministic learning engine
- Revision scheduling engine
- Learning analytics
- Subject and content management
- Calendar export

### Local Data Layer

IndexedDB accessed through Dexie.js.

Keep database operations separate from presentation components.

Browser-dependent APIs must execute within appropriate client-side boundaries.

No separate backend server is required.

## 6. Scope Restrictions

Do not implement:

- User registration or authentication
- External databases
- Cloud synchronization
- LLM or AI API integration
- OCR
- Email or SMS notifications
- Background notification services
- Dark theme or theme toggle
- Subscription or payment systems
- Rankings or competitive leaderboards
- Academic failure indicators
- JSON backup and restore

Do not permanently store raw PDF files.

Do not introduce unapproved features.

## 7. Design References

The design/ directory contains 15 approved Figma PNG references exported at 2x resolution.

Inspect the relevant references before implementing each screen.

The approved design references include:

1. Design System
2. Home - Expanded Sidebar
3. Home - Collapsed Sidebar
4. Upload Documents
5. My Subjects
6. Subject Workspace
7. Chapter Workspace
8. Focus Reading Mode
9. Practice Studio - Flashcards
10. Practice Studio - Fill in the Blanks
11. Revision Planner
12. Learning Analytics
13. Data Management
14. User Guide
15. About Modal

Use the references as the primary visual specification.

Do not recreate the application using generic dashboard templates.

Sample content and numerical values in the references are illustrative, not production data.

Where older visual references conflict with approved requirements in this file, follow this file.

In particular, omit any theme toggle shown in the references.

## 8. Design System

Use the approved Modern Slate & Indigo light theme.

### Colour Palette

- Application background: #E8ECF2
- Sidebar: #DFE5EF
- Card surface: #F2F4F8
- Primary accent: #596BB0
- Primary text: #303B50
- Secondary text: #738096
- Border: #D3DAE6
- Selected navigation: #CBD5ED
- Blue card: #DCE3F5
- Amber card: #EEE3D5
- Teal card: #D9E9E6
- Progress indicator: #659E98

### Typography and Layout

- Use Inter typography.
- Maintain consistent spacing and rounded cards.
- Use Lucide icons.
- Display numerical counters in black where applicable.
- Use subtle Motion animations.
- Respect reduced-motion preferences.
- Maintain accessible text contrast.
- Support desktop, tablet and mobile layouts.

Do not introduce dark backgrounds, excessive gradients or unnecessary decorative animations.

## 9. Navigation and Application Layout

Implement a collapsible sidebar containing:

- Home
- My Subjects
- Practice Studio
- Revision Planner
- Learning Analytics
- Data Management
- User Guide
- About

Place the sidebar toggle inside the sidebar near the project identity.

The collapsed sidebar must retain the project logo and navigation icons.

Provide accessible labels and tooltips.

The main content area must expand when the sidebar collapses.

Use a responsive navigation drawer on smaller screens.

Persist appropriate sidebar preferences locally.

About must open as a modal.

## 10. Home

The Home screen must include:

- Welcome message
- Prominent Upload Documents action
- Browse My Subjects action
- Continue Learning when previous reading activity exists
- User Guide shortcut

Do not display overdue revision counters, compulsory targets or academic pressure indicators.

Home and My Subjects must remain separate screens.

## 11. Document Upload and Processing

Support PDF documents containing selectable text.

Require:

- Subject name
- Subject remarks
- Document type
- PDF selection

Allow existing subject selection or creation of a new subject.

Document types include syllabus and study notes.

Processing pipeline:

1. Validate document.
2. Extract text and page metadata.
3. Clean recurring headers and footers.
4. Detect document structure.
5. Extract definitions, glossary entries and existing questions.
6. Generate deterministic practice items.
7. Present editable results for manual review.
8. Save approved content locally.

Approved limits:

- Maximum file size: 10 MB
- Maximum pages: 100
- Maximum extracted characters: 200,000

Reject documents exceeding limits with clear messages.

Do not silently truncate content.

Handle encrypted, corrupted, scanned and unsupported PDFs gracefully.

Bundle the PDF.js worker locally rather than depending on an external CDN.

Preserve source page references where available.

Do not persist the raw PDF.

## 12. Learning Engine Integration

The browser-compatible learning engine and PDF pipeline live in `src/lib/learning/` and `src/lib/pdf/`. Preserve validated extraction and processing behaviour using the production tests in `tests/unit/` and `tests/e2e/`.

The temporary PoC was removed in M10. Its source and synthetic tests remain available in commit `d4b57d3`. Keep any local PoC output out of Git.

The engine must support:

- PDF text extraction
- Text cleaning
- Numbered heading detection
- Chapter and subsection identification
- Glossary extraction
- Definition extraction
- Existing question extraction
- Source answer matching
- Deterministic flashcards
- Deterministic fill-in-the-blank questions
- Ambiguity and review flags

Prefer existing source questions and definitions where appropriate.

Do not fabricate missing answers or claim semantic understanding.

Do not hardcode subject-specific content.

The PoC was validated against one academic PDF. Broader document compatibility remains to be tested.

Graphical formulas, scanned pages and complex layouts may not be fully extractable.

Manual review is mandatory before saving extracted learning materials.

## 13. Subject and Reading Workspace

Maintain the hierarchy:

Subject -> Chapter -> Topic

My Subjects must display subject cards and support subject creation, editing and deletion.

The Subject Workspace must provide:

- Units and Topics
- Study Notes
- Practice
- Revision Planner
- Add Material
- Add Unit

The Chapter Workspace must provide:

- Chapter title
- Topic navigation
- Read
- Practise
- My Notes
- Previous and Next navigation
- Focus Reading Mode

Focus Reading Mode must collapse chapter navigation and reading controls to maximize the content area.

Preserve chapter identity, previous/next navigation and reading position.

Keep personal notes separate from original extracted content.

## 14. Practice Studio

Support:

- Flashcards
- Fill-in-the-blank questions
- Subject and chapter selection
- Answer reveal
- Answer checking
- Previous and next navigation
- Manual creation and editing
- Deletion of practice items

Use deterministic generation and source-derived answers.

Provide neutral feedback.

Do not claim that simple answer matching evaluates conceptual understanding.

Allow users to inspect and correct generated practice items.

## 15. Revision Engine

Implement the classical SM-2 algorithm as a pure, testable TypeScript module.

SM-2 operates at the individual flashcard level.

Approved recall ratings:

- Again: 1
- Hard: 3
- Medium: 4
- Easy: 5

Maintain:

- Repetition count
- Ease factor
- Revision interval
- Next recommended revision date

Use classical SM-2 rules rather than arbitrary interval multipliers.

Use an initial ease factor of 2.5 and a minimum ease factor of 1.3.

Successful repetitions use initial intervals of one and six days, followed by intervals calculated using the ease factor.

A quality rating below 3 resets successful repetition count and schedules a short retry interval according to the algorithm.

Define and test interval rounding and date-handling behaviour.

Keep the algorithm independent of UI and database code.

## 16. Revision Planner

Provide voluntary subject-wise and chapter-wise revision planning.

Support:

- Subject selection
- Chapter selection
- All chapters option
- Preferred revision date
- Session creation
- Rescheduling
- Session deletion
- Starting a session at any time
- Recommended flashcard revisions
- ICS calendar export

Manual revision sessions and automatic SM-2 scheduling are distinct concepts.

Rescheduling must not delete an existing session before the replacement is successfully saved.

Do not introduce overdue warnings, compulsory study targets or failure indicators.

Calendar export must not require external calendar authentication.

## 17. Learning Analytics

Provide descriptive learning activity rather than academic performance judgments.

Include:

- Subject selection
- Syllabus exploration
- Topics explored
- Chapter-wise exploration
- Flashcards practised
- Personal notes created

Use actual locally recorded activity.

Do not populate production analytics with hardcoded figures.

Define measurable exploration criteria before implementing analytics.

Exploration does not imply mastery.

Do not implement rankings, failure indicators or predictive academic scores.

## 18. Database

Use Dexie.js and IndexedDB.

Approved conceptual object stores:

- subjects
- chapters
- topics
- documents
- notes
- practice_items
- revision_schedules
- learning_logs
- settings

Every record must have a unique identifier.

Maintain explicit relationships between associated records.

Use TypeScript interfaces for persisted entities.

Define appropriate indexes and database versioning.

Distinguish manual revision sessions from flashcard scheduling records.

Use transactions for related writes and cascading deletion.

Document the physical schema before implementing it.

Do not create redundant stores without justification.

## 19. Data Management and Privacy

Provide:

- Local storage explanation
- Storage overview
- Stored subjects
- Individual subject deletion
- Reset All Data

Deleting a subject must remove its associated records without affecting unrelated subjects.

Reset All must require explicit confirmation by typing DELETE.

Clear application-owned data and reset application state.

Do not clear unrelated browser storage.

Explain that browser data may be lost if site storage is cleared.

Do not upload student documents or learning activity to external services.

Do not claim permanent data retention.

## 20. User Guide and About

User Guide must cover:

- Getting Started
- Uploading Documents
- Organizing Subjects
- Reading and Focus Mode
- Practising Concepts
- Planning Revision
- Understanding Learning Analytics
- Data and Privacy

Update the guide to reflect actual implemented functionality.

About must be a modal containing:

- Project name
- Application version
- Project description
- Designed and Developed by H Nilsankar Singha
- Nilsankar's Lab
- Explore. Experiment. Discover.
- https://nilsankar.vercel.app/
- Local-first and privacy-focused description
- Copyright 2026

Use the approved muted indigo accent for the Nilsankar's Lab text.

## 21. Project Structure

Maintain the following modular structure where applicable:

    design/
    docs/
    src/
      app/
      components/
        layout/
        ui/
      features/
        subjects/
        reading/
        practice/
        revision/
        analytics/
        data-management/
        upload/
      lib/
        db/
        pdf/
        learning/
        revision/
        calendar/
        analytics/
      types/
    tests/
      unit/
      e2e/
      fixtures/
    .github/
      workflows/
    next.config.ts
    playwright.config.ts
    vitest.config.mjs
    vercel.json

Keep business logic independent of UI components.

Avoid unnecessary abstractions and excessive file fragmentation.

## 22. Implementation Milestones

M1 - Project Foundation
- Verify existing Next.js installation.
- Verify TypeScript and dependencies.
- Inspect design references and PoC.
- Verify Git configuration.
- Establish project documentation.

M2 - UI Foundation
- Design tokens, layout, sidebar, navigation and Home.
- Responsive behaviour and reusable UI components.

M3 - Database and Subject Management
- Physical schema, repositories and subject CRUD.
- Chapter and topic management.

M4 - PDF and Learning Engine
- Browser-compatible PoC integration.
- Extraction, cleaning, structure detection and manual review.

M5 - Reading Workspace
- Subject workspace, chapter reading, focus mode and notes.

M6 - Practice Studio
- Flashcards, fill-in-the-blanks and practice history.

M7 - Revision Planner
- SM-2, manual revision sessions and ICS export.

M8 - Analytics and Data Management
- Learning activity, storage overview, deletion and Reset All.

M9 - Application Completion
- User Guide, About, accessibility and responsive refinements.

M10 - Testing and Review
- Integration tests, browser tests and regression verification.
- Codex code review and issue resolution.

M11A - Local Release Preparation
- Final README, architecture, algorithm documentation, and Evidence Pack.
- Local GitHub Actions and Vercel configuration, release limits and checklist.

M11B - Publication and Deployment
- Engineer-approved GitHub publication and hosted CI verification.
- Vercel preview, production release and competition submission.

Do not proceed beyond the assigned milestone without approval.

## 23. Testing and Verification

Use Vitest for deterministic business logic and Playwright for browser workflows.

Test important behaviours including:

- PDF validation and extraction
- Heading detection
- Practice generation
- SM-2 calculations
- Database transactions
- Cascading deletion
- Data persistence after reload
- Subject management
- Reading and focus mode
- Revision rescheduling
- Reset All confirmation
- Responsive navigation

Use synthetic, non-confidential test data.

Use isolated browser contexts and test databases where appropriate.

Never reset actual user data during automated tests.

Run relevant tests for each assigned task.

Perform full regression and production build verification at appropriate integration and release milestones.

Do not claim that unexecuted tests passed.

Report actual failures, warnings and unverified functionality.

## 24. Codex Resource Management

Conserve Codex usage without reducing engineering quality.

- Inspect only relevant files.
- Reuse existing validated functionality.
- Combine closely related tasks.
- Avoid repeated installation and initialization.
- Avoid unnecessary full builds.
- Avoid redundant test execution.
- Avoid unrelated refactoring.
- Avoid excessive terminal output.
- Avoid repeating completed work.
- Use reasoning effort appropriate to task complexity.

The Engineer may perform manual visual or runtime verification.

Run focused automated checks where necessary.

Never skip essential verification solely to conserve resources.

## 25. Git and GitHub

Use the GitHub account nilsankar-m5 exclusively for this project.

Repository-local Git identity:

    user.name=nilsankar-m5
    user.email=368226792+nilsankar-m5@users.noreply.github.com

Never modify global Git configuration.

Verify the active repository, branch, local author identity and remote before Git operations.

Git author identity does not establish GitHub authentication.

Verify GitHub authentication separately before creating a remote repository or pushing.

Do not modify other repositories or account configurations.

Create meaningful commits representing actual development work.

Do not fabricate commit history or competition evidence.

Do not force-push or rewrite published history without approval.

Never commit:

- Credentials
- API keys
- Environment secrets
- Original academic PDFs
- Copyrighted extracted study content
- Personal student data
- node_modules
- Build caches
- Sensitive test artifacts

Inspect staged changes before committing.

Use a public repository for competition submission after verifying that its contents are safe to publish.

## 26. Competition Lifecycle

Maintain genuine evidence for all eight stages:

1. Understand
2. Plan
3. Build
4. Test
5. Review
6. Document
7. Ship
8. Automate

Preserve evidence of:

- Problem definition
- Strategic decisions
- Approved UI designs
- Architecture decisions
- Implementation milestones
- Relevant Codex capabilities
- Actual models and reasoning effort used
- Test results
- Review findings
- Documentation
- Deployment
- CI automation

Maintain the Codex Evidence Pack in docs/.

Do not invent model names, reasoning settings, test results or tool usage.

Document only actual work performed.

## 27. Milestone Completion Report

At the end of every assigned milestone, report:

- Milestone identifier and status
- Work completed
- Important files created or modified
- Implementation decisions
- Verification performed
- Actual test results
- Known limitations
- Blockers and unresolved issues
- Git commit information, if applicable
- Recommended next milestone

Keep reports concise and evidence-based.

Stop after reporting and wait for Engineer approval.

## 28. Authority and Change Control

The Engineer retains final approval authority over project scope, architecture, UI, implementation milestones and release decisions.

Do not silently override approved decisions.

If a requirement conflicts with installed framework behaviour, explain the conflict and propose the smallest appropriate resolution.

If important information is missing, inspect available project references before requesting clarification.

Do not implement speculative features.

Prioritize correctness, maintainability, privacy, accessibility and a reliable working result.
