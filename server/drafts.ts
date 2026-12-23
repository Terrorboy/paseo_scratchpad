import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { isBlank } from "../shared/note-name";

/** The location Paseo documents for plugin data; `server.dataDir` is not in 0.22. */
export function defaultDraftDir(): string {
  const home = process.env.PASEO_HOME ?? path.join(homedir(), ".paseo");
  return path.join(home, "plugin-data", "scratchpad", "drafts");
}

/** Unsaved notes, one file each, so they survive an app restart. */
export function createDraftStore(dir: string) {
  const fileFor = (key: string) =>
    path.join(dir, `${createHash("sha256").update(key).digest("hex")}.txt`);

  return {
    async read(key: string): Promise<string> {
      try {
        return await readFile(fileFor(key), "utf8");
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return "";
        throw error;
      }
    },
    async write(key: string, text: string): Promise<void> {
      const file = fileFor(key);
      if (isBlank(text)) {
        await rm(file, { force: true });
        return;
      }
      await mkdir(dir, { recursive: true, mode: 0o700 });
      const temporary = `${file}.${randomUUID()}.tmp`;
      await writeFile(temporary, text, { mode: 0o600 });
      await rename(temporary, file);
    },
  };
}
