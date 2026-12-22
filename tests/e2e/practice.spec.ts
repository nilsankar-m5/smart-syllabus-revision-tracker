import { expect, test, type Page } from "@playwright/test";

async function practiceRecords(page: Page) {
  return page.evaluate(() => new Promise<{ logs: Record<string, unknown>[]; items: Record<string, unknown>[] }>((resolve, reject) => {
    const request = indexedDB.open("smart-syllabus-revision-tracker");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(["learning_logs", "practice_items"]);
      const logs = tx.objectStore("learning_logs").getAll();
      const items = tx.objectStore("practice_items").getAll();
      tx.oncomplete = () => {
        db.close();
        resolve({ logs: logs.result.filter(({ kind }) => kind === "practice"), items: items.result });
      };
      tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }));
}

test("practises imported and manual items and preserves local history", async ({ page }) => {
  await page.goto("/practice");
  await expect(page.getByRole("heading", { name: "No subjects yet" })).toBeVisible();
  await page.goto("/upload");
  await page.getByLabel("Subject name").fill("Synthetic practice");
  await page.getByLabel("Subject remarks").fill("Approved notes");
  await page.getByLabel("PDF document").setInputFiles("public/samples/sample-management-notes.pdf");
  await page.getByRole("checkbox", { name: /I reviewed/ }).check();
  await page.getByRole("button", { name: "Save to subject" }).click();
  await page.getByRole("link", { name: "Practice", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Subject" }).locator("option:checked")).toHaveText("Synthetic practice");

  const reveal = page.getByRole("button", { name: "Reveal answer" });
  const nav = page.getByRole("navigation", { name: "Practice navigation" });
  await expect(nav.getByRole("button", { name: "Previous" })).toBeDisabled();
  await reveal.click();
  await expect(page.getByText("Source · sample-management-notes.pdf · page 1")).toBeVisible();
  await expect(page.getByText("Answer source · page 1", { exact: true }).filter({ visible: true })).toBeVisible();
  await page.getByRole("button", { name: "Hide answer" }).click();
  await expect(page.getByRole("heading", { name: "Saved answer" })).toBeHidden();
  await reveal.click();
  await expect.poll(async () => (await practiceRecords(page)).logs.length).toBe(1);
  await nav.getByRole("button", { name: "Next", exact: true }).click();
  await expect(reveal).toBeVisible();
  await nav.getByRole("button", { name: "Previous" }).click();
  await expect(reveal).toBeVisible();

  await page.getByRole("button", { name: "Edit item" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Prompt").fill("Reviewed source prompt");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Reviewed source prompt" })).toBeVisible();
  expect((await practiceRecords(page)).items.find(({ prompt }) => prompt === "Reviewed source prompt")).toEqual(
    expect.objectContaining({ documentId: expect.any(String), sourcePages: [1], answerSourcePages: [1] }),
  );

  const scope = page.getByRole("combobox", { name: "Scope" });
  await scope.selectOption({ label: "Chapter 2: Decision Making" });
  await expect(page.getByRole("heading", { name: "No flashcards yet" })).toBeVisible();
  await scope.selectOption({ label: "Chapter 1: Introduction to Management" });
  await page.getByRole("button", { name: "Fill in the Blanks", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Complete the statement" })).toBeVisible();
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.getByText("Enter a response to compare with the saved answer.")).toBeVisible();
  await page.getByLabel("Your answer").fill("Different wording");
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.getByText("This differs from the saved wording.")).toBeVisible();
  await page.getByRole("button", { name: "Show answer" }).click();
  const answer = await page.getByRole("heading", { name: "Saved answer" }).locator("..").locator("div").first().innerText();
  await page.getByLabel("Your answer").fill(`  ${answer.toUpperCase()}  `);
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.getByText("This matches the saved answer.")).toBeVisible();
  await expect.poll(async () => (await practiceRecords(page)).logs.length).toBe(4);
  await page.reload();
  const history = (await practiceRecords(page)).logs;
  expect(history.map(({ action }) => action).sort()).toEqual(["check", "check", "reveal", "reveal"]);
  expect(history.every((event) => !("answer" in event) && !("response" in event) && !("result" in event))).toBe(true);

  await page.getByRole("button", { name: "Add practice item" }).click();
  await dialog.getByRole("combobox", { name: "Chapter" }).selectOption({ label: "Chapter 2: Decision Making" });
  await dialog.getByLabel("Prompt").fill("Manual example prompt");
  await dialog.getByLabel("Saved answer").fill("Manual example answer");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Manual example prompt" })).toBeVisible();
  await reveal.click();
  await expect(page.getByText("Manual example answer")).toBeVisible();
  await expect.poll(async () => (await practiceRecords(page)).logs.length).toBe(5);
  await page.getByRole("button", { name: "Delete item" }).click();
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Manual example prompt" })).toHaveCount(0);
  expect((await practiceRecords(page)).logs).toHaveLength(4);
  expect((await practiceRecords(page)).items.some(({ prompt }) => prompt === "Manual example prompt")).toBe(false);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Fill in the Blanks", exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  const subject = await page.getByRole("combobox", { name: "Subject" }).boundingBox();
  const chapter = await scope.boundingBox();
  expect(chapter!.y).toBeGreaterThan(subject!.y);

  await page.goto("/subjects");
  await page.getByRole("button", { name: "Add Subject" }).click();
  await dialog.getByLabel("Subject name").fill("Empty synthetic collection");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Empty synthetic collection" })).toBeVisible();
  await page.goto("/practice");
  await page.getByRole("combobox", { name: "Subject" }).selectOption({ label: "Empty synthetic collection" });
  await expect(scope.locator("option")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "No flashcards yet" })).toBeVisible();
});
