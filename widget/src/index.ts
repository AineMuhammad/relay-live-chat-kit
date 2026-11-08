import { isHexColor } from "../../src/shared/color";
import type { WidgetConfig } from "../../src/shared/types";
import { createApi } from "./api";
import { ChatWidget } from "./chat-widget";
import { readToken, writeToken } from "./storage";

declare global {
  interface Window {
    LiveChat?: Pick<ChatWidget, "open" | "close" | "toggle">;
    __livechatLoaded?: boolean;
  }
}

// next/script and tag managers inject scripts dynamically, where currentScript can be null.
const script =
  (document.currentScript as HTMLScriptElement | null) ??
  document.querySelector<HTMLScriptElement>('script[data-site-key][src*="widget"]');

/** data-* attributes on the script tag override the appearance saved in the dashboard. */
function applyOverrides(config: WidgetConfig, data: DOMStringMap): WidgetConfig {
  return {
    ...config,
    ...(data.color && isHexColor(data.color) && { color: data.color }),
    ...((data.position === "bottom-left" || data.position === "bottom-right") && { position: data.position }),
    ...(data.greeting && { greeting: data.greeting }),
  };
}

async function boot(script: HTMLScriptElement) {
  const siteKey = script.dataset.siteKey;
  if (!siteKey) return console.warn("[livechat] Missing data-site-key on the widget script tag.");
  // The snippet may be pasted twice or injected by both a CMS and a tag manager.
  if (window.__livechatLoaded) return;
  window.__livechatLoaded = true;

  const api = createApi(new URL(script.src).origin, siteKey);
  let token = readToken(siteKey);
  let session;
  try {
    session = await api.session(token);
  } catch {
    return console.warn(`[livechat] Could not start. Is ${location.origin} in the allowed origins for this site key?`);
  }
  if (token && !session.visitor) {
    writeToken(siteKey, null);
    token = undefined;
  }

  const widget = new ChatWidget({
    api,
    siteKey,
    token,
    config: applyOverrides(session.config, script.dataset),
    messages: session.messages,
  });
  document.documentElement.append(widget.host);
  window.LiveChat = { open: () => widget.open(), close: () => widget.close(), toggle: () => widget.toggle() };
}

if (script) void boot(script);
