import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

const fixture = "public/samples/sample-management-notes.pdf";

function generatedPdf(pageCount: number, text = "") {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Count ${pageCount} /Kids [${Array.from({ length: pageCount }, (_, i) => `${i + 5} 0 R`).join(" ")}] >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  // Keep text inside the visible page. PDF.js omits glyphs outside the crop box.
  const rows = text.match(/.{1,70}/g) ?? [];
  const commands = rows.length
    ? `BT /F1 12 Tf 18 TL 20 740 Td ${rows.map((row) => `(${row}) Tj`).join(" T* ")} ET`
    : "";
  objects.push(
    `<< /Length ${commands.length} >>\nstream\n${commands}\nendstream`,
  );
  for (let i = 0; i < pageCount; i++) {
    objects.push(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents 4 0 R >>",
    );
  }
  let pdf = "%PDF-1.7\n";
  const offsets = [0];
  for (const [index, object] of objects.entries()) {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  pdf += offsets
    .slice(1)
    .map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`)
    .join("");
  pdf += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, "ascii");
}

async function storedRecords(page: Page) {
  return page.evaluate(
    () =>
      new Promise<Record<string, Record<string, unknown>[]>>(
        (resolve, reject) => {
          const request = indexedDB.open("smart-syllabus-revision-tracker");

          request.onupgradeneeded = () => {
            request.transaction?.abort();
          };

          request.onblocked = () => {
            reject(new Error("IndexedDB connection blocked."));
          };

          request.onerror = () => reject(request.error);

          request.onsuccess = () => {
            const database = request.result;

            database.onversionchange = () => database.close();

            const stores = [
              "subjects",
              "documents",
              "chapters",
              "topics",
              "practice_items",
            ];

            try {
              const transaction = database.transaction(stores, "readonly");

              const records = stores.map((store) =>
                transaction.objectStore(store).getAll(),
              );

              transaction.oncomplete = () => {
                database.close();
                resolve(
                  Object.fromEntries(
                    stores.map((store, index) => [
                      store,
                      records[index].result,
                    ]),
                  ),
                );
              };

              transaction.onerror = () => {
                database.close();
                reject(transaction.error);
              };

              transaction.onabort = () => {
                database.close();
                reject(transaction.error ?? new Error("Transaction aborted."));
              };
            } catch (error) {
              database.close();
              reject(error);
            }
          };
        },
      ),
  );
}

test("adds the prepared sample once across tabs without fetching a PDF", async ({
  page,
  context,
  request,
}) => {
  const favicon = await request.get("/favicon.ico");
  expect(favicon.status()).toBe(200);
  expect((await favicon.body()).subarray(0, 4)).toEqual(
    Buffer.from([0, 0, 1, 0]),
  );

  const second = await context.newPage();
  let sampleFetches = 0;
  const workerUrls: string[] = [];
  context.on("request", (request) => {
    if (request.url().endsWith("/samples/sample-management-notes.pdf"))
      sampleFetches++;
  });
  for (const tab of [page, second])
    tab.on("worker", (worker) => workerUrls.push(worker.url()));
  await page.goto("/subjects");
  await expect(
    page.getByText("Add a subject to start organizing your units and topics."),
  ).toBeVisible();
  await Promise.all([page.goto("/"), second.goto("/")]);
  await Promise.all(
    [page, second].map((tab) =>
      expect(tab.locator("[data-home-order='1']")).toHaveCSS("opacity", "1"),
    ),
  );
  await Promise.all(
    [page, second].map((tab) =>
      tab.getByRole("button", { name: "Try Sample" }).click(),
    ),
  );
  for (const tab of [page, second]) {
    await expect(tab).toHaveURL("/subjects");
    const sample = tab.getByRole("heading", { name: "Management · Sample" });
    await expect(sample).toHaveCount(1);
    await expect(sample.locator("..")).toContainText("2 chapters");
  }
  expect(sampleFetches).toBe(0);
  expect(workerUrls).toEqual([]);
  const original = await storedRecords(page);
  expect(original.subjects).toHaveLength(1);
  expect(original.documents).toHaveLength(1);
  expect(original.chapters).toHaveLength(2);
  expect(original.topics).toHaveLength(3);
  expect(original.practice_items.map(({ kind }) => kind)).toEqual(
    expect.arrayContaining(["flashcard", "fill-in-the-blank"]),
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Management · Sample" }),
  ).toHaveCount(1);
  expect(sampleFetches).toBe(0);
  expect(await storedRecords(page)).toEqual(original);

  await page.getByRole("link", { name: "Open subject" }).click();
  await page
    .getByText("Chapter 1: Introduction to Management", { exact: true })
    .click();
  await page
    .getByRole("link", {
      name: "Study Topic 1: Meaning of Management",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("region", { name: "Topic 1: Meaning of Management" }),
  ).toContainText("predetermined objectives");
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Practice Studio" })
    .click();
  await expect(
    page.getByRole("combobox", { name: "Subject" }).locator("option:checked"),
  ).toHaveText("Management · Sample");
  await page.getByRole("button", { name: "Reveal answer" }).click();
  await expect(
    page.getByText("Source · sample-management-notes.pdf · page 1"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Fill in the Blanks" }).click();
  await expect(
    page.getByRole("button", { name: "Check answer" }),
  ).toBeVisible();
});

test("downloads the original sample from Home on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  const home = page.locator("[data-home-order='1']");
  await expect(home).toHaveCSS("opacity", "1");
  await expect(
    home.getByRole("link", { name: "Open Upload Documents" }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  const downloading = page.waitForEvent("download");
  await home.getByRole("link", { name: "Download sample PDF" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("sample-management-notes.pdf");
  const path = await download.path();
  expect(path).toBeTruthy();
  expect(await readFile(path!)).toEqual(await readFile(fixture));
  await expect(page).toHaveURL("/");
  await page.goto("/subjects");
  await expect(
    page.getByText("Add a subject to start organizing your units and topics."),
  ).toBeVisible();
  expect((await storedRecords(page)).subjects).toHaveLength(0);
});

test("locally extracts the fixture and saves only reviewed, editable content", async ({
  page,
  baseURL,
}) => {
  const workerURLs: string[] = [];
  const externalRequests: string[] = [];
  page.on("worker", (worker) => workerURLs.push(worker.url()));
  page.context().on("request", (request) => {
    if (
      /^https?:/.test(request.url()) &&
      new URL(request.url()).origin !== new URL(baseURL!).origin
    ) {
      externalRequests.push(request.url());
    }
  });
  await page.goto("/upload");
  await page.getByLabel("Subject name").fill("Synthetic PDF import");
  const baseline = await storedRecords(page);
  const personalRecords = async () =>
    Object.fromEntries(
      Object.entries(await storedRecords(page)).map(([store, rows]) => [
        store,
        rows.filter(
          ({ id }) => !baseline[store].some((sample) => sample.id === id),
        ),
      ]),
    );
  await page.getByLabel("Subject remarks").fill("Reviewed test fixture");
  await page.getByLabel("PDF document").setInputFiles(fixture);
  await expect(
    page.getByText("2 pages extracted.", { exact: false }),
  ).toBeVisible();
  expect(
    workerURLs.some((url) => new URL(url).origin === new URL(baseURL!).origin),
  ).toBe(true);
  expect(externalRequests).toEqual([]);
  expect(await storedRecords(page)).toEqual(baseline);

  const save = page.getByRole("button", { name: "Save to subject" });
  const confirm = page.getByRole("checkbox", { name: /I reviewed/ });
  await expect(save).toBeDisabled();
  await confirm.check();
  await page
    .getByText("Chapter 1: Introduction to Management", { exact: false })
    .first()
    .click();
  await page.getByLabel("Chapter 1 title").fill("Reviewed introduction");
  await expect(save).toBeDisabled();
  await page
    .getByText("Topic 1: Meaning of Management", { exact: false })
    .first()
    .click();
  await page.getByLabel("Topic 1.1 text").fill("Reviewed topic content.");
  await page.getByText(/Practice items \(/).click();
  const firstPractice = page.getByRole("group", { name: /^Flashcard/ }).first();
  await expect(firstPractice.getByLabel("Answer")).not.toHaveValue("");
  await firstPractice.getByLabel("Prompt").fill("How is management defined?");
  const firstBlank = page
    .getByRole("group", { name: /^Fill in the blank/ })
    .first();
  await firstBlank.getByRole("checkbox").uncheck();

  await page.evaluate(() => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (
      ...args: Parameters<IDBObjectStore["add"]>
    ) {
      if (this.name === "practice_items") {
        IDBObjectStore.prototype.add = add;
        throw new DOMException(
          "Simulated import write failure",
          "UnknownError",
        );
      }
      return add.apply(this, args);
    };
  });
  await confirm.check();
  await save.click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Your review is still available.",
  );
  expect(await storedRecords(page)).toEqual(baseline);
  await expect(firstPractice.getByLabel("Prompt")).toHaveValue(
    "How is management defined?",
  );
  await save.click();
  await expect(
    page.getByRole("heading", { name: "Synthetic PDF import" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Reviewed introduction", { exact: true }),
  ).toBeVisible();

  const records = await personalRecords();
  expect(records.subjects).toHaveLength(1);
  expect(records.documents).toHaveLength(1);
  expect(Object.keys(records.documents[0]).sort()).toEqual([
    "createdAt",
    "fileName",
    "id",
    "pages",
    "remarks",
    "subjectId",
    "type",
  ]);
  expect(records.documents[0].pages).toEqual([
    { pageNumber: 1, pageLabel: null },
    { pageNumber: 2, pageLabel: null },
  ]);
  expect(records.chapters).toHaveLength(2);
  expect(records.topics).toHaveLength(3);
  expect(records.topics).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        text: "Reviewed topic content.",
        sourcePages: [1],
        documentId: records.documents[0].id,
      }),
    ]),
  );
  expect(records.practice_items).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        prompt: "How is management defined?",
        sourcePages: [1],
        documentId: records.documents[0].id,
      }),
    ]),
  );
  expect(
    records.practice_items.filter(({ kind }) => kind === "fill-in-the-blank"),
  ).toHaveLength(
    records.practice_items.filter(({ kind }) => kind === "flashcard").length -
      1,
  );

  await page.getByRole("link", { name: /Add Material/ }).click();
  await expect(
    page.getByRole("combobox", { name: "Subject", exact: true }),
  ).toHaveValue(String(records.subjects[0].id));
  await expect(page.getByLabel("Subject remarks")).toHaveValue(
    "Reviewed test fixture",
  );
  await page.getByLabel("PDF document").setInputFiles(fixture);
  await expect(
    page.getByText("2 pages extracted.", { exact: false }),
  ).toBeVisible();
  await confirm.check();
  await save.click();
  await expect(
    page.getByRole("heading", { name: "Synthetic PDF import" }),
  ).toBeVisible();
  const combined = await personalRecords();
  expect(combined.subjects).toHaveLength(1);
  expect(combined.documents).toHaveLength(2);

  await page
    .getByRole("button", { name: "Delete subject", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete", exact: true })
    .click();
  await expect(page).toHaveURL("/subjects");
  expect(await storedRecords(page)).toEqual(baseline);
});

test("rejects unsupported, malformed, textless and over-limit uploads", async ({
  page,
}) => {
  await page.goto("/subjects");
  await expect(
    page.getByText("Add a subject to start organizing your units and topics."),
  ).toBeVisible();

  await page.goto("/upload");

  await expect(page.getByRole("button", { name: "Choose PDF" })).toBeEnabled();
  const baseline = await storedRecords(page);
  const cases = [
    {
      name: "note.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Text"),
      message: "Choose a PDF document.",
    },
    {
      name: "wrong.pdf",
      buffer: Buffer.from("Not a PDF"),
      message: "valid PDF header",
    },
    {
      name: "broken.pdf",
      buffer: Buffer.from("%PDF-1.7\nincorrect body"),
      message: "could not be read",
    },
    {
      name: "too-large.pdf",
      buffer: Buffer.alloc(10_000_001),
      message: "10 MB file limit",
    },
    {
      name: "too-many-pages.pdf",
      buffer: generatedPdf(101),
      message: "100-page limit",
    },
    {
      name: "no-text.pdf",
      buffer: generatedPdf(1),
      message: "No selectable text",
    },
    {
      name: "too-many-characters.pdf",
      buffer: generatedPdf(100, "a".repeat(2001)),
      message: "200,000 extracted-character limit",
    },
  ];

  for (const { name, buffer, message, mimeType } of cases) {
    await page
      .getByLabel("PDF document")
      .setInputFiles({ name, buffer, mimeType: mimeType ?? "application/pdf" });
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      message,
      { timeout: 12000 },
    );
    await expect(
      page.getByRole("button", { name: "Save to subject" }),
    ).toBeDisabled();
  }
  expect(await storedRecords(page)).toEqual(baseline);
});

test("upgrades a version-one hierarchy without changing its existing records", async ({
  page,
}) => {
  await page.goto("/icon.svg");
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        // Dexie application version 1 uses IndexedDB version 10.
        const request = indexedDB.open("smart-syllabus-revision-tracker", 10);
        request.onupgradeneeded = () => {
          const db = request.result;
          const subjects = db.createObjectStore("subjects", { keyPath: "id" });
          const chapters = db.createObjectStore("chapters", { keyPath: "id" });
          const topics = db.createObjectStore("topics", { keyPath: "id" });
          subjects.createIndex("createdAt", "createdAt");
          chapters.createIndex("subjectId", "subjectId");
          topics.createIndex("chapterId", "chapterId");
          subjects.add({
            id: "v1-subject",
            name: "Synthetic legacy subject",
            remarks: "",
            createdAt: 1,
          });
          chapters.add({
            id: "v1-chapter",
            subjectId: "v1-subject",
            title: "Legacy unit",
            createdAt: 2,
          });
          topics.add({
            id: "v1-topic",
            chapterId: "v1-chapter",
            title: "Legacy topic",
            createdAt: 3,
          });
        };
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          request.result.close();
          resolve();
        };
      }),
  );
  await page.goto("/subjects/v1-subject");
  await expect(
    page.getByRole("heading", { name: "Synthetic legacy subject" }),
  ).toBeVisible();
  await page.getByText("Legacy unit", { exact: true }).click();
  await expect(page.getByText("Legacy topic", { exact: true })).toBeVisible();
  expect(
    Object.values(await storedRecords(page)).map((rows) => rows.length),
  ).toEqual([1, 0, 1, 1, 0]);
});
