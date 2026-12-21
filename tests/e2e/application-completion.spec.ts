import { expect, test } from "@playwright/test";
import { version } from "../../package.json";

test("opens all guide sections by keyboard and follows its shortcuts", async ({ page }) => {
  await page.goto("/user-guide");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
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
  const links = page.getByRole("navigation", { name: "Guide shortcuts" }).getByRole("link");
  await expect(links.nth(0)).toHaveAttribute("href", "/upload");
  await expect(links.nth(1)).toHaveAttribute("href", "/subjects");
  await links.nth(2).press("Enter");
  await expect(page).toHaveURL("/practice");
});

test("shows approved About content and restores focus on desktop and mobile", async ({ page }) => {
  await page.goto("/user-guide");
  const title = "Smart Syllabus & Revision Tracker";
  const about = page.getByRole("dialog", { name: title });
  const button = page.getByRole("button", { name: "About", exact: true });

  await button.press("Enter");
  await expect(about.getByRole("heading")).toBeFocused();
  await expect(about.getByText(`Version ${version}`)).toBeVisible();
  await expect(about.getByText("Designed and Developed by H Nilsankar Singha")).toBeVisible();
  await expect(about.getByText("Nilsankar’s Lab")).toBeVisible();
  await expect(about.getByText("Explore. Experiment. Discover.")).toBeVisible();
  await expect(about.getByText("Local-first and privacy-focused. © 2026")).toBeVisible();
  await expect(about.getByRole("link")).toHaveAttribute("href", "https://nilsankar.vercel.app/");
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();

  await page.setViewportSize({ width: 320, height: 360 });
  const opener = page.getByRole("button", { name: "Open navigation" });
  await opener.press("Enter");
  const drawer = page.getByRole("dialog", { name: "Navigation" });
  const mobileAbout = drawer.getByRole("button", { name: "About" });
  await mobileAbout.press("Enter");
  await expect(about).toBeVisible();
  expect(await about.evaluate((element) => element.getBoundingClientRect().height)).toBeLessThan(360);
  await about.getByRole("button", { name: "Close", exact: true }).press("Enter");
  await expect(mobileAbout).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
  for (const path of ["/", "/subjects", "/upload", "/practice", "/revision", "/analytics", "/data-management", "/user-guide"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(320);
  }
});
