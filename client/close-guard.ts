import type { PluginLayoutTab, PluginWorkspaceLayout } from "@getpaseo/plugin/client";
import type { Notes } from "./notes";

export const PANEL_ID = "scratch";
/** Matched without the plugin ID, which `paseo plugin install --id` can change. */
const PANEL_SUFFIX = `/${PANEL_ID}`;

/** Tabs from the "+" menu carry no id, so their note is named after the tab. */
export function noteKey(workspaceId: string, tabId: string, id: string | undefined): string {
  return id ?? `${workspaceId}/${tabId}`;
}

type LayoutSource = (workspaceId: string) => PluginWorkspaceLayout;

/**
 * Paseo's own close confirmation only offers "Close without saving" and "Cancel", and a plugin
 * cannot add "Save" to it. So the guard lets the tab close, reopens it at once when the note has
 * content, and marks the note as closing. The panel then asks what to do.
 */
export function createCloseGuard(layoutOf: LayoutSource, notes: Notes) {
  const watched = new Map<string, () => void>();
  const decided = new Set<string>();

  function scratchTabs(workspaceId: string): Map<string, PluginLayoutTab> {
    const tabs = layoutOf(workspaceId)
      .get()
      .tabs.filter((tab) => tab.panelId.endsWith(PANEL_SUFFIX));
    return new Map(
      tabs.map((tab) => [noteKey(workspaceId, tab.id, tab.params.id as string | undefined), tab]),
    );
  }

  async function onClosed(workspaceId: string, key: string, paneId: string | null) {
    if (decided.delete(key)) return;
    // A tab restored in the background may close before its panel ever loaded the note.
    await notes.load(key);
    if (notes.isEmpty(key)) return notes.remove(key);
    if (scratchTabs(workspaceId).has(key)) return;
    notes.setClosing(key, true);
    const layout = layoutOf(workspaceId);
    const paneExists = layout.get().panes.some((pane) => pane.id === paneId);
    layout.open(
      { panelId: PANEL_ID, params: { id: key } },
      paneId && paneExists ? { placement: { type: "pane", paneId } } : undefined,
    );
  }

  return {
    watch(workspaceId: string) {
      if (watched.has(workspaceId)) return;
      const layout = layoutOf(workspaceId);
      let known = scratchTabs(workspaceId);
      const unsubscribe = layout.subscribe(() => {
        // No panes means the workspace is gone or not loaded, not that the user closed its tabs.
        if (layout.get().panes.length === 0) return;
        const previous = known;
        known = scratchTabs(workspaceId);
        for (const [key, tab] of previous) {
          if (known.has(key)) continue;
          // Reopen outside the notification, once the layout has settled.
          Promise.resolve()
            .then(() => onClosed(workspaceId, key, tab.paneId))
            .catch((error) => console.warn("[scratchpad] Could not reopen a closed tab", error));
        }
      });
      watched.set(workspaceId, unsubscribe);
    },
    /** Closes the tab for good; the user has decided about its note. */
    close(workspaceId: string, key: string) {
      const tab = scratchTabs(workspaceId).get(key);
      if (tab) {
        decided.add(key);
        layoutOf(workspaceId).close(tab.id);
      }
      this.focusNextClosing(workspaceId);
    },
    /** "Close other tabs" closes several notes at once; ask about them one after another. */
    focusNextClosing(workspaceId: string) {
      for (const [key, tab] of scratchTabs(workspaceId)) {
        if (notes.get(key).closing) return layoutOf(workspaceId).focus(tab.id);
      }
    },
    stop() {
      for (const unsubscribe of watched.values()) unsubscribe();
      watched.clear();
    },
  };
}

export type CloseGuard = ReturnType<typeof createCloseGuard>;
