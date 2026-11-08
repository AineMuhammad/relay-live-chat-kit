export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export async function api<T = unknown>(url: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  const res = await fetch(url, {
    ...rest,
    headers: { ...(json !== undefined && { "Content-Type": "application/json" }), ...headers },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  if (res.status === 401 && typeof window !== "undefined" && !url.startsWith("/api/auth/login")) {
    // Expired session: a hard navigation also resets every client cache.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string; details?: Record<string, string> };
    throw new ApiError(res.status, data.error ?? `Request failed (${res.status})`, data.details ?? {});
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const fetcher = <T,>(url: string) => api<T>(url);

export function newClientId(): string {
  return crypto.randomUUID();
}
