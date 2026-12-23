import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { createDraftStore } from "../server/drafts";
import { saveNote } from "../server/save-note";
import { noteTitle, suggestPath } from "../shared/note-name";

let base: string;
let project: string;
beforeEach(async () => {
  base = await mkdtemp(path.join(tmpdir(), "scratchpad-"));
  project = path.join(base, "project");
  await mkdir(project);
});
afterEach(() => rm(base, { recursive: true, force: true }));

test("saves a note in a new folder of the project", async () => {
  expect(await saveNote(project, "scratchpad/메모.md", "안녕")).toEqual({
    status: "saved",
    path: "scratchpad/메모.md",
  });
  expect(await readFile(path.join(project, "scratchpad/메모.md"), "utf8")).toBe("안녕\n");
});

test("never overwrites a file", async () => {
  await writeFile(path.join(project, "a.md"), "original");
  expect(await saveNote(project, "a.md", "new")).toEqual({ status: "rejected", reason: "exists" });
  expect(await readFile(path.join(project, "a.md"), "utf8")).toBe("original");
});

test("stays inside the project", async () => {
  const outside = { status: "rejected", reason: "outside" };
  await symlink(base, path.join(project, "link"));
  expect(await saveNote(project, "../a.md", "x")).toEqual(outside);
  expect(await saveNote(project, path.join(base, "a.md"), "x")).toEqual(outside);
  expect(await saveNote(project, "link/new/a.md", "x")).toEqual(outside);
  expect(await readdir(base)).toEqual(["project"]);
  expect((await saveNote(project, "..notes.md", "x")).status).toBe("saved");
});

test.each(["", "  ", "folder/", "."])("rejects %j as a file name", async (name) => {
  expect(await saveNote(project, name, "x")).toEqual({ status: "rejected", reason: "invalid" });
});

test("drafts survive a new store and blank text removes them", async () => {
  const dir = path.join(base, "drafts");
  await createDraftStore(dir).write("ws/tab:1", "draft");
  expect(await createDraftStore(dir).read("ws/tab:1")).toBe("draft");
  await createDraftStore(dir).write("ws/tab:1", " \n");
  expect(await createDraftStore(dir).read("ws/tab:1")).toBe("");
  expect(await readdir(dir)).toEqual([]);
});

test("suggests a readable path", () => {
  const now = new Date(2026, 11, 23, 9, 5, 7);
  expect(suggestPath("\n# 회의 메모: a/b\n내용", now)).toBe("scratchpad/2026-12-23-회의-메모-a-b.md");
  expect(suggestPath("../..", now)).toBe("scratchpad/2026-12-23-090507.md");
  expect(noteTitle("\n- 할 일\n")).toBe("할 일");
  expect(noteTitle(" \n")).toBeNull();
});
