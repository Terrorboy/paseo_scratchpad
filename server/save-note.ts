import { mkdir, realpath, writeFile } from "node:fs/promises";
import path from "node:path";

export type SaveResult =
  | { status: "saved"; path: string }
  | { status: "rejected"; reason: "exists" | "outside" | "invalid" };

function isInside(root: string, target: string): boolean {
  const relative = path.relative(root, target);
  return relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

async function nearestExisting(dir: string): Promise<string> {
  try {
    return await realpath(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return nearestExisting(path.dirname(dir));
  }
}

/** Creates a new file below `directory`. Never overwrites, and never leaves the project. */
export async function saveNote(
  directory: string,
  requested: string,
  text: string,
): Promise<SaveResult> {
  const name = requested.trim();
  if (!name || /[\\/]$/.test(name) || name.includes("\0")) {
    return { status: "rejected", reason: "invalid" };
  }
  const root = await realpath(directory);
  const target = path.resolve(root, name);
  if (target === root) return { status: "rejected", reason: "invalid" };
  const parent = path.dirname(target);
  // A symlink inside the project can point outside it, so check the real parent too.
  if (!isInside(root, target) || !isInside(root, await nearestExisting(parent))) {
    return { status: "rejected", reason: "outside" };
  }
  try {
    await mkdir(parent, { recursive: true });
    await writeFile(target, text.endsWith("\n") ? text : `${text}\n`, { flag: "wx" });
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException;
    if (code === "EEXIST") return { status: "rejected", reason: "exists" };
    if (code === "ENOTDIR" || code === "ENAMETOOLONG") {
      return { status: "rejected", reason: "invalid" };
    }
    throw error;
  }
  return { status: "saved", path: path.relative(root, target).split(path.sep).join("/") };
}
