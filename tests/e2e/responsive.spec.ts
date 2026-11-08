import { expect, test } from "@playwright/test";
import { login, openHostPage, widget } from "./support";

test.use({ viewport: { width: 375, height: 740 }, reducedMotion: "reduce" });

test.describe("375px wide screens", () => {
  test("inbox switches between list and conversation without horizontal scroll", async ({ page }) => {
    await login(page);
    const rows = page.getByTestId("conversation-row");
    await expect(rows.first()).toBeVisible();
    await rows.first().click();
    await expect(page.getByTestId("message-list")).toBeVisible();
    await expect(rows.first()).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

    await page.getByRole("button", { name: "Back to conversations" }).click();
    await expect(rows.first()).toBeVisible();

    for (const path of ["/sites", "/canned", "/team", "/account"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(375);
    }
  });

  test("the widget opens full screen on phones", async ({ page }) => {
    await openHostPage(page);
    const chat = widget(page);
    await chat.launcher.click();
    const box = await chat.panel.boundingBox();
    expect(box).toMatchObject({ x: 0, y: 0, width: 375, height: 740 });
    await chat.root.getByRole("button", { name: "Minimize chat" }).click();
    await expect(chat.launcher).toBeVisible();
  });
});
