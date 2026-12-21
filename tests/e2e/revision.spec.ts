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
  await expect(page.getByRole("heading", { name: "Synthetic revision" })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Revision Planner", exact: true }).click();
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

test("re-exports rescheduled calendar events with stable identity and exclusive leap-day bounds", async ({ page }) => {
  await page.goto("/subjects");
  await page.getByRole("button", { name: "Add Subject" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Subject name").fill("Synthetic, calendar; verification");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Synthetic, calendar; verification" })).toBeVisible();
  await page.goto("/revision");
  for (const date of ["2028-02-28", "2028-03-04"]) {
    await page.getByLabel("Preferred date").fill(date);
    await page.getByRole("button", { name: "Add session" }).click();
    await expect(page.locator('time[datetime="' + date + '"]')).toBeVisible();
  }

  async function exportEvents() {
    const downloading = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export calendar (.ics)", exact: true }).click();
    const calendar = await readFile((await (await downloading).path())!, "utf8");
    expect(calendar).toMatch(/^BEGIN:VCALENDAR\r\nVERSION:2\.0\r\nPRODID:/);
    expect(calendar).toMatch(/END:VCALENDAR\r\n$/);
    expect(calendar.split("\r\n").every((line) => Buffer.byteLength(line) <= 75 && !line.includes("\n"))).toBe(true);
    return [...calendar.replace(/\r\n[ \t]/g, "").matchAll(/BEGIN:VEVENT\r\n([\s\S]*?)END:VEVENT\r\n/g)]
      .map(([, content]) => Object.fromEntries(content.trimEnd().split("\r\n").map((line) => {
        const colon = line.indexOf(":");
        return [line.slice(0, colon), line.slice(colon + 1)];
      })));
  }

  const before = await exportEvents();
  const row = page.locator("article").filter({ has: page.locator('time[datetime="2028-02-28"]') });
  await row.getByRole("button", { name: "Reschedule" }).click();
  await row.getByLabel("New date").fill("2028-02-29");
  await row.getByRole("button", { name: "Save date" }).click();
  await expect(page.locator('time[datetime="2028-02-29"]')).toBeVisible();
  const after = await exportEvents();
  expect(before).toHaveLength(2);
  expect(after).toHaveLength(2);
  expect(new Set(after.map(({ UID }) => UID)).size).toBe(2);
  expect(after[0]).toMatchObject({
    UID: before[0].UID, SEQUENCE: "1", "DTSTART;VALUE=DATE": "20280229", "DTEND;VALUE=DATE": "20280301",
    SUMMARY: "Revision: Synthetic\\, calendar\\; verification",
  });
  expect(before[0].SEQUENCE).toBe("0");
  expect(after[0].DTSTAMP).toMatch(/^\d{8}T\d{6}Z$/);
  expect(after[1]).toEqual(before[1]);
});
