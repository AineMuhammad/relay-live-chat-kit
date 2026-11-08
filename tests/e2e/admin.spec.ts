import { expect, test } from "@playwright/test";
import { login, uniqueText } from "./support";

test.describe("dashboard management", () => {
  test.beforeEach(async ({ page }) => login(page));

  test("creates a site, validates origins and customises the widget", async ({ page }) => {
    const name = uniqueText("Docs site");
    await page.goto("/sites");
    await page.getByRole("button", { name: "New site" }).click();
    await page.getByLabel("Site name").fill(name);
    await page.getByLabel("Allowed origins").fill("not-a-url");
    await page.getByRole("button", { name: "Create site" }).click();
    await expect(page.getByText('"not-a-url" is not a valid origin')).toBeVisible();

    await page.getByLabel("Allowed origins").fill("https://docs.example.com\nhttps://*.example.com");
    await page.getByRole("button", { name: "Create site" }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();
    await expect(page.getByTestId("embed-snippet")).toContainText('data-site-key="lc_');

    await page.getByRole("radio", { name: "#A8471F" }).click();
    await page.getByRole("radio", { name: "Bottom left" }).click();
    await page.getByLabel("Greeting").fill("Need a hand with the docs?");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("All changes saved")).toBeVisible();

    await page.reload();
    await expect(page.getByLabel("Hex color")).toHaveValue("#A8471F");
    await expect(page.getByLabel("Greeting")).toHaveValue("Need a hand with the docs?");
    await expect(page.getByLabel("Origins")).toHaveValue("https://docs.example.com\nhttps://*.example.com");
  });

  test("manages canned replies", async ({ page }) => {
    const shortcut = `e2e-${Math.random().toString(36).slice(2, 7)}`;
    await page.goto("/canned");
    await page.getByRole("button", { name: "New reply" }).click();
    await page.getByLabel("Shortcut").fill(shortcut);
    await page.getByLabel("Title").fill("E2E reply");
    await page.getByLabel("Reply text").fill("Thanks {{visitor_name}}!");
    await page.getByRole("button", { name: "Create reply" }).click();
    const item = page.getByTestId("canned-list").locator("li").filter({ hasText: `/${shortcut}` });
    await expect(item).toContainText("Thanks {{visitor_name}}!");

    await item.getByRole("button", { name: "Edit E2E reply" }).click();
    await page.getByLabel("Title").fill("E2E reply edited");
    await page.getByRole("button", { name: "Save" }).click();
    const edited = page.getByTestId("canned-list").locator("li").filter({ hasText: "E2E reply edited" });
    await expect(edited).toBeVisible();

    await edited.getByRole("button", { name: "Delete E2E reply edited" }).click();
    await edited.getByRole("button", { name: "Delete E2E reply edited" }).click();
    await expect(page.getByTestId("canned-list").locator("li").filter({ hasText: `/${shortcut}` })).toHaveCount(0);
  });

  test("adds a teammate who can then sign in", async ({ page, browser }) => {
    const email = `${Math.random().toString(36).slice(2, 8)}@e2e.dev`;
    await page.goto("/team");
    await page.getByRole("button", { name: "Add teammate" }).click();
    await page.getByLabel("Name").fill("Sam Teammate");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Temporary password").fill("demo-password");
    await page.getByRole("button", { name: "Add teammate" }).click();
    await expect(page.getByText(email)).toBeVisible();

    const other = await (await browser.newContext()).newPage();
    await login(other, email);
  });
});
