import { expect, test, type Page } from "@playwright/test";

async function save(page: Page, label: string, value: string, remarks?: string) {
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(label).fill(value);
  if (remarks !== undefined) await dialog.getByLabel("Remarks (optional)").fill(remarks);
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
}

async function addSubject(page: Page, name: string) {
  await page.getByRole("button", { name: "Add Subject" }).click();
  await save(page, "Subject name", name, "Synthetic notes");
  const card = page.locator("section").filter({ has: page.getByRole("heading", { name, exact: true }) });
  await card.getByRole("link", { name: "Open subject" }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
}

async function addUnitWithTopic(page: Page, unit: string, topic: string) {
  await page.getByRole("button", { name: "Add Unit" }).click();
  await save(page, "Unit title", unit);
  await page.getByText(unit, { exact: true }).click();
  await page.getByRole("button", { name: "Add Topic" }).click();
  await save(page, "Topic title", topic);
  await expect(page.getByText(topic, { exact: true })).toBeVisible();
}

async function confirmDelete(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(dialog).toBeHidden();
}

async function readStoreCounts(page: Page) {
  return page.evaluate(() => new Promise<number[]>((resolve, reject) => {
    const request = indexedDB.open("smart-syllabus-revision-tracker");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      const stores = ["subjects", "chapters", "topics"];
      const transaction = database.transaction(stores);
      const counts = stores.map((store) => transaction.objectStore(store).count());
      transaction.oncomplete = () => { database.close(); resolve(counts.map(({ result }) => result)); };
      transaction.onerror = () => { database.close(); reject(transaction.error); };
    };
  }));
}

test("validates, edits and reloads the full hierarchy, then cascades deletion", async ({ page }) => {
  await page.goto("/subjects");
  await page.getByRole("button", { name: "Add Subject" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Subject name").fill("   ");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Subject name is required.");
  await save(page, "Subject name", "  Synthetic Physics  ", "Early draft");
  await page.getByRole("link", { name: "Open subject" }).click();
  await page.getByRole("button", { name: "Edit subject" }).click();
  await save(page, "Subject name", "Synthetic Optics", "Updated remarks");

  await addUnitWithTopic(page, "Lab unit", "Lens topic");
  await page.getByRole("button", { name: "Edit unit" }).click();
  await save(page, "Unit title", "Optics unit");
  await page.getByRole("button", { name: "Edit topic" }).click();
  await save(page, "Topic title", "Refraction topic");

  const workspaceURL = page.url();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Synthetic Optics" })).toBeVisible();
  await expect(page.getByText("Updated remarks")).toBeVisible();
  await expect(page.getByRole("navigation").getByRole("link", { name: "My Subjects" })).toHaveAttribute("aria-current", "page");
  await page.getByText("Optics unit", { exact: true }).click();
  await expect(page.getByText("Refraction topic", { exact: true })).toBeVisible();
  await confirmDelete(page, "Delete topic");
  await expect(page.getByText("No topics yet.")).toBeVisible();
  await page.getByRole("button", { name: "Add Topic" }).click();
  await save(page, "Topic title", "Topic to cascade");
  await confirmDelete(page, "Delete unit");
  await expect(page.getByText("Optics unit", { exact: true })).toHaveCount(0);
  expect(await readStoreCounts(page)).toEqual([1, 0, 0]);
  await addUnitWithTopic(page, "Second unit", "Second topic");

  await page.goto("/subjects");
  await addSubject(page, "Synthetic Chemistry");
  await addUnitWithTopic(page, "Bench unit", "Mixtures topic");
  await page.goto(workspaceURL);
  await confirmDelete(page, "Delete subject");
  await expect(page).toHaveURL("/subjects");
  await expect(page.getByRole("heading", { name: "Synthetic Chemistry" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Synthetic Optics" })).toHaveCount(0);
  expect(await readStoreCounts(page)).toEqual([1, 1, 1]);
  await page.getByRole("link", { name: "Open subject" }).click();
  await page.getByText("Bench unit", { exact: true }).click();
  await expect(page.getByText("Mixtures topic", { exact: true })).toBeVisible();
  await page.goto(workspaceURL);
  await expect(page.getByRole("heading", { name: "Subject unavailable" })).toBeVisible();
});

test("rolls back the subject cascade when its final IndexedDB delete fails", async ({ page }) => {
  await page.goto("/subjects");
  await addSubject(page, "Synthetic rollback");
  await addUnitWithTopic(page, "Rollback unit", "Rollback topic");
  const workspaceURL = page.url();

  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.delete;
    IDBObjectStore.prototype.delete = function (key) {
      if (this.name === "subjects") throw new DOMException("Simulated write failure", "UnknownError");
      return original.call(this, key);
    };
  });

  await page.getByRole("button", { name: "Delete subject", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(dialog.getByRole("alert")).toHaveText("The change could not be saved. Please try again.");
  await page.reload();
  await expect(page).toHaveURL(workspaceURL);
  await expect(page.getByRole("heading", { name: "Synthetic rollback" })).toBeVisible();
  await page.getByText("Rollback unit", { exact: true }).click();
  await expect(page.getByText("Rollback topic", { exact: true })).toBeVisible();
  expect(await readStoreCounts(page)).toEqual([1, 1, 1]);
});
