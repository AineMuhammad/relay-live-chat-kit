// Bundles the widget into public/widget.js. `--watch` rebuilds on change.
import { build, context } from "esbuild";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const options = {
  entryPoints: ["widget/src/index.ts"],
  outfile: "public/widget.js",
  bundle: true,
  minify: true,
  format: "iife",
  target: ["es2019"],
  sourcemap: false,
  legalComments: "none",
  logLevel: "info",
};

if (process.argv.includes("--watch")) {
  const ctx = await context(options);
  await ctx.watch();
} else {
  await build(options);
  const size = gzipSync(readFileSync(options.outfile)).length;
  console.log(`widget.js: ${(size / 1024).toFixed(1)} KB gzipped`);
}
