/**
 * Allowed-origin patterns are either an exact origin (`https://shop.example.com`,
 * `http://localhost:3000`) or a subdomain wildcard (`https://*.example.com`).
 * A wildcard never matches the apex domain itself and the scheme and port must match.
 */

export function normalizeOrigin(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin.toLowerCase();
  } catch {
    return null;
  }
}

export function normalizeOriginPattern(value: string): string | null {
  const trimmed = value.trim().replace(/\/+$/, "");
  const wildcard = /^(https?):\/\/\*\.([^/:*?#]+)(:\d+)?$/i.exec(trimmed);
  if (wildcard) {
    const [, scheme, host, port = ""] = wildcard;
    const probe = normalizeOrigin(`${scheme}://x.${host}${port}`);
    if (!probe) return null;
    return `${scheme.toLowerCase()}://*.${probe.slice(probe.indexOf("x.") + 2)}`;
  }
  if (trimmed.includes("*")) return null;
  try {
    const url = new URL(trimmed);
    // An origin is scheme + host + port only: reject paths, queries, fragments and credentials.
    if (url.pathname !== "/" || url.search || url.hash || url.username || url.password) return null;
  } catch {
    return null;
  }
  return normalizeOrigin(trimmed);
}

export function isOriginAllowed(origin: string | null | undefined, patterns: readonly string[]): boolean {
  if (!origin || origin === "null") return false;
  const candidate = normalizeOrigin(origin);
  if (!candidate) return false;

  return patterns.some((pattern) => {
    if (!pattern.includes("://*.")) return pattern === candidate;
    const [scheme, rest] = pattern.split("://*.");
    const prefix = `${scheme}://`;
    if (!candidate.startsWith(prefix)) return false;
    const hostAndPort = candidate.slice(prefix.length);
    return hostAndPort.endsWith(`.${rest}`) && hostAndPort.length > rest.length + 1;
  });
}
