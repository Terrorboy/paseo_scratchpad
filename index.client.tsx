import type { PluginClientContext } from "@getpaseo/plugin/client";
import { z } from "zod";
import { createCloseGuard, PANEL_ID } from "./client/close-guard";
import { messages } from "./client/messages";
import { createNotes } from "./client/notes";
import { createScratchPanel, EDITOR_SCOPE } from "./client/scratch-panel";
import { readDraft, writeDraft } from "./shared/contracts";

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export default function contribute(client: PluginClientContext) {
  const notes = createNotes({
    read: async (key) => (await client.rpc(readDraft, { key })).text,
    write: async (key, text) => void (await client.rpc(writeDraft, { key, text })),
  });
  const guard = createCloseGuard((workspaceId) => client.workspaceLayout(workspaceId), notes);

  client.addWorkspacePanel({
    id: PANEL_ID,
    title: messages.message("title"),
    icon: "NotebookPen",
    // Without an id the panel stays in the "+" menu. Each such tab gets its own identity, so
    // choosing it again opens another scratchpad.
    params: z.object({ id: z.string().optional() }),
    identity: ({ id }) => id ?? newId(),
    Component: createScratchPanel(notes, guard),
  });

  client.addAction({
    id: "new",
    title: messages.message("newScratchpad"),
    icon: "NotebookPen",
    context: "workspace",
    run: ({ workspaceLayout }) =>
      void workspaceLayout.open({ panelId: PANEL_ID, params: { id: newId() } }),
  });
  client.addAction({
    id: "save",
    title: messages.message("saveToProject"),
    icon: "Save",
    context: "workspace",
  });
  client.addKeybinding({ action: "new", combo: "Mod+Alt+N" });
  client.addKeybinding({ action: "save", combo: "Mod+S", when: { scope: EDITOR_SCOPE } });
  client.addCommandCenterItem({
    id: "new-scratchpad",
    action: "new",
    keywords: ["scratch", "note", "memo", "메모", "스크래치"],
  });

  // Tabs restored in the background have no mounted panel yet, so watch their workspaces from here.
  client.paseo.workspaces.list().then(
    (list) => {
      for (const { id } of list.entries) guard.watch(id);
    },
    (error) => console.warn("[scratchpad] Could not list workspaces", error),
  );

  return () => {
    guard.stop();
    notes.flush();
  };
}
