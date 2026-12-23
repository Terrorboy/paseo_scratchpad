import { isBlank } from "../shared/note-name";

export interface Note {
  readonly status: "loading" | "ready" | "failed";
  readonly text: string;
  /** The user closed the tab and has not yet chosen what to do with the note. */
  readonly closing: boolean;
  /** The last backup of the draft failed. */
  readonly backupFailed: boolean;
}

export interface DraftBackend {
  read(key: string): Promise<string>;
  write(key: string, text: string): Promise<void>;
}

const LOADING: Note = { status: "loading", text: "", closing: false, backupFailed: false };
const BACKUP_INTERVAL_MS = 300;

/**
 * Notes of this client. They live outside React because a note must outlive its tab: the user
 * decides about it after the tab closed.
 */
export function createNotes(backend: DraftBackend) {
  const notes = new Map<string, Note>();
  const loads = new Map<string, Promise<void>>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const writes = new Map<string, Promise<void>>();
  const listeners = new Set<() => void>();

  const get = (key: string): Note => notes.get(key) ?? LOADING;

  function set(key: string, patch: Partial<Note>) {
    notes.set(key, { ...get(key), ...patch });
    for (const listener of listeners) listener();
  }

  /** Writes of one note run in order, so a late backup cannot bring back a discarded draft. */
  function write(key: string, text: string): Promise<void> {
    const next = (writes.get(key) ?? Promise.resolve())
      .catch(() => {})
      .then(() => backend.write(key, text));
    writes.set(key, next);
    return next;
  }

  function backUp(key: string) {
    clearTimeout(timers.get(key));
    timers.delete(key);
    write(key, get(key).text).then(
      () => notes.has(key) && get(key).backupFailed && set(key, { backupFailed: false }),
      () => notes.has(key) && set(key, { backupFailed: true }),
    );
  }

  return {
    get,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    load(key: string): Promise<void> {
      if (get(key).status === "ready") return Promise.resolve();
      const running = loads.get(key);
      if (running) return running;
      set(key, { status: "loading" });
      const load = (writes.get(key) ?? Promise.resolve())
        .catch(() => {})
        .then(() => backend.read(key))
        .then(
          (text) => set(key, { status: "ready", text }),
          () => set(key, { status: "failed" }),
        )
        .finally(() => loads.delete(key));
      loads.set(key, load);
      return load;
    },
    edit(key: string, text: string) {
      set(key, { text });
      // An interval, not a debounce: steady typing must not postpone the backup.
      if (!timers.has(key)) timers.set(key, setTimeout(() => backUp(key), BACKUP_INTERVAL_MS));
    },
    setClosing(key: string, closing: boolean) {
      set(key, { closing });
    },
    isEmpty: (key: string) => get(key).status === "ready" && isBlank(get(key).text),
    /** Drops the note and its draft. */
    remove(key: string): Promise<void> {
      clearTimeout(timers.get(key));
      timers.delete(key);
      notes.delete(key);
      return write(key, "");
    },
    /** Backs up pending edits now; for when the plugin stops. */
    flush() {
      for (const key of [...timers.keys()]) backUp(key);
    },
  };
}

export type Notes = ReturnType<typeof createNotes>;
