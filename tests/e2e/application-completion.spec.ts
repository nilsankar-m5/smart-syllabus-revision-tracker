import { expect, test } from "@playwright/test";
import { version } from "../../package.json";

test("includes Home content in the static shell before client JavaScript runs", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
  });
  try {
    const page = await context.newPage();
    await page.goto("/");
    const main = page.getByRole("main");
    await expect(
      main.getByRole("heading", { name: "Welcome to your study space" }),
    ).toBeVisible();
    await expect(
      main.getByRole("link", { name: "Open Upload Documents" }),
    ).toBeAttached();
    await expect(
      main.getByRole("button", { name: "Try Sample" }),
    ).toBeAttached();
  } finally {
    await context.close();
  }
});

test("opens all guide sections by keyboard and follows its shortcuts", async ({
  page,
}) => {
  await page.goto("/user-guide");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  const sections = page.locator("main details");
  await expect(sections).toHaveCount(8);
  for (const section of await sections.all()) {
    await section.locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(section).toHaveAttribute("open", "");
    await expect(section.locator("p")).toBeVisible();
    await page.keyboard.press("Space");
    await expect(section.locator("p")).toBeHidden();
  }
  const links = page
    .getByRole("navigation", { name: "Guide shortcuts" })
    .getByRole("link");
  await expect(links.nth(0)).toHaveAttribute("href", "/upload");
  await expect(links.nth(1)).toHaveAttribute("href", "/subjects");
  await links.nth(2).press("Enter");
  await expect(page).toHaveURL("/practice");
});

