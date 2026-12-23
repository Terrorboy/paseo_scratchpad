Scratchpad adds a blank note that fills a whole workspace tab. Open one, type, and decide when you close the tab: save the note as a file in the project, drop it, or cancel and keep writing.

## Using it

Choose Scratchpad in the workspace "+" menu, or press Cmd+Option+N (Ctrl+Alt+N on Windows and Linux). You can open several at once. Empty notes close without a question.

Saving suggests a path such as `scratchpad/2026-12-23-first-line.md`, which you can edit. Existing files are never overwritten, and the path must stay inside the workspace directory. Cmd+S or Ctrl+S saves without closing first and opens the saved file.

Both shortcuts can be changed in Settings, under Shortcuts. The interface follows the language set in Paseo and covers all nine languages Paseo offers.

## Your data

- The plugin makes no network requests of its own, and has no analytics and no third-party runtime dependencies. Notes travel only over the connection between your Paseo app and your Paseo daemon.
- While you type, the text is backed up on the daemon machine in `plugin-data/scratchpad/drafts` inside the Paseo home, readable only by your user account. Drafts are not encrypted. The backup is removed when you save or drop the note.
- A file you save is an ordinary project file. Agents and Git can see it.

## Limits

- Archiving a workspace that has open scratchpads does not ask about them. Their drafts stay in the folder above.
- In a worktree, notes are saved in that worktree.
- Requires Paseo 0.22.3 or later.
