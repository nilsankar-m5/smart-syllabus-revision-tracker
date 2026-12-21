import { getDatabase } from "./database";
import { SyllabusError } from "./syllabus-input";

export function readStorageOverview() {
  const db = getDatabase();
  return db.transaction("r", db.tables, async () => {
    const subjects = await db.subjects.orderBy("createdAt").toArray();
    const counts = new Map<string, number>();
    let documents = 0;
    await db.documents.orderBy("subjectId").eachKey((key) => {
      const id = String(key);
      counts.set(id, (counts.get(id) ?? 0) + 1);
      documents++;
    });

    let bytes = 0;
    const encoder = new TextEncoder();
    for (const table of db.tables) {
      await table.each((record: unknown) => {
        bytes += encoder.encode(JSON.stringify(record)).byteLength;
      });
    }

    return { subjects: subjects.map(({ id, name }) => ({ id, name, documents: counts.get(id) ?? 0 })), documents, bytes };
  });
}

export async function resetStudyData(confirmation: string) {
  if (confirmation !== "DELETE") throw new SyllabusError("Type DELETE to confirm.");
  const db = getDatabase();
  await db.transaction("rw", db.tables, async () => {
    for (const table of db.tables) await table.clear();
  });
}
