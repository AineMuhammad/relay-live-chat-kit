import { expect, type Page } from "@playwright/test";

export const APP_URL = "http://localhost:3100";
export const HOST_URL = "http://localhost:4100";
/** Same server as HOST_URL but a different origin, which is not in the allow-list. */
export const FOREIGN_HOST_URL = "http://127.0.0.1:4100";

export const E2E_SITE = {
  name: "E2E Host",
  publicKey: "lc_e2e_host",
  allowedOrigins: [HOST_URL],
  color: "#7A2E6B",
  position: "bottom-right" as const,
  greeting: "Hello from the e2e site!",
};

export async function login(page: Page, email = "maya@demo.dev") {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("demo-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/inbox/);
  await expect(page.getByTestId("connection-status")).toHaveAttribute("data-status", "live");
}

/** Widget elements live in an open shadow root; Playwright's CSS locators pierce it. */
export function widget(page: Page) {
  const root = page.locator("lc-chat-widget");
  return {
    root,
    launcher: root.locator("button.launcher"),
    panel: root.locator("section.panel"),
    input: root.getByRole("textbox", { name: "Message" }),
    messages: root.locator(".messages"),
    typing: root.locator(".typing"),
    async send(text: string) {
      await this.input.fill(text);
      await this.input.press("Enter");
      await expect(root.locator(".row.visitor .bubble", { hasText: text })).toBeVisible();
      await expect(root.locator(".row.visitor.pending")).toHaveCount(0);
    },
  };
}

export async function openHostPage(page: Page, file = "plain.html", base = HOST_URL) {
  await page.goto(`${base}/${file}?key=${E2E_SITE.publicKey}`);
}

export const uniqueText = (label: string) => `${label} ${Math.random().toString(36).slice(2, 8)}`;
