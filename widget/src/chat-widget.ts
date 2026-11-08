import { readableTextColor } from "../../src/shared/color";
import { lastSeq, mergeMessages } from "../../src/shared/ordering";
import type { ChatMessage, WidgetConfig } from "../../src/shared/types";
import type { WidgetApi } from "./api";
import { h, icon, randomId } from "./dom";
import { chatIcon, closeIcon, minimizeIcon, sendIcon } from "./icons";
import { writeToken } from "./storage";
import { styles } from "./styles";

type LocalMessage = Omit<ChatMessage, "seq"> & { seq: number | null; status?: "sending" | "failed" };

const TYPING_SEND_INTERVAL_MS = 2500;
const TYPING_DISPLAY_MS = 4000;
const MAX_RECONNECT_DELAY_MS = 30_000;

export interface ChatWidgetOptions {
  api: WidgetApi;
  siteKey: string;
  config: WidgetConfig;
  token?: string;
  messages: ChatMessage[];
}

export class ChatWidget {
  readonly host: HTMLElement;
  private readonly api: WidgetApi;
  private readonly siteKey: string;
  private readonly config: WidgetConfig;
  private token?: string;
  private messages: LocalMessage[];
  private isOpen = false;
  private unread = 0;
  private source?: EventSource;
  private reconnectDelay = 1000;
  private lastTypingSent = 0;
  private typingTimer?: ReturnType<typeof setTimeout>;
  /** Sends go out one at a time: keeps seq order equal to send order and lets the first send mint the token. */
  private outbox: Promise<void> = Promise.resolve();

  private readonly root: HTMLDivElement;
  private readonly panel: HTMLElement;
  private readonly list: HTMLDivElement;
  private readonly typing: HTMLDivElement;
  private readonly typingLabel: HTMLSpanElement;
  private readonly status: HTMLParagraphElement;
  private readonly input: HTMLTextAreaElement;
  private readonly sendButton: HTMLButtonElement;
  private readonly launcher: HTMLButtonElement;
  private readonly badge: HTMLSpanElement;

