import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const PAGES = ["index", "loom", "poster", "fees", "clinic"];
const headline = (page: Page) => page.getByRole("heading", { level: 1 });

for (const name of PAGES)
  test(`${name} opens cleanly, fits the screen and passes accessibility checks`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`/${name}.html`);
    await expect(headline(page)).not.toBeEmpty();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
    expect(errors).toEqual([]);
  });

test("every link on the cover leads to a tool and back", async ({ page }) => {
  await page.goto("/");
  for (const tool of ["Loom", "Print Shop", "Small Slice", "Full Clinic"]) {
    await page.getByRole("link", { name: tool }).click();
    await expect(page.locator(".back span")).toHaveText(tool);
    await page.getByRole("link", { name: "Workshop" }).click();
    await expect(headline(page)).toContainText("shop");
  }
});

test("the loom warns when a cloth would come apart, and saves a loom file", async ({ page }) => {
  await page.goto("/loom.html");
  await page.getByRole("button", { name: "Two layers" }).click();
  await expect(headline(page)).toContainText("separate layers");
  await page.getByRole("button", { name: "Twill" }).click();
  await expect(headline(page)).toContainText("hard to snag");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download for a loom (WIF)" }).click()]);
  expect(file.suggestedFilename()).toBe("twill.wif");
  expect(await readFile(await file.path(), "utf8")).toContain("[THREADING]");
});

test("arrow keys move around the draft", async ({ page }) => {
  await page.goto("/loom.html");
  await page.locator('[aria-label^="Threading"] [data-at="0-0"]').focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await expect(page.locator('[aria-label^="Threading"] [data-at="1-1"]')).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator('[aria-label^="Threading"] [data-at="1-1"]')).toHaveAttribute("aria-pressed", "true");
});

test("the poster takes any words and saves with its own typeface", async ({ page }) => {
  await page.goto("/poster.html");
  await page.getByLabel("Title").fill('Salt & <b>"Pepper"</b>');
  await expect(page.locator(".sheet text").first()).toBeVisible();
  await expect(page.locator(".sheet b")).toHaveCount(0);
  const [svg] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save for print (SVG)" }).click()]);
  expect(await readFile(await svg.path(), "utf8")).toContain("@font-face");
  const [png] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a picture (PNG)" }).click()]);
  expect((await readFile(await png.path())).length).toBeGreaterThan(20000);
  await page.getByLabel("Title").fill("");
  await expect(headline(page)).toHaveText("Write a title to start.");
});

test("a higher fee takes more", async ({ page }) => {
  await page.goto("/fees.html");
  await expect(headline(page)).toHaveText("A 1% fee takes 17% of the money.");
  await page.getByLabel("Fee on the costly fund").fill("2");
  await expect(headline(page)).toHaveText("A 2% fee takes 31% of the money.");
  await page.getByLabel("Fee on the costly fund").fill("0");
  await expect(headline(page)).toHaveText("With no fee, you keep all of it.");
});

test("the clinic books exactly full when nobody misses a visit", async ({ page }) => {
  await page.goto("/clinic.html");
  await page.getByLabel("Patients who miss their visit").fill("0");
  await expect(headline(page)).toContainText("Book 20. Extra");
  await page.getByRole("button", { name: "Try another day" }).click();
  await expect(page.locator("figcaption")).toContainText("20 of 20 came. Exactly full.");
});

test("a copied link opens the same settings, and a damaged one still opens", async ({ page, context }) => {
  await page.goto("/fees.html");
  await page.getByLabel("Years").fill("12");
  await page.getByRole("button", { name: "Copy a link" }).click();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  const other = await context.newPage();
  await other.goto(link);
  await expect(other.getByLabel("Years")).toHaveValue("12");
  const third = await context.newPage();
  await third.goto("/loom.html#%7B%22draft%22%3A5%7D");
  await expect(headline(third)).toContainText("cloth");
});
