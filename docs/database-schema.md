# Dexie physical schema

M3 opens the browser-local IndexedDB database `smart-syllabus-revision-tracker` through Dexie schema version 1. Dexie creates it on the first browser operation. The database starts empty.

| Store | TypeScript interface | Dexie indexes | Relationship |
| --- | --- | --- | --- |
| `subjects` | `Subject { id: string; name: string; remarks: string; createdAt: number }` | `id, createdAt` | Root of the syllabus hierarchy |
| `chapters` | `Chapter { id: string; subjectId: string; title: string; createdAt: number }` | `id, subjectId` | `subjectId` references `subjects.id` |
| `topics` | `Topic { id: string; chapterId: string; title: string; createdAt: number }` | `id, chapterId` | `chapterId` references `chapters.id` |

Each `id` is a generated UUID string and the primary key. Timestamps are milliseconds since the Unix epoch. Lists use creation order with the ID as the tie-breaker. Chapters and topics use parent indexes for lookup. The repository derives chapter counts from actual stored chapters. It trims all input, requires a name or title of 1–120 characters, and allows an optional subject remark of up to 1,000 characters for manual subject creation. Duplicate display names are allowed and records are identified by UUID.

IndexedDB foreign keys are enforced by the repository. Child creation checks the parent in the same read-write transaction as insertion. Chapter deletion removes its topics in one transaction. Subject deletion removes the subject, its chapters, and topics under those chapters in one transaction. A failed operation rolls back its entire transaction. Workspace and list reads use read transactions across their relevant stores.

Documents, notes, practice items, revision schedules, learning logs and settings are reserved for their owning milestones. Their migrations must extend the schema version and the deletion paths for related records. Manual sessions and automatic flashcard schedules will use distinct record types. The existing sidebar preference remains in localStorage.

## Version 2 · Reviewed PDF imports

Version 2 adds two stores and extends the existing chapter and topic interfaces with optional fields. Version 1 rows retain their shape and remain readable.

| Store | Interface and key fields | Dexie indexes |
| --- | --- | --- |
| `documents` | `StudyDocument` has a UUID `id`, `subjectId`, `fileName`, document `type`, `remarks`, physical page numbers and optional page labels in `pages`, and `createdAt`. | `id, subjectId` |
| `practice_items` | `PracticeItem` has a UUID `id`, `subjectId`, `documentId`, `chapterId`, optional `topicId`, `kind`, `prompt`, `answer`, question and answer source pages, and `createdAt`. | `id, subjectId, chapterId, topicId` |
| `chapters`, `topics` | Imported rows add `documentId`, reviewed `text`, physical `sourcePages`, and `sourceOrder` to preserve order within an import. | Unchanged |

A reviewed import writes the subject (creating it or updating its remarks), document, chapter, topic and practice rows in one transaction. Topic ancestry resolves to subject through its chapter. Every practice item is associated with the imported document and its reviewed chapter, and with a topic when available. The document stores page metadata. Approved text is stored in the chapter and topic records. Raw PDF bytes and transient PDF.js glyph data are never persisted.

Subject deletion removes its imported documents and practice. Chapter or topic deletion removes its associated practice. The document record stays attached to the subject when an individual chapter or topic is removed.

## Version 3 · Reading activity and personal notes

| Store | Interface and key fields | Dexie indexes |
| --- | --- | --- |
| `notes` | `PersonalNote` has a UUID `id`, `subjectId`, `chapterId`, optional `topicId`, `body`, `createdAt` and `updatedAt`. | `id, subjectId, chapterId, topicId` |
| `learning_logs` | `ReadingActivity` has a stable `id` per reading target, `kind: "reading"`, `subjectId`, `chapterId`, optional `topicId`, `firstViewedAt`, `lastViewedAt`, and fractional `progress` between 0 and 1. | `id, subjectId, chapterId, topicId, lastViewedAt` |

An exploration record is created when the Read panel renders non-empty imported text for a chapter overview or topic. Revisiting updates that record without creating duplicate explorations. This measures opening available reading material. Note creation can be counted from the stored notes and their creation timestamps. Reading progress describes scroll position within the active reading panel. Home resumes the latest reading target by `lastViewedAt`. Subject, chapter and topic deletion removes their notes and reading records in the same transaction as their other dependent data. Existing imported text and practice rows require no migration.

## Version 4 · Practice Studio

Manual `PracticeItem` records use the existing `practice_items` store and its chapter and subject indexes. Their `documentId` is absent and page arrays are empty. Editing an imported item changes only the prompt and answer and retains document and page references.

`learning_logs` now accepts `ReadingActivity | PracticeActivity`, distinguished by `kind`. `PracticeActivity` stores a UUID `id`, `subjectId`, `chapterId`, optional `topicId`, `practiceItemId`, the item `itemKind`, an `action` of `reveal` or `check`, and `occurredAt`. It stores no submitted text or evaluation result. The store adds a `practiceItemId` index so removing an item can remove its activity in the same transaction. Practice events omit `lastViewedAt` and do not enter the reading resume index. Existing imported items and reading logs stay readable.

## Version 5 · Revision scheduling

The `revision_schedules` store uses `id, subjectId, chapterId, topicId, date`. Each record has an explicit kind.

- `ManualSession` has a UUID ID, subject, optional chapter, preferred local calendar date, optional duration in minutes, creation/update timestamps and calendar sequence. Rescheduling updates that record in place within a transaction. Export uses its stable ID and sequence.
- `FlashcardSchedule` has a stable ID prefixed with `flashcard:` derived from the individual practice item ID. It records subject, chapter, optional topic, SM-2 repetition count, ease factor, interval in days, next recommended date, last reviewed calendar date and last quality. Only flashcard items are eligible.

Dates use sortable `YYYY-MM-DD` calendar strings. Adding days uses UTC calendar arithmetic on the local date captured at the time of rating, independent of daylight saving changes. The first two successful intervals are one and six days. Subsequent intervals round up using the prior ease factor. A rating below 3 resets repetitions and recommends the next calendar day. Ease updates after every rating and is floored at 1.3. Deletion of a subject, chapter, topic or flashcard removes the corresponding revision records transactionally. Calendar exports contain manual plans as all-day events. Optional duration is included in the event description.

## M8 · Analytics and data management

No schema migration is required. An explored topic is a currently stored topic with a reading log for that topic in its chapter. The reader only writes such logs when it opens non-empty study text. One topic counts once, even after multiple visits. Subject and chapter exploration divide explored topics by all current topics in that scope. Chapter overview visits count toward distinct reading sections opened and do not add explored topics. A practised flashcard is a distinct item with a flashcard reveal event. Fill-in-the-blank activity counts non-empty check events. Personal notes are counted from current note rows.

The storage estimate sums the UTF-8 size of JSON-encoded application records and excludes IndexedDB overhead. Reset clears all tables in the application database in one transaction and restores the sidebar preference separately. Unrelated browser storage is outside the reset.

## Version 6 · Sample compatibility

The `settings` store with primary key `id` is retained for browsers that ran the M12 development preview. The on-demand sample uses the existing study tables and the reserved subject ID `sample-management-notes`. Its import transaction checks that ID before writing. Existing subjects and activity require no migration.

Reset clears every application table, including any sample and preview settings. Choosing Try Sample later inserts a fresh copy.
