// Minimal static server for the e2e "customer website" pages. Pages get the widget script tag injected.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const port = Number(process.env.PORT ?? 4100);
const appUrl = process.env.APP_URL ?? "http://localhost:3100";
const pages = { "/plain.html": "plain.html", "/hostile.html": "hostile.html" };

createServer((req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${port}`);
  if (url.pathname === "/health") return res.end("ok");
  const file = pages[url.pathname];
  if (!file) {
    res.statusCode = 404;
    return res.end("not found");
  }
  const key = (url.searchParams.get("key") ?? "").replace(/[^\w-]/g, "");
  const html = readFileSync(new URL(file, import.meta.url), "utf8")
    .replaceAll("{{APP_URL}}", appUrl)
    .replaceAll("{{SITE_KEY}}", key);
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.end(html);
}).listen(port, () => console.log(`host fixtures on http://localhost:${port}`));
