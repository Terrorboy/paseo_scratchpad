import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";

const root = path.resolve(import.meta.dirname, "..");
const sources = ["index.client.tsx", "index.server.ts"].concat(
  ["client", "server", "shared"].flatMap((dir) =>
    readdirSync(path.join(root, dir), { recursive: true, encoding: "utf8" })
      .filter((file) => /\.tsx?$/.test(file))
      .map((file) => path.join(dir, file)),
  ),
);

/** Notes never leave the user's Paseo. Adding an import here is a privacy decision. */
const ALLOWED_IMPORTS = new Set([
  "@getpaseo/plugin",
  "@getpaseo/plugin/client",
  "@getpaseo/plugin/client/ui",
  "@getpaseo/plugin/server",
  "react",
  "react-native",
  "zod",
  "node:crypto",
  "node:fs/promises",
  "node:os",
  "node:path",
]);
const NETWORK_OR_EXEC =
  /\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|Linking|HtmlFrame|DocumentFrame|openExternalUrl|openBrowser|eval|require|child_process)\b|\bimport\(|https?:\/\//;

test.each(sources)("%s has no way to send data out", (file) => {
  const code = readFileSync(path.join(root, file), "utf8");
  expect(code).not.toMatch(NETWORK_OR_EXEC);
  for (const [, name] of code.matchAll(/\bfrom\s+"([^"]+)"/g)) {
    if (!name?.startsWith(".")) expect(ALLOWED_IMPORTS).toContain(name);
  }
});

test("ships no runtime dependencies or install scripts", () => {
  const manifest = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  expect(manifest.dependencies).toBeUndefined();
  expect(Object.keys(manifest.scripts).filter((name) => /install|prepare/.test(name))).toEqual([]);
  expect(JSON.parse(readFileSync(path.join(root, "paseo-plugin.json"), "utf8")).build).toBeUndefined();
});
