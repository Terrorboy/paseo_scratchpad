const DEFAULT_FOLDER = "scratchpad";

function firstLine(text: string): string {
  return (
    text
      .split("\n")
      .map((line) => line.replace(/^[#>\-*\s]+/, "").trim())
      .find(Boolean) ?? ""
  );
}

export function isBlank(text: string): boolean {
  return text.trim() === "";
}

/** The tab title: the first line with content, or null for a blank note. */
export function noteTitle(text: string): string | null {
  const line = firstLine(text);
  return line ? Array.from(line).slice(0, 30).join("") : null;
}

/** Suggested path in the project: `scratchpad/2026-12-23-first-line.md`. */
export function suggestPath(text: string, now: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  const date = [now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate())].join("-");
  const slug = Array.from(firstLine(text).replace(/[^\p{L}\p{M}\p{N}]+/gu, "-"))
    .slice(0, 40)
    .join("")
    .replace(/^-+|-+$/g, "");
  const time = [now.getHours(), now.getMinutes(), now.getSeconds()].map(pad).join("");
  return `${DEFAULT_FOLDER}/${date}-${slug || time}.md`;
}
