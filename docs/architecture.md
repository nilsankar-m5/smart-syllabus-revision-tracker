# Architecture and algorithms

## Application boundaries

Next.js App Router provides routes and a shared layout. React, Tailwind and Motion implement the approved light theme. Feature components in `src/features/` use repositories in `src/lib/db/` for data access. PDF processing and IndexedDB operations run in the browser. Production hosting serves the application and its bundled worker. It does not receive student PDFs, notes or learning activity.

Dexie opens a versioned IndexedDB database on demand. The [physical schema](database-schema.md) describes its stores and indexes. Relationships are checked by repositories and related writes run in transactions. Cascading deletes operate on the selected hierarchy. Reset clears application-owned tables, including the sample and its history, in one transaction and restores the sidebar preference.

## PDF import and practice generation

1. Check the file signature and enforce 10 MB, 100 pages and 200,000 extracted Unicode characters. Reject unreadable, encrypted or textless documents with user-facing feedback.
2. Bundle the PDF.js worker locally. Reconstruct lines from glyph coordinates, retain physical pages and labels, and clean recurring page margins and supported line wraps.
3. Detect explicit and numbered headings from text and geometry. Extract glossary pairs and explicit definitions, and match existing numbered questions to available source answers. Ambiguous results are flagged for review. Practice generation is deterministic and uses source text.
4. Require confirmation after editable review. Save approved document metadata, chapters, topics and selected practice items in one transaction. Raw PDF bytes and glyph data stay transient.

The production engine lives in `src/lib/pdf/` and `src/lib/learning/`. The temporary PoC was retired after verification in M10. Its baseline remains in Git history at `d4b57d3`.

**Try Sample** uses a predefined draft generated from `public/samples/sample-management-notes.pdf` with the same extraction and learning engine. The browser inserts the draft into IndexedDB without downloading or parsing the PDF. The transaction checks a reserved subject ID to prevent duplicate copies. **Download sample PDF** serves the original fixture separately. After a reset, Try Sample can insert a fresh copy.

Answer checking applies Unicode normalization, case folding and whitespace normalization, then compares the saved wording. It records activity without storing the typed response or evaluating conceptual understanding.

## Reading, analytics and revision

The reader persists a fractional scroll position per section. Notes are separate records. Exploration counts current topics with a reading record for non-empty study text. Overview opens contribute to sections opened and are separate from topic counts. Practice analytics count distinct flashcards revealed and non-empty fill-in-the-blank checks. The note total reflects saved personal notes.

Classical SM-2 maintains repetition count, ease factor, interval and a recommended date per flashcard. Recall ratings are Again 1, Hard 3, Medium 4 and Easy 5. Ease starts at 2.5 with a minimum of 1.3. Successful intervals start at one and six days, then round up the previous interval multiplied by the prior ease. Again resets the success count and schedules a one-day retry. Date arithmetic advances local calendar dates without applying a 24-hour duration across daylight-saving boundaries.

Manual revision sessions have their own record type. Rescheduling updates the existing record transactionally. Calendar export writes all-day events with stable IDs and an exclusive end date. Optional duration is carried in the event description. [iCalendar specification](https://www.rfc-editor.org/rfc/rfc5545.html)
