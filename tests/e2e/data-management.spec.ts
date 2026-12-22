import { expect, test, type Page } from "@playwright/test";

const stores = ["subjects", "chapters", "topics", "documents", "practice_items", "notes", "learning_logs", "revision_schedules", "settings"];

async function seed(page: Page) {
  await page.goto("/data-management");
  await expect(page.getByText("No subjects are stored in this browser.")).toBeVisible();
  await page.evaluate(async (tables) => {
    const open = (name: string, unrelated = false) => new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name);
      request.onupgradeneeded = () => {
        if (unrelated) request.result.createObjectStore("preferences").put("keep", "sentinel");
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const external = await open("other-application-test-storage", true);
    external.close();
    localStorage.setItem("another-app-test-preference", "keep");
    sessionStorage.setItem("another-app-session-preference", "keep");
    const db = await open("smart-syllabus-revision-tracker");
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(tables, "readwrite");
      const insert = (table: string, value: object) => tx.objectStore(table).add(value);
      const createdAt = Date.UTC(2028, 0, 1);
      for (const [id, name] of [["alpha", "Synthetic Alpha"], ["beta", "Synthetic Beta"]]) {
        const chapterId = id + "-ch1";
        const topicId = id + "-t1";
        const documentId = id + "-doc";
        const practiceItemId = id + "-card";
        const target = { subjectId: id, chapterId, topicId };
        insert("subjects", { id, name, remarks: "", createdAt });
        insert("chapters", { id: chapterId, subjectId: id, title: "First chapter", documentId, createdAt });
        insert("chapters", { id: id + "-ch2", subjectId: id, title: "Second chapter", createdAt: createdAt + 1 });
        insert("topics", { id: topicId, chapterId, title: "First topic", text: "Synthetic text", documentId, createdAt });
        insert("topics", { id: id + "-t2", chapterId: id + "-ch2", title: "Second topic", text: "Synthetic text", createdAt });
        insert("documents", { id: documentId, subjectId: id, fileName: `${id}.pdf`, type: "syllabus", remarks: "", pages: [], createdAt });
        insert("practice_items", { id: practiceItemId, ...target, documentId, kind: "flashcard", prompt: "Synthetic prompt", answer: "Synthetic answer", sourcePages: [], answerSourcePages: [], createdAt });
        insert("notes", { id: id + "-note", ...target, body: "Synthetic note", createdAt, updatedAt: createdAt });
        insert("revision_schedules", { id: id + "-manual", subjectId: id, kind: "manual", date: "2028-01-05", createdAt, updatedAt: createdAt, sequence: 0 });
        insert("revision_schedules", { id: "flashcard:" + practiceItemId, ...target, kind: "flashcard", practiceItemId,
          date: "2028-01-02", reviewedOn: "2028-01-01", repetitions: 1, ease: 2.5, intervalDays: 1, quality: 4 });
        if (id === "alpha") {
          insert("practice_items", { id: id + "-blank", ...target, kind: "fill-in-the-blank", prompt: "A ____", answer: "term", sourcePages: [], answerSourcePages: [], createdAt });
          insert("learning_logs", { id: id + "-read", ...target, kind: "reading", firstViewedAt: createdAt, lastViewedAt: createdAt, progress: 0.4 });
          for (const suffix of ["first", "second"]) {
            insert("learning_logs", { id: id + "-reveal-" + suffix, ...target, kind: "practice", itemKind: "flashcard", action: "reveal", practiceItemId, occurredAt: createdAt });
          }
          insert("learning_logs", { id: id + "-check", ...target, kind: "practice", itemKind: "fill-in-the-blank", action: "check", practiceItemId: id + "-blank", occurredAt: createdAt });
        } else {
          insert("learning_logs", { id: id + "-overview", subjectId: id, chapterId, kind: "reading", firstViewedAt: createdAt, lastViewedAt: createdAt, progress: 0 });
        }
      }
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }, stores);
  // Raw IndexedDB test setup does not notify Dexie's live queries.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Synthetic Alpha" })).toBeVisible();
}

