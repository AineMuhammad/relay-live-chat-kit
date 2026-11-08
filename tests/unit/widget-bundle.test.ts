import { build } from "esbuild";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";

describe("widget bundle", () => {
  it("stays under the 30 KB gzipped budget", async () => {
    const result = await build({
      entryPoints: ["widget/src/index.ts"],
      bundle: true,
      minify: true,
      format: "iife",
      target: ["es2019"],
      write: false,
    });
    const gzipped = gzipSync(result.outputFiles[0].contents).length;
    expect(gzipped).toBeLessThan(30 * 1024);
  });
});
