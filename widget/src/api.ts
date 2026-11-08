import type { ChatMessage, WidgetConfig } from "../../src/shared/types";

export class WidgetApiError extends Error {
  constructor(readonly status: number) {
    super(`Live chat request failed (${status})`);
  }
}

export interface SessionResponse {
  config: WidgetConfig;
  visitor: { name: string } | null;
  messages: ChatMessage[];
}

export function createApi(baseUrl: string, siteKey: string) {
  const url = (path: string, params: Record<string, string> = {}) => {
    const u = new URL(path, baseUrl);
    u.searchParams.set("key", siteKey);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    return u.toString();
  };

  async function post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(url(path), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "omit",
    });
    if (!res.ok) throw new WidgetApiError(res.status);
    return (res.status === 204 ? undefined : await res.json()) as T;
  }

  return {
    session: (token: string | undefined) =>
      post<SessionResponse>("/api/widget/session", { token, pageUrl: location.href }),
    send: (token: string | undefined, body: string, clientId: string) =>
      post<{ token: string; message: ChatMessage }>("/api/widget/messages", {
        token,
        body,
        clientId,
        pageUrl: location.href,
      }),
    typing: (token: string) => post<void>("/api/widget/typing", { token }),
    streamUrl: (token: string, after: number) => url("/api/widget/stream", { token, after: String(after) }),
  };
}

export type WidgetApi = ReturnType<typeof createApi>;