  constructor(options: ChatWidgetOptions) {
    this.api = options.api;
    this.siteKey = options.siteKey;
    this.config = options.config;
    this.token = options.token;
    this.messages = options.messages;

    this.host = document.createElement("lc-chat-widget");
    // Open mode so integrators and tests can inspect it; isolation comes from the shadow boundary itself.
    const shadow = this.host.attachShadow({ mode: "open" });
    shadow.append(h("style", {}, styles));

    const titleId = "lc-title";
    this.status = h("p", { className: "subtitle" }, h("span", { className: "dot" }), "Typically replies in minutes");
    this.list = h("div", { className: "messages", role: "log", "aria-live": "polite", "aria-label": "Messages" });
    this.typingLabel = h("span", {});
    this.typing = h(
      "div",
      { className: "typing", hidden: true },
      h("span", { className: "dots", "aria-hidden": "true" }, h("i"), h("i"), h("i")),
      this.typingLabel,
    );
    this.input = h("textarea", {
      id: "lc-input",
      className: "input",
      rows: "1",
      maxlength: "2000",
      placeholder: "Write a message…",
      autocomplete: "off",
    });
    this.sendButton = h("button", { type: "submit", className: "send", "aria-label": "Send message", disabled: true });
    this.sendButton.append(icon(sendIcon));
    const closeButton = h("button", { type: "button", className: "icon-btn", "aria-label": "Minimize chat" });
    closeButton.append(icon(minimizeIcon));

    const composer = h(
      "form",
      { className: "composer" },
      h("label", { className: "sr", for: "lc-input" }, "Message"),
      this.input,
      this.sendButton,
    );

    this.panel = h(
      "section",
      { id: "lc-panel", className: "panel", role: "dialog", "aria-labelledby": titleId, hidden: true },
      h(
        "header",
        { className: "header" },
        h("div", { className: "avatar", "aria-hidden": "true" }, this.config.siteName.trim().charAt(0).toUpperCase()),
        h("div", { className: "heading" }, h("p", { className: "title", id: titleId }, this.config.siteName), this.status),
        closeButton,
      ),
      this.list,
      this.typing,
      composer,
      h("p", { className: "foot" }, "You're chatting anonymously"),
    );

    this.badge = h("span", { className: "badge", hidden: true, "aria-hidden": "true" });
    this.launcher = h("button", {
      type: "button",
      className: "launcher",
      "aria-label": `Open chat with ${this.config.siteName}`,
      "aria-expanded": "false",
      "aria-controls": "lc-panel",
    });
    this.launcher.append(icon(chatIcon), icon(closeIcon), this.badge);

    this.root = h("div", { className: "root", "data-position": this.config.position, "data-open": "false" }, this.panel, this.launcher);
    this.root.style.setProperty("--lc-brand", this.config.color);
    this.root.style.setProperty("--lc-on-brand", readableTextColor(this.config.color));
    shadow.append(this.root);

    this.launcher.addEventListener("click", () => this.toggle());
    closeButton.addEventListener("click", () => this.close());
    this.panel.addEventListener("keydown", (e) => e.key === "Escape" && this.close());
    composer.addEventListener("submit", (e) => {
      e.preventDefault();
      this.submit();
    });
    this.input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        this.submit();
      }
    });
    this.input.addEventListener("input", () => this.onInput());

    this.renderMessages();
    if (this.token) this.connect();
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.unread = 0;
    this.syncChrome();
    this.scrollToEnd();
    this.input.focus();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.syncChrome();
    this.launcher.focus();
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  private syncChrome() {
    this.root.dataset.open = String(this.isOpen);
    this.panel.hidden = !this.isOpen;
    this.launcher.setAttribute("aria-expanded", String(this.isOpen));
    this.launcher.setAttribute("aria-label", this.isOpen ? "Close chat" : `Open chat with ${this.config.siteName}`);
    this.badge.hidden = this.unread === 0;
    this.badge.textContent = this.unread > 9 ? "9+" : String(this.unread);
  }

  private onInput() {
    this.input.style.height = "auto";
    this.input.style.height = `${Math.min(this.input.scrollHeight, 120)}px`;
    this.sendButton.disabled = this.input.value.trim() === "";
    const now = Date.now();
    if (this.token && this.input.value && now - this.lastTypingSent > TYPING_SEND_INTERVAL_MS) {
      this.lastTypingSent = now;
      this.api.typing(this.token).catch(() => undefined);
    }
  }

  private submit() {
    const body = this.input.value.trim();
    if (!body) return;
    this.input.value = "";
    this.onInput();
    const message: LocalMessage = {
      id: randomId(),
      seq: null,
      clientId: randomId(),
      author: "visitor",
      authorName: null,
      body,
      createdAt: new Date().toISOString(),
      status: "sending",
    };
    this.messages = mergeMessages(this.messages, [message]);
    this.renderMessages(true);
    this.deliver(message);
  }

  private deliver(message: LocalMessage) {
    this.setPendingStatus(message.clientId!, "sending");
    this.outbox = this.outbox.then(() => this.post(message));
  }

  private async post(message: LocalMessage) {
    try {
      const res = await this.api.send(this.token, message.body, message.clientId!);
      if (res.token !== this.token) {
        this.token = res.token;
        writeToken(this.siteKey, res.token);
        this.connect();
      }
      this.receive(res.message);
    } catch {
      this.setPendingStatus(message.clientId!, "failed");
    }
  }

  private setPendingStatus(clientId: string, status: "sending" | "failed") {
    this.messages = this.messages.map((m) => (m.seq === null && m.clientId === clientId ? { ...m, status } : m));
    this.renderMessages();
  }

  private receive(message: ChatMessage) {
    const isNew = !this.messages.some((m) => m.seq === message.seq);
    this.messages = mergeMessages(this.messages, [message]);
    if (isNew && message.author === "agent") {
      this.hideTyping();
      if (!this.isOpen) {
        this.unread++;
        this.syncChrome();
      }
    }
    this.renderMessages();
  }

  private connect() {
    if (!this.token) return;
    this.source?.close();
    const source = new EventSource(this.api.streamUrl(this.token, lastSeq(this.messages)));
    this.source = source;
    source.addEventListener("message", (e) => this.receive(JSON.parse((e as MessageEvent).data)));
    source.addEventListener("typing", (e) => this.showTyping(JSON.parse((e as MessageEvent).data).name));
    source.onopen = () => {
      this.reconnectDelay = 1000;
      this.setOnline(true);
    };
    source.onerror = () => {
      this.setOnline(false);
      // CONNECTING means the browser retries on its own; CLOSED means we must.
      if (source.readyState === EventSource.CLOSED) {
        setTimeout(() => this.source === source && this.connect(), this.reconnectDelay);
        this.reconnectDelay = Math.min(this.reconnectDelay * 2, MAX_RECONNECT_DELAY_MS);
      }
    };
  }

  private setOnline(online: boolean) {
    this.status.lastChild!.textContent = online ? "Typically replies in minutes" : "Reconnecting…";
  }

  private showTyping(name: string | null) {
    this.typingLabel.textContent = `${name ?? "Someone"} is typing…`;
    this.typing.hidden = false;
    clearTimeout(this.typingTimer);
    this.typingTimer = setTimeout(() => this.hideTyping(), TYPING_DISPLAY_MS);
    this.scrollToEnd();
  }

  private hideTyping() {
    clearTimeout(this.typingTimer);
    this.typing.hidden = true;
  }

  private scrollToEnd() {
    this.list.scrollTop = this.list.scrollHeight;
  }

  private renderMessages(forceScroll = false) {
    const nearBottom = this.list.scrollHeight - this.list.scrollTop - this.list.clientHeight < 80;
    const rows: Node[] = [this.row({ author: "agent", authorName: this.config.siteName, body: this.config.greeting }, false)];
    let previous: LocalMessage | undefined;
    for (const message of this.messages) {
      if (message.author === "system") rows.push(h("p", { className: "system" }, message.body));
      else rows.push(this.row(message, previous?.author === message.author && previous.authorName === message.authorName));
      previous = message;
    }
    this.list.replaceChildren(...rows);
    if (forceScroll || nearBottom) this.scrollToEnd();
  }

  private row(message: Pick<LocalMessage, "author" | "authorName" | "body"> & Partial<LocalMessage>, continued: boolean) {
    const classes = ["row", message.author, continued ? "cont" : "", message.status ? "pending" : ""].join(" ").trim();
    const row = h("div", { className: classes, title: message.createdAt ? new Date(message.createdAt).toLocaleString() : undefined });
    if (message.author === "agent" && !continued && message.authorName) row.append(h("span", { className: "name" }, message.authorName));
    row.append(h("div", { className: "bubble" }, message.body));
    if (message.status === "sending") row.append(h("span", { className: "meta" }, "Sending…"));
    if (message.status === "failed") {
      const retry = h("button", { type: "button" }, "Retry");
      retry.addEventListener("click", () => this.deliver(message as LocalMessage));
      row.append(h("span", { className: "meta failed", role: "alert" }, "Not sent · ", retry));
    }
    return row;
  }
}
