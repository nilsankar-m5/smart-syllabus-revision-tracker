# Codex Evidence Pack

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
