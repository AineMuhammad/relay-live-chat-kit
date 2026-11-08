import { expect, test } from "@playwright/test";
import { E2E_SITE, FOREIGN_HOST_URL, HOST_URL, openHostPage, widget } from "./support";

test.describe("allowed origins", () => {
  test("the widget renders on an allowed origin", async ({ page }) => {
    await openHostPage(page);
    await expect(widget(page).launcher).toBeVisible();
  });

  test("the widget refuses to start on an origin that is not allowed", async ({ page }) => {
    const warnings: string[] = [];
    page.on("console", (msg) => msg.type() === "warning" && warnings.push(msg.text()));
    await openHostPage(page, "plain.html", FOREIGN_HOST_URL);
    await expect.poll(() => warnings.join("\n")).toContain("Could not start");
    await expect(page.locator("lc-chat-widget")).toHaveCount(0);
  });

  test("the API rejects disallowed origins and accepts allowed ones", async ({ request }) => {
    const call = (origin: string) =>
      request.post(`/api/widget/session?key=${E2E_SITE.publicKey}`, { headers: { origin }, data: {} });
    const denied = await call(FOREIGN_HOST_URL);
    expect(denied.status()).toBe(403);
    expect(denied.headers()["access-control-allow-origin"]).toBeUndefined();

    const allowed = await call(HOST_URL);
    expect(allowed.status()).toBe(200);
    expect(allowed.headers()["access-control-allow-origin"]).toBe(HOST_URL);
  });
});
