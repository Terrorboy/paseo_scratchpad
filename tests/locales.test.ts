import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";

const dir = path.resolve(import.meta.dirname, "../client/locales");
const load = (tag: string): Record<string, string> =>
  JSON.parse(readFileSync(path.join(dir, `${tag}.json`), "utf8"));
/** The languages in Paseo's own language setting (0.22.3). */
const PASEO_LANGUAGES = ["ar", "en", "es", "fr", "ja", "ko", "pt-BR", "ru", "zh-CN"];
const placeholders = (text = "") => text.match(/\{\{\w+\}\}/g) ?? [];

test("covers the languages of Paseo", () => {
  expect(readdirSync(dir).sort()).toEqual(PASEO_LANGUAGES.map((tag) => `${tag}.json`).sort());
});

test.each(PASEO_LANGUAGES)("%s is complete", (tag) => {
  const en = load("en");
  const messages = load(tag);
  expect(Object.keys(messages)).toEqual(Object.keys(en));
  for (const [key, text] of Object.entries(messages)) {
    expect(text.trim()).not.toBe("");
    expect(placeholders(text)).toEqual(placeholders(en[key]));
  }
});