test("shows approved About content and restores focus on desktop and mobile", async ({
  page,
}) => {
  await page.goto("/user-guide");
  const title = "Smart Syllabus & Revision Tracker";
  const about = page.getByRole("dialog", { name: title });
  const button = page.getByRole("button", { name: "About", exact: true });

  await expect(button.locator("svg.lucide-info circle")).toHaveCount(1);
  await button.press("Enter");
  await expect(about.getByRole("heading")).toBeFocused();
  await expect(about.getByRole("heading")).toHaveCSS("text-align", "center");
  await expect(about.getByText(`Version ${version}`)).toHaveCSS(
    "text-align",
    "center",
  );
  await expect(about.locator("#about-description")).toHaveCSS(
    "text-align",
    "center",
  );
  await expect(
    about.getByText("Designed and Developed by H Nilsankar Singha"),
  ).toHaveCSS("text-align", "left");
  const modalBounds = (await about.boundingBox())!;
  const bookBounds = (await about
    .locator("svg.lucide-book-open")
    .boundingBox())!;
  expect(bookBounds.x + bookBounds.width / 2).toBeCloseTo(
    modalBounds.x + modalBounds.width / 2,
    0,
  );
  await expect(about.getByText("Nilsankar’s Lab")).toBeVisible();
  await expect(about.getByText("Explore. Experiment. Discover.")).toBeVisible();
  await expect(
    about.getByText("Local-first and privacy-focused. © 2026"),
  ).toBeVisible();
  const website = about.getByRole("link");
  await expect(website).toHaveAttribute(
    "href",
    "https://nilsankar.vercel.app/",
  );
  await expect(website).toHaveAttribute("target", "_blank");
  await expect(website).toHaveAttribute("rel", "noopener noreferrer");
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();

  await page.setViewportSize({ width: 320, height: 360 });
  const opener = page.getByRole("button", { name: "Open navigation" });
  await opener.press("Enter");
  const drawer = page.getByRole("dialog", { name: "Navigation" });
  const mobileAbout = drawer.getByRole("button", { name: "About" });
  await expect(mobileAbout.locator("svg.lucide-info circle")).toHaveCount(1);
  await mobileAbout.press("Enter");
  await expect(about).toBeVisible();
  expect(
    await about.evaluate((element) => element.getBoundingClientRect().height),
  ).toBeLessThan(360);
  await about
    .getByRole("button", { name: "Close", exact: true })
    .press("Enter");
  await expect(mobileAbout).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
  for (const path of [
    "/",
    "/subjects",
    "/upload",
    "/practice",
    "/revision",
    "/analytics",
    "/data-management",
    "/user-guide",
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBe(320);
  }
});

test("moves only route content and reverses the About entrance before restoring focus", async ({
  page,
}) => {
  await page.goto("/");
  // Home's client-side entrance confirms hydration before we exercise a client-side route change.
  await expect(page.locator("[data-home-order='1']")).toHaveCSS("opacity", "1");
  const sidebar = page.getByRole("complementary", {
    name: "Application sidebar",
  });
  const header = page.getByRole("banner");
  const sidePosition = await sidebar.boundingBox();
  const headerPosition = await header.boundingBox();
  const guide = page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "User Guide" });
  await Promise.all([
    page.waitForFunction(() => {
      const main = document.querySelector("main");
      if (!main?.querySelector("h1")?.textContent?.includes("User Guide"))
        return false;
      const style = getComputedStyle(main);
      return (
        style.transform !== "none" &&
        new DOMMatrixReadOnly(style.transform).m41 < 0 &&
        Number(style.opacity) < 1
      );
    }),
    guide.click(),
  ]);
  expect(await sidebar.boundingBox()).toEqual(sidePosition);
  expect(await header.boundingBox()).toEqual(headerPosition);

  const opener = page.getByRole("button", { name: "About", exact: true });
  const modal = page.getByRole("dialog", {
    name: "Smart Syllabus & Revision Tracker",
  });
  const moving = () => {
    const dialog = document.querySelector(".project-about[open]");
    if (!dialog) return false;
    const style = getComputedStyle(dialog);
    const shade = Number(style.getPropertyValue("--about-shade"));
    const backdrop = getComputedStyle(dialog, "::backdrop").backgroundColor;
    const alpha = Number(backdrop.match(/^rgba\(48, 59, 80, ([\d.]+)\)$/)?.[1]);
    return (
      style.transform !== "none" &&
      new DOMMatrixReadOnly(style.transform).m42 > 0 &&
      Number(style.opacity) < 1 &&
      shade > 0 &&
      shade < 0.43 &&
      alpha > 0 &&
      alpha < 0.43
    );
  };
  await opener.press("Enter");
  await page.waitForFunction(moving);
  await expect(modal.getByRole("heading")).toBeFocused();
  await expect(modal).toHaveCSS("opacity", "1");
  await page.keyboard.press("Escape");
  await page.waitForFunction(moving);
  await expect(modal).toBeHidden();
  await expect(opener).toBeFocused();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await opener.press("Enter");
  await expect(modal).toHaveCSS("opacity", "1");
  await expect(modal).toHaveCSS("transform", "none");
  await modal
    .getByRole("button", { name: "Close", exact: true })
    .press("Enter");
  await expect(modal).toBeHidden();
  await expect(opener).toBeFocused();
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Home", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: /Welcome/ })).toBeVisible();
  await expect(page.getByRole("main")).toHaveCSS("opacity", "1");
  await expect(page.getByRole("main")).toHaveCSS("transform", "none");
  await expect(page.locator("[data-home-order='1']")).toHaveCSS("opacity", "1");
});

