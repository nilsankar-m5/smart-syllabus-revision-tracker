import { expect, test, type Page } from "@playwright/test";

const topicTitle = "Topic 1: Meaning of Management";

async function readingRecords(page: Page) {
  return page.evaluate(() => new Promise<{ logs: { progress: number }[]; notes: { body: string }[] }>((resolve, reject) => {
    const request = indexedDB.open("smart-syllabus-revision-tracker");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction(["learning_logs", "notes"]);
      const logs = transaction.objectStore("learning_logs").getAll();
      const notes = transaction.objectStore("notes").getAll();
      transaction.oncomplete = () => { db.close(); resolve({ logs: logs.result, notes: notes.result }); };
      transaction.onerror = () => { db.close(); reject(transaction.error); };
    };
  }));
}

test("reads a reviewed PDF, navigates topics, restores position and keeps personal notes separate", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Continue Learning" })).toHaveCount(0);
  await page.getByRole("link", { name: "Open Upload Documents" }).click();
  await page.getByLabel("Subject name").fill("Synthetic reading");
  await page.getByLabel("Subject remarks").fill("Reading workspace verification");
  await page.getByLabel("PDF document").setInputFiles("tests/fixtures/sample-management-notes.pdf");
  await page.getByText("Chapter 1: Introduction to Management", { exact: false }).first().click();
  await page.getByText(topicTitle, { exact: false }).first().click();
  const topicText = page.getByLabel("Topic 1.1 text");
  const extracted = await topicText.inputValue();
  expect(extracted).toContain("predetermined objectives");
  await topicText.fill(extracted + "\n\n" + Array.from({ length: 45 }, (_, i) =>
    `Synthetic reading paragraph ${i + 1}. This additional reviewed text tests scroll position restoration across layouts.`,
  ).join("\n\n"));
  await page.getByRole("checkbox", { name: /I reviewed/ }).check();
  await page.getByRole("button", { name: "Save to subject" }).click();
  await page.getByRole("button", { name: "Study Notes" }).click();
  await expect(page.getByRole("heading", { name: "sample-management-notes.pdf" })).toBeVisible();
  await page.getByRole("button", { name: "Units & Topics" }).click();
  await page.getByText("Chapter 1: Introduction to Management", { exact: true }).click();
  await page.getByRole("link", { name: `Study ${topicTitle}`, exact: true }).click();

  const reader = page.getByRole("region", { name: topicTitle });
  await expect(reader).toContainText("predetermined objectives");
  await expect(page.getByText("Study notes · sample-management-notes.pdf · Page 1", { exact: true })).toBeVisible();
  const chapterUrl = page.url();
  const position = () => reader.evaluate((node) => node.scrollTop / (node.scrollHeight - node.clientHeight));
  await expect.poll(async () => (await readingRecords(page)).logs.length).toBe(1);
  await reader.evaluate((node) => { node.scrollTop = (node.scrollHeight - node.clientHeight) * 0.55; });
  await expect.poll(async () => (await readingRecords(page)).logs[0]?.progress ?? 0).toBeCloseTo(0.55, 2);

  await page.getByRole("button", { name: "Hide chapter contents" }).click();
  await expect(page.getByRole("navigation", { name: "Chapter contents" })).toBeHidden();
  await expect(page.getByRole("group", { name: "Reading controls" })).toBeVisible();
  await page.getByRole("button", { name: "Show chapter contents" }).click();
  await expect(page.getByRole("navigation", { name: "Chapter contents" })).toBeVisible();
  await page.getByRole("button", { name: "Focus reading mode" }).click();
  await expect(page.getByRole("heading", { name: "Focus Reading Mode" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Chapter contents" })).toBeHidden();
  await expect(page.getByRole("group", { name: "Reading controls" })).toBeHidden();
  await expect(page.getByRole("navigation", { name: "Topic navigation" })).toBeVisible();
  await expect.poll(position).toBeCloseTo(0.55, 2);
  await page.getByRole("button", { name: "Exit focus mode" }).click();

  await page.getByRole("button", { name: "My Notes" }).click();
  await page.getByRole("button", { name: "Add note" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Note", { exact: true }).fill("   ");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Write a note before saving.");
  await dialog.getByLabel("Note", { exact: true }).fill("Private synthetic reflection");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Private synthetic reflection", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Edit note" }).click();
  await dialog.getByLabel("Note", { exact: true }).fill("Updated synthetic reflection");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Updated synthetic reflection", { exact: true })).toBeVisible();

  await page.reload();
  await expect.poll(position).toBeCloseTo(0.55, 2);
  await expect(reader).not.toContainText("Updated synthetic reflection");
  await page.getByRole("button", { name: "My Notes" }).click();
  await expect(page.getByText("Updated synthetic reflection", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Delete note" }).click();
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("No personal notes yet.")).toBeVisible();
  expect((await readingRecords(page)).notes).toHaveLength(0);

  await page.getByRole("link", { name: "Next topic" }).click();
  await expect(page.getByRole("heading", { name: "Topic 2: Functions of Management" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next topic" })).toBeDisabled();
  await page.getByRole("button", { name: "My Notes" }).click();
  await page.getByRole("button", { name: "Add note" }).click();
  await dialog.getByLabel("Note", { exact: true }).fill("Separate topic note");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Separate topic note", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Previous" }).click();
  await expect(page).toHaveURL(chapterUrl);
  await expect.poll(position).toBeCloseTo(0.55, 2);
  await expect(page.getByRole("button", { name: "Previous" })).toBeDisabled();
  await expect.poll(async () => (await readingRecords(page)).logs.length).toBe(2);
  await page.getByRole("button", { name: "My Notes" }).click();
  await expect(page.getByText("No personal notes yet.")).toBeVisible();
  await page.getByRole("button", { name: "Read", exact: true }).click();

  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Home" }).click();
  await expect(page.getByRole("heading", { name: "Continue Learning" })).toBeVisible();
  await page.getByRole("link", { name: "Resume reading" }).click();
  await expect(page).toHaveURL(chapterUrl);
  await expect.poll(position).toBeCloseTo(0.55, 2);
  await page.getByRole("button", { name: "Practise" }).click();
  await expect(page.getByRole("group", { name: "Practice type" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Reveal answer" })).toBeVisible();
  await page.getByRole("button", { name: "Read", exact: true }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  const mobileContents = page.getByRole("navigation", { name: "Chapter contents" });
  expect((await reader.boundingBox())!.y).toBeGreaterThan((await mobileContents.boundingBox())!.y);
  await page.getByRole("button", { name: "Focus reading mode" }).click();
  await expect(mobileContents).toBeHidden();
  await expect.poll(position).toBeCloseTo(0.55, 2);

  await page.getByRole("link", { name: "Synthetic reading" }).click();
  await page.getByRole("button", { name: "Delete subject", exact: true }).click();
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page).toHaveURL("/subjects");
  expect(await readingRecords(page)).toEqual({ logs: [], notes: [] });
});
