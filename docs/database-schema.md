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