test("uses card-relative Home entrances and clips their movement inside the content area", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/subjects");
  await expect(
    page.getByText("Add a subject to start organizing your units and topics."),
  ).toBeVisible();

  await page.goto("/upload");

  const [fileChooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.getByRole("button", { name: "Choose PDF" }).click(),
  ]);

  await fileChooser.setFiles("public/samples/sample-management-notes.pdf");

  await expect(page.getByText(/2 pages extracted/)).toBeVisible();

  await page.getByLabel("Subject name").fill("Synthetic motion");
  await page.getByLabel("Subject remarks").fill("Home entrance checks");

  await expect(page.getByLabel("Subject name")).toHaveValue("Synthetic motion");
  await expect(page.getByLabel("Subject remarks")).toHaveValue(
    "Home entrance checks",
  );

  await page.getByRole("checkbox", { name: /I reviewed/ }).check();
  await expect(
    page.getByRole("button", { name: "Save to subject" }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Save to subject" }).click();

  await expect(page).toHaveURL(/\/subjects\/[^/]+$/);

  await page
    .getByText("Chapter 1: Introduction to Management", { exact: true })
    .click();
  await page.getByRole("link", { name: "Study chapter" }).click();
  await page
    .getByRole("region", { name: "Topic 1: Meaning of Management" })
    .waitFor();
  await page.waitForFunction(
    () =>
      new Promise<boolean>((resolve) => {
        const request = indexedDB.open("smart-syllabus-revision-tracker");
        request.onsuccess = () => {
          const database = request.result;
          const count = database
            .transaction("learning_logs")
            .objectStore("learning_logs")
            .count();
          count.onsuccess = () => {
            database.close();
            resolve(count.result > 0);
          };
        };
      }),
  );

  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const header = page.getByRole("banner");
  const sidebar = page.getByRole("complementary", {
    name: "Application sidebar",
  });
  const bounds = [await header.boundingBox(), await sidebar.boundingBox()];
  const frames = await page.evaluateHandle(() => {
    const samples: {
      order: number;
      x: number;
      y: number;
      width: number;
      height: number;
      opacity: number;
    }[][] = [];
    const stop = performance.now() + 6000;
    function sample() {
      const cards = [
        ...document.querySelectorAll<HTMLElement>("[data-home-order]"),
      ].map((card) => {
        const { width, height } = card.getBoundingClientRect();
        const style = getComputedStyle(card);
        const matrix = new DOMMatrixReadOnly(
          style.transform === "none" ? undefined : style.transform,
        );
        return {
          order: Number(card.dataset.homeOrder),
          x: matrix.m41,
          y: matrix.m42,
          width,
          height,
          opacity: Number(style.opacity),
        };
      });
      if (cards.length) samples.push(cards);
      if (performance.now() < stop) requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
    return samples;
  });
  await nav.getByRole("link", { name: "Home", exact: true }).click();
  expect([await header.boundingBox(), await sidebar.boundingBox()]).toEqual(
    bounds,
  );
  await expect(page.locator(".home")).toHaveCSS("overflow", "clip");
  const browseSlot = page.locator("[data-home-order='2']").locator("..");
  await expect(browseSlot).toHaveCSS("overflow", "clip");
  const supportsClipMargin = await page.evaluate(() =>
    CSS.supports("overflow-clip-margin", "6px"),
  );

  if (supportsClipMargin) {
    await expect(browseSlot).toHaveCSS("overflow-clip-margin", "6px");
  }
  const continueLearning = page.locator("[data-home-order='3']");
  await expect(continueLearning).toHaveCSS("opacity", "1");
  const browseBounds = (await browseSlot.boundingBox())!;
  const continueBounds = (await continueLearning.boundingBox())!;
  expect(browseBounds.x + browseBounds.width + 6).toBeLessThan(
    continueBounds.x,
  );
  const samples = await frames.jsonValue();
  await frames.dispose();
  for (const order of [1, 2, 3]) {
    const cardFrames = samples.flat().filter((card) => card.order === order);
    const start = cardFrames.find((card) => card.opacity <= 0.002);
    expect(
      start,
      `Card ${order} first sampled frames: ${JSON.stringify(cardFrames.slice(0, 3))}`,
    ).toBeDefined();
    if (!start) throw new Error("Missing card entrance frame");
    expect(
      Math.abs(start.x - ((order === 1 ? -1 : 1) * start.width) / 2),
    ).toBeLessThan(1);
    expect(Math.abs(start.y)).toBeLessThan(1);
  }
  expect(
    samples.some(
      (cards) =>
        (cards.find(({ order }) => order === 1)?.opacity ?? 0) > 0.01 &&
        (cards.find(({ order }) => order === 2)?.opacity ?? 1) <= 0.002 &&
        (cards.find(({ order }) => order === 3)?.opacity ?? 1) <= 0.002,
    ),
  ).toBe(true);

  await page.setViewportSize({ width: 320, height: 640 });
  await page.reload();
  await page.waitForFunction(() => {
    const item = document.querySelector("[data-home-order='3']");
    return (
      item &&
      Number(getComputedStyle(item).opacity) > 0 &&
      Number(getComputedStyle(item).opacity) < 1
    );
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  for (const order of [1, 2, 3]) {
    const entrance = page.locator(`[data-home-order="${order}"]`);
    await expect(entrance).toHaveCSS("transform", "none");
    await expect(entrance).toHaveCSS("opacity", "1");
  }
});
