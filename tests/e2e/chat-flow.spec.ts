import { expect, test } from "@playwright/test";
import { login, openHostPage, uniqueText, widget } from "./support";

test.describe("live chat between a visitor and an agent", () => {
  test("messages, typing indicators, canned replies, assignment and status in real time", async ({ browser }) => {
    const agentPage = await (await browser.newContext()).newPage();
    const visitorPage = await (await browser.newContext()).newPage();
    await login(agentPage);

    // Visitor starts a chat from the customer's site (a different origin).
    await openHostPage(visitorPage);
    const chat = widget(visitorPage);
    await chat.launcher.click();
    await expect(chat.panel).toBeVisible();
    await expect(chat.panel).toContainText("Hello from the e2e site!");
    const opener = uniqueText("Hi, my order has not arrived");
    await chat.send(opener);

    // It appears in the agent's inbox without a reload.
    const row = agentPage.getByTestId("conversation-row").filter({ hasText: opener });
    await expect(row).toBeVisible();
    await row.click();
    const visitorName = await agentPage.getByTestId("conversation-title").innerText();
    const visitorRow = agentPage.getByTestId("conversation-row").filter({ hasText: visitorName });
    const thread = agentPage.getByTestId("message-list");
    await expect(thread.getByText(opener)).toBeVisible();

    // Visitor typing shows up for the agent.
    await chat.input.pressSequentially("one more thing", { delay: 20 });
    await expect(agentPage.getByTestId("typing-indicator")).toContainText("is typing");

    // Agent answers with a canned reply; the visitor sees the agent typing, then the reply.
    const composer = agentPage.getByRole("combobox", { name: /Reply to/ });
    await composer.fill("/hel");
    await expect(agentPage.getByRole("option", { name: /Warm greeting/ })).toBeVisible();
    await expect(chat.typing).toBeVisible();
    await expect(chat.typing).toContainText("Maya Okafor is typing");
    await composer.press("Enter");
    await expect(composer).toHaveValue(/I'm Maya from E2E Host/);
    await composer.press("Enter");
    await expect(chat.messages.locator(".row.agent .bubble", { hasText: "I'm Maya from E2E Host" })).toBeVisible();
    await expect(chat.messages.locator(".row.agent .name").last()).toHaveText("Maya Okafor");

    // Assignment.
    await agentPage.getByRole("button", { name: "Assign to me" }).click();
    await expect(agentPage.getByRole("combobox", { name: "Assignee", exact: true })).toHaveValue(/.+/);
    await agentPage.getByRole("tab", { name: "Mine" }).click();
    await expect(visitorRow).toBeVisible();

    // Closing moves it to "Closed" and tells the visitor.
    await agentPage.getByRole("button", { name: "Close", exact: true }).click();
    await expect(chat.messages.locator(".system")).toContainText("Maya Okafor closed the conversation");
    await expect(visitorRow).toHaveCount(0);
    await agentPage.getByRole("tab", { name: "Closed" }).click();
    await expect(visitorRow).toBeVisible();

    // A new visitor message reopens it.
    const followUp = uniqueText("Actually, one more question");
    await chat.input.fill("");
    await chat.send(followUp);
    await expect(visitorRow).toHaveCount(0);
    await agentPage.getByRole("tab", { name: "Open" }).click();
    await expect(visitorRow).toContainText(followUp);
  });

  test("conversation history persists across page loads", async ({ page }) => {
    await openHostPage(page);
    const chat = widget(page);
    await chat.launcher.click();
    const first = uniqueText("Persist me");
    await chat.send(first);

    await page.reload();
    const again = widget(page);
    await again.launcher.click();
    await expect(again.messages.getByText(first)).toBeVisible();
  });

  test("keeps messages in send order for both sides", async ({ browser }) => {
    const visitorPage = await (await browser.newContext()).newPage();
    await openHostPage(visitorPage);
    const chat = widget(visitorPage);
    await chat.launcher.click();
    const tag = uniqueText("order");
    const sent = [1, 2, 3, 4, 5, 6].map((n) => `${tag} #${n}`);
    for (const text of sent) {
      await chat.input.fill(text);
      await chat.input.press("Enter");
    }
    await expect(chat.messages.locator(".row.visitor.pending")).toHaveCount(0);
    await expect(chat.messages.locator(".row.visitor .bubble")).toHaveText(sent);

    await visitorPage.reload();
    const reloaded = widget(visitorPage);
    await reloaded.launcher.click();
    await expect(reloaded.messages.locator(".row.visitor .bubble")).toHaveText(sent);

    const agentPage = await (await browser.newContext()).newPage();
    await login(agentPage);
    await agentPage.getByTestId("conversation-row").filter({ hasText: `${tag} #6` }).click();
    await expect(agentPage.getByTestId("message").filter({ hasText: tag })).toHaveText(sent);
  });
});
