import type { PluginLayoutTab, PluginWorkspaceLayout } from "@getpaseo/plugin/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createCloseGuard } from "../client/close-guard";
import { createNotes } from "../client/notes";

function fakeLayout() {
  let tabs: PluginLayoutTab[] = [];
  let panes = [{ id: "main", kind: "main" as const, tabIds: [], activeTabId: null }];
  const listeners = new Set<(event: { type: "changed" }) => void>();
  const emit = () => listeners.forEach((listener) => listener({ type: "changed" }));
  const layout = {
    get: () => ({ tabs, panes }),
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    open: vi.fn(({ params }: { params: { id: string } }) => {
      tabs = [...tabs, tab(`tab-${params.id}`, params.id)];
      emit();
    }),
    close: vi.fn((id: string) => {
      tabs = tabs.filter((entry) => entry.id !== id);
      emit();
    }),
    focus: vi.fn(),
  };
  return {
    layout,
    add(...added: PluginLayoutTab[]) {
      tabs = [...tabs, ...added];
      emit();
    },
    closeAll() {
      tabs = [];
      emit();
    },
    unload() {
      tabs = [];
      panes = [];
      emit();
    },
  };
}

const tab = (id: string, noteId?: string, pluginId = "scratchpad") =>
  ({ id, paneId: "main", panelId: `${pluginId}/scratch`, params: { id: noteId } }) as never;

function setup(drafts: Record<string, string> = {}) {
  const backend = {
    read: vi.fn(async (key: string) => drafts[key] ?? ""),
    write: vi.fn(async (key: string, text: string) => {
      if (text) drafts[key] = text;
      else delete drafts[key];
    }),
  };
  const notes = createNotes(backend);
  const fake = fakeLayout();
  const guard = createCloseGuard(() => fake.layout as unknown as PluginWorkspaceLayout, notes);
  guard.watch("ws");
  return { drafts, backend, notes, guard, ...fake };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());
const settle = () => vi.advanceTimersByTimeAsync(1000);

test("closing a tab with content reopens it and asks", async () => {
  const s = setup();
  s.add(tab("t1", "a"));
  await s.notes.load("a");
  s.notes.edit("a", "hello");
  s.layout.close("t1");
  await settle();
  expect(s.layout.open).toHaveBeenCalledOnce();
  expect(s.notes.get("a")).toMatchObject({ text: "hello", closing: true });
});

test("asks when the plugin is installed under another ID", async () => {
  const s = setup({ a: "1" });
  s.add(tab("t1", "a", "my-notes"));
  s.layout.close("t1");
  await settle();
  expect(s.notes.get("a").closing).toBe(true);
});

test("closing an empty tab does not ask", async () => {
  const s = setup();
  s.add(tab("t1", "a"));
  await s.notes.load("a");
  s.layout.close("t1");
  await settle();
  expect(s.layout.open).not.toHaveBeenCalled();
});

test("asks about a restored tab that was never shown", async () => {
  const s = setup({ "ws/t1": "from last time" });
  s.add(tab("t1"));
  s.layout.close("t1");
  await settle();
  expect(s.notes.get("ws/t1")).toMatchObject({ text: "from last time", closing: true });
});

test("a decided note closes for good and its late backup does not return", async () => {
  const s = setup();
  s.add(tab("t1", "a"));
  await s.notes.load("a");
  s.notes.edit("a", "hello");
  s.guard.close("ws", "a");
  await s.notes.remove("a");
  await settle();
  expect(s.layout.open).not.toHaveBeenCalled();
  expect(s.drafts).toEqual({});
});

test("closing several tabs asks about each", async () => {
  const s = setup({ a: "1", b: "2" });
  s.add(tab("t1", "a"), tab("t2", "b"));
  s.closeAll();
  await settle();
  expect(s.layout.open).toHaveBeenCalledTimes(2);
  s.guard.close("ws", "b");
  expect(s.layout.focus).toHaveBeenCalledWith("tab-a");
});

test("an unloaded workspace is not a closed tab", async () => {
  const s = setup({ a: "1" });
  s.add(tab("t1", "a"));
  s.unload();
  await settle();
  expect(s.layout.open).not.toHaveBeenCalled();
  expect(s.drafts).toEqual({ a: "1" });
});

test("a failed load is not treated as an empty note", async () => {
  const s = setup({ a: "1" });
  s.backend.read.mockRejectedValueOnce(new Error("offline"));
  s.add(tab("t1", "a"));
  s.layout.close("t1");
  await settle();
  expect(s.drafts).toEqual({ a: "1" });
  expect(s.layout.open).toHaveBeenCalledOnce();
});

test("backs up while the user keeps typing", async () => {
  const s = setup();
  await s.notes.load("a");
  for (let i = 0; i < 10; i++) {
    s.notes.edit("a", `text ${i}`);
    await vi.advanceTimersByTimeAsync(100);
  }
  expect(s.drafts.a).toBeDefined();
  await settle();
  expect(s.drafts.a).toBe("text 9");
});
