/**
 * Browsers omit the Origin header on same-origin GETs (e.g. the widget's EventSource on the
 * dashboard's own /demo page). Sec-Fetch-Site lets us recover it without trusting Referer.
 */
export function requestOrigin(request: Request): string | null {
  const origin = request.headers.get("origin");
  if (origin) return origin;
  if (request.headers.get("sec-fetch-site") === "same-origin") return new URL(request.url).origin;
  return null;
}

export function corsHeaders(origin: string): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Last-Event-ID",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
}
