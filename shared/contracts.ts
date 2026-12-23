import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

const draftKey = z.string().min(1).max(500);

export const readDraft = defineRpc({
  name: "draft.read",
  input: z.object({ key: draftKey }),
  output: z.object({ text: z.string() }),
});

/** Blank text removes the draft. */
export const writeDraft = defineRpc({
  name: "draft.write",
  input: z.object({ key: draftKey, text: z.string() }),
  output: z.object({}),
});

export const saveNote = defineRpc({
  name: "note.save",
  input: z.object({ workspaceId: z.string(), path: z.string(), text: z.string() }),
  output: z.discriminatedUnion("status", [
    z.object({ status: z.literal("saved"), path: z.string() }),
    z.object({ status: z.literal("rejected"), reason: z.enum(["exists", "outside", "invalid"]) }),
  ]),
});
