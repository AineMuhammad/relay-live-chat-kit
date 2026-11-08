import { expect, test, type Page } from "@playwright/test";
import { E2E_SITE, openHostPage, uniqueText, widget } from "./support";

/** Geometry and computed styles of key widget parts, used to compare a plain page with a hostile one. */
async function snapshot(page: Page) {
  const chat = widget(page);
  await chat.launcher.click();
  await expect(chat.panel).toBeVisible();
  await page.mouse.move(0, 0);
  return page.locator("lc-chat-widget").evaluate((host) => {
    const root = host.shadowRoot!;
    const pick = (selector: string, props: string[]) => {
      const el = root.querySelector(selector)!;
      const style = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      return {
        box: [Math.round(box.width), Math.round(box.height), Math.round(innerWidth - box.right), Math.round(innerHeight - box.bottom)],
        ...(Object.fromEntries(props.map((p) => [p, style.getPropertyValue(p)])) as Record<string, string>),
      } as { box: number[] } & Record<string, string>;
    };
    const typography = ["font-family", "font-size", "line-height", "letter-spacing", "text-transform", "color"];
    return {
      launcher: pick(".launcher", ["background-color", "border-radius", "opacity", "display"]),
      panel: pick(".panel", ["background-color", "border-radius", "display"]),
      header: pick(".header", ["background-color", ...typography]),
      greeting: pick(".row.agent .bubble", ["background-color", "padding-top", ...typography]),
      input: pick(".input", ["font-size", "padding-left", "border-top-width"]),
      send: pick(".send", ["background-color"]),
    };
  });
}

test.describe("widget isolation", () => {
  test("renders identically on a page with hostile global CSS", async ({ browser }) => {
    // Reduced motion skips the open animation so geometry is measured at rest.
    const options = { viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" as const };
    const plainPage = await browser.newPage(options);
    const hostilePage = await browser.newPage(options);
    await openHostPage(plainPage, "plain.html");
    await openHostPage(hostilePage, "hostile.html");

    const plain = await snapshot(plainPage);
    const hostile = await snapshot(hostilePage);
    expect(hostile).toEqual(plain);

    // And the plain rendering is the intended design, not just "equally broken".
    expect(plain.launcher["background-color"]).toBe("rgb(122, 46, 107)");
    expect(plain.launcher.box.slice(0, 2)).toEqual([58, 58]);
    expect(plain.greeting["font-size"]).toBe("14px");
    expect(plain.greeting["font-family"]).not.toContain("Comic Sans");
    expect(plain.panel.box[0]).toBe(376);
  });

  test("remains fully usable under hostile CSS", async ({ page }) => {
    await openHostPage(page, "hostile.html");
    const chat = widget(page);
    await expect(chat.launcher).toBeVisible();
    await chat.launcher.click();
    await expect(chat.panel).toContainText(E2E_SITE.greeting);
    await chat.send(uniqueText("Sent from a hostile page"));
    await page.keyboard.press("Escape");
    await expect(chat.panel).toBeHidden();
    await expect(chat.launcher).toBeFocused();
  });
});
