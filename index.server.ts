import type { PluginServerContext } from "@getpaseo/plugin/server";
import { createDraftStore, defaultDraftDir } from "./server/drafts";
import { saveNote } from "./server/save-note";
import * as contracts from "./shared/contracts";

export default function contribute(server: PluginServerContext) {
  const drafts = createDraftStore(defaultDraftDir());

  server.handle(contracts.readDraft, async ({ key }) => ({ text: await drafts.read(key) }));
  server.handle(contracts.writeDraft, async ({ key, text }) => {
    await drafts.write(key, text);
    return {};
  });
  server.handle(contracts.saveNote, async ({ workspaceId, path, text }, { paseo }) => {
    const workspace = paseo.workspaces.ref(workspaceId);
    if (!workspace.directory) await workspace.refresh();
    if (!workspace.directory) throw new Error(`Workspace ${workspaceId} has no directory`);
    return saveNote(workspace.directory, path, text);
  });
  return () => {};
}