function readData(page: Page) {
  return page.evaluate((tables) => new Promise<Record<string, Record<string, unknown>[]>>((resolve, reject) => {
    const request = indexedDB.open("smart-syllabus-revision-tracker");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(tables);
      const results = tables.map((table) => tx.objectStore(table).getAll());
      tx.oncomplete = () => { db.close(); resolve(Object.fromEntries(tables.map((table, index) => [table, results[index].result]))); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }), stores);
}

test("shows subject and chapter exploration and actual activity counts", async ({ page }) => {
  await seed(page);
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Learning Analytics" }).click();
  await page.getByRole("combobox", { name: "Subject" }).selectOption({ label: "Synthetic Alpha" });
  await expect(page.getByText("50%", { exact: true })).toBeVisible();
  await expect(page.getByText("1 of 2 topics", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "First chapter" }).locator("..")).toContainText("1 of 1 topics");
  await expect(page.getByRole("heading", { name: "Second chapter" }).locator("..")).toContainText("0 of 1 topics");
  for (const label of ["Reading sections opened", "Flashcards practised", "Blank answers checked", "Personal notes"]) {
    await expect(page.getByText(label, { exact: true }).locator("..").locator("dd")).toHaveText("1");
  }
  await page.getByRole("combobox", { name: "Subject" }).selectOption({ label: "Synthetic Beta" });
  await expect(page.getByText("0 of 2 topics", { exact: true })).toBeVisible();
  await expect(page.getByText("Reading sections opened", { exact: true }).locator("..").locator("dd")).toHaveText("1");
  await expect(page.getByText("Flashcards practised", { exact: true }).locator("..").locator("dd")).toHaveText("0");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("cascades only the selected subject and resets the app atomically after exact confirmation", async ({ page }) => {
  await seed(page);
  const personal = await readData(page);
  await page.goto("/");
  await expect(page.locator("[data-home-order='1']")).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: "Try Sample" }).click();
  await expect(page).toHaveURL("/subjects");
  await expect(page.getByRole("heading", { name: "Management · Sample" })).toBeVisible();
  const pristine = await readData(page);
  for (const [table, rows] of Object.entries(personal)) expect(pristine[table]).toEqual(expect.arrayContaining(rows));
  const sampleId = "sample-management-notes";
  const sampleChapters = pristine.chapters.filter(({ subjectId }) => subjectId === sampleId);
  const sampleTopics = pristine.topics.filter(({ chapterId }) => sampleChapters.some(({ id }) => id === chapterId));
  const sampleCard = pristine.practice_items.find(({ subjectId, kind }) => subjectId === sampleId && kind === "flashcard")!;
  await page.evaluate(({ card, chapter, topic }) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("smart-syllabus-revision-tracker");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(["chapters", "topics", "practice_items", "notes", "learning_logs", "revision_schedules"], "readwrite");
      tx.objectStore("chapters").put({ ...chapter, title: "Edited sample chapter" });
      tx.objectStore("topics").put({ ...topic, text: "Edited sample topic" });
      tx.objectStore("practice_items").put({ ...card, prompt: "Edited sample flashcard" });
      const target = { subjectId: card.subjectId, chapterId: card.chapterId, topicId: card.topicId };
      const time = Date.UTC(2028, 0, 1);
      tx.objectStore("notes").add({ id: "sample-note", ...target, body: "Sample learning note", createdAt: time, updatedAt: time });
      tx.objectStore("learning_logs").add({ id: "sample-reading", ...target, kind: "reading", firstViewedAt: time, lastViewedAt: time, progress: 0.6 });
      tx.objectStore("learning_logs").add({ id: "sample-practice", ...target, kind: "practice", itemKind: "flashcard", action: "reveal", practiceItemId: card.id, occurredAt: time });
      tx.objectStore("revision_schedules").add({ id: "sample-plan", ...target, kind: "manual", date: "2028-01-05", createdAt: time, updatedAt: time, sequence: 0 });
      tx.objectStore("revision_schedules").add({ id: "flashcard:" + card.id, ...target, kind: "flashcard", practiceItemId: card.id,
        date: "2028-01-02", reviewedOn: "2028-01-01", repetitions: 1, ease: 2.5, intervalDays: 1, quality: 4 });
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }), { card: sampleCard, chapter: sampleChapters[0], topic: sampleTopics[0] });
  await page.goto("/data-management");
  await expect(page.getByText("Resetting clears personal materials, the sample and all learning progress.", { exact: false })).toBeVisible();
  const original = await readData(page);
  const totalBytes = Object.values(original).flat().reduce((sum, record) => sum + Buffer.byteLength(JSON.stringify(record)), 0);
  expect(totalBytes).toBeGreaterThan(0);
  await expect(page.getByText("Documents", { exact: true }).locator("..").locator("dd")).toHaveText("3");
  await expect(page.getByText("Estimated data size").locator("..").locator("dd")).not.toHaveText("0 B");

  const alpha = page.locator("article").filter({ has: page.getByRole("heading", { name: "Synthetic Alpha" }) });
  const dialog = page.getByRole("dialog");
  await alpha.getByRole("button", { name: "Delete", exact: true }).click();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  expect(await readData(page)).toEqual(original);
  await alpha.getByRole("button", { name: "Delete", exact: true }).click();
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(alpha).toHaveCount(0);
  const remaining = await readData(page);
  for (const table of stores) {
    expect(remaining[table]).toEqual(original[table].filter((record) => !JSON.stringify(record).includes("alpha")));
  }
  await expect(page.getByText("Documents", { exact: true }).locator("..").locator("dd")).toHaveText("2");

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await page.getByRole("button", { name: "Reset All Data", exact: true }).click();
  const confirm = dialog.getByLabel("Type DELETE to confirm");
  const submit = dialog.getByRole("button", { name: "Delete", exact: true });
  await confirm.fill("delete");
  await expect(submit).toBeDisabled();
  await confirm.press("Enter");
  expect(await readData(page)).toEqual(remaining);
  await confirm.fill("DELETE ");
  await expect(submit).toBeDisabled();
  await confirm.fill("DELETE");
  await expect(submit).toBeEnabled();

  await page.evaluate(() => {
    const clear = IDBObjectStore.prototype.clear;
    IDBObjectStore.prototype.clear = function () {
      if (this.name === "revision_schedules") {
        IDBObjectStore.prototype.clear = clear;
        throw new DOMException("Simulated final clear failure", "UnknownError");
      }
      return clear.call(this);
    };
  });
  await submit.click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  expect(await readData(page)).toEqual(remaining);
  await submit.click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("No subjects are stored in this browser.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Collapse sidebar" })).toBeVisible();
  for (const rows of Object.values(await readData(page))) expect(rows).toHaveLength(0);
  expect(await page.evaluate(() => [
    localStorage.getItem("ssrt.sidebar.collapsed"), localStorage.getItem("another-app-test-preference"),
    sessionStorage.getItem("another-app-session-preference"),
  ])).toEqual([null, "keep", "keep"]);
  expect(await page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open("other-application-test-storage");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const value = db.transaction("preferences").objectStore("preferences").get("sentinel");
      value.onsuccess = () => { db.close(); resolve(value.result); };
      value.onerror = () => { db.close(); reject(value.error); };
    };
  }))).toBe("keep");
  await page.goto("/");
  await expect(page.locator("[data-home-order='1']")).toHaveCSS("opacity", "1");
  await expect(page.getByRole("heading", { name: "Continue Learning" })).toHaveCount(0);
  expect((await readData(page)).subjects).toHaveLength(0);
  await page.getByRole("button", { name: "Try Sample" }).click();
  await expect(page.getByRole("heading", { name: "Management · Sample" })).toBeVisible();
  const fresh = await readData(page);
  expect(fresh.subjects).toEqual([expect.objectContaining({ id: sampleId, name: "Management · Sample" })]);
  expect(fresh.documents).toEqual([expect.objectContaining({ subjectId: sampleId, fileName: "sample-management-notes.pdf" })]);
  const learningContent = (rows: Record<string, unknown>[]) => rows.map(({ title, text, kind, prompt, answer }) =>
    JSON.stringify({ title, text, kind, prompt, answer })).sort();
  expect(learningContent(fresh.chapters)).toEqual(learningContent(sampleChapters));
  expect(learningContent(fresh.topics)).toEqual(learningContent(sampleTopics));
  expect(learningContent(fresh.practice_items)).toEqual(learningContent(pristine.practice_items.filter(({ subjectId }) => subjectId === sampleId)));
  for (const table of ["notes", "learning_logs", "revision_schedules"]) expect(fresh[table]).toHaveLength(0);
});
