import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

test.use({ timezoneId: "America/New_York" });

function revisionRecords(page: Page) {
  return page.evaluate(() => new Promise<Record<string, unknown>[]>((resolve, reject) => {
    const request = indexedDB.open("smart-syllabus-revision-tracker");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction("revision_schedules");
      const records = transaction.objectStore("revision_schedules").getAll();
      transaction.oncomplete = () => { db.close(); resolve(records.result); };
      transaction.onerror = () => { db.close(); reject(transaction.error); };
    };
  }));
}

test("keeps flashcard recommendations separate from editable calendar sessions", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-03-08T04:30:00Z"));
  await page.goto("/upload");
  await page.getByLabel("Subject name").fill("Synthetic revision");
  await page.getByLabel("Subject remarks").fill("Revision scenario");
  await page.getByLabel("PDF document").setInputFiles("tests/fixtures/sample-management-notes.pdf");
  await page.getByRole("checkbox", { name: /I reviewed/ }).check();
  await page.getByRole("button", { name: "Save to subject" }).click();
  await page.getByRole("link", { name: "Revision Planner", exact: true }).last().click();
  await expect(page.getByRole("heading", { name: "Your revision plans" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Export calendar (.ics)", exact: true })).toBeDisabled();

  await page.getByLabel("Preferred date").fill("2030-12-31");
  await page.getByLabel("Duration in minutes (optional)").fill("30");
  await page.getByRole("button", { name: "Add session" }).click();
  const broad = page.locator("article").filter({ hasText: "All chapters" });
  await expect(broad.locator("time")).toHaveAttribute("datetime", "2030-12-31");

  await page.getByRole("combobox", { name: "Chapter" }).selectOption({ label: "Chapter 1: Introduction to Management" });
  await page.getByLabel("Preferred date").fill("2031-01-05");
  await page.getByRole("button", { name: "Add session" }).click();
  const scoped = page.locator("article").filter({ has: page.locator('time[datetime="2031-01-05"]') });
  await expect(scoped).toBeVisible();
  const before = (await revisionRecords(page)).find(({ date }) => date === "2030-12-31");

  await broad.getByRole("button", { name: "Reschedule" }).click();
  await broad.getByLabel("New date").fill("2031-01-01");
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args: Parameters<IDBObjectStore["put"]>) {
      if (this.name === "revision_schedules") {
        IDBObjectStore.prototype.put = put;
        throw new DOMException("Simulated write failure", "UnknownError");
      }
      return put.apply(this, args);
    };
  });
  await broad.getByRole("button", { name: "Save date" }).click();
  await expect(broad.getByRole("alert")).toContainText("Your current plan is still available.");
  expect((await revisionRecords(page)).find(({ id }) => id === before?.id)).toEqual(before);
  await broad.getByRole("button", { name: "Save date" }).click();
  await expect(broad.locator("time")).toHaveAttribute("datetime", "2031-01-01");
  await page.reload();
  await expect(broad.locator("time")).toHaveAttribute("datetime", "2031-01-01");
  expect((await revisionRecords(page)).find(({ id }) => id === before?.id)).toMatchObject({ date: "2031-01-01", sequence: 1 });

  await scoped.getByRole("link", { name: "Start" }).click();
  await expect(page.getByRole("combobox", { name: "Scope" }).locator("option:checked")).toHaveText("Chapter 1: Introduction to Management");
  await page.getByRole("navigation", { name: "Practice navigation" }).getByRole("button", { name: "Next" }).click();
  const prompt = await page.getByRole("main").getByRole("heading", { level: 3 }).innerText();
  await page.getByRole("button", { name: "Reveal answer" }).click();
  await page.getByRole("button", { name: "Hard", exact: true }).click();
  await expect(page.getByText(/Next recommended revision/)).toBeVisible();
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Revision Planner" }).click();
  const recommendation = page.locator("article").filter({ has: page.getByRole("heading", { name: prompt, exact: true }) });
  await expect(recommendation.locator("time")).toHaveAttribute("datetime", "2026-03-08");
  expect(await revisionRecords(page)).toEqual(expect.arrayContaining([expect.objectContaining({
    kind: "flashcard", repetitions: 1, intervalDays: 1, ease: 2.36, quality: 3, reviewedOn: "2026-03-07",
  })]));
  await recommendation.getByRole("link", { name: "Open flashcard" }).click();
  await expect(page.getByRole("heading", { name: prompt, exact: true })).toBeVisible();
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Revision Planner" }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export calendar (.ics)", exact: true }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("revision-plans.ics");
  const calendar = await readFile((await download.path())!, "utf8");
  expect(calendar.match(/BEGIN:VEVENT/g)).toHaveLength(2);
  expect(calendar).toContain("DTSTART;VALUE=DATE:20310101");
  expect(calendar).toContain("DTSTART;VALUE=DATE:20310105");
  expect(calendar).not.toContain("DTSTART;VALUE=DATE:20260308");

  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await broad.getByRole("button", { name: "Remove" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(broad).toHaveCount(0);
  expect((await revisionRecords(page)).map(({ kind }) => kind).sort()).toEqual(["flashcard", "manual"]);
});
