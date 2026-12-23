# Scratchpad for Paseo

English | [한국어](README.ko.md)

A blank note that fills a whole [Paseo](https://paseo.sh) workspace tab. When you close the tab, choose **Save**, **Don't save** or **Cancel**.

| Write in the whole tab | Decide when you close it |
| --- | --- |
| ![A scratchpad filling the tab](assets/screenshot-editor.png) | ![The save dialog over a scratchpad](assets/screenshot-close.png) |

| Action | How |
| --- | --- |
| New scratchpad | `+` in the tab row → Scratchpad, or `⌘⌥N` (`Ctrl+Alt+N`) |
| Save to the project without closing first | `⌘S` (`Ctrl+S`) |
| Change the shortcuts | Settings → Shortcuts |

Notes are saved to `scratchpad/<date>-<first line>.md` by default, and you can change the path when saving. Existing files are never overwritten. The interface follows the language set in Paseo.

## Install

Requires Paseo 0.22.3 or later. Turn on **Enable plugins** in Settings → Plugins, then run:

```bash
paseo plugin add git:Terrorboy/paseo_scratchpad
```

If the `paseo` command is missing on macOS, use `/Applications/Paseo.app/Contents/Resources/bin/paseo`.

## Privacy and security

- The plugin makes no network requests. Notes travel only between your Paseo app and your Paseo daemon. `tests/privacy.test.ts` fails on network APIs, external URLs, imports outside an allowlist, and runtime dependencies.
- While you type, a draft is backed up in `$PASEO_HOME/plugin-data/scratchpad/drafts` as unencrypted text that only your user account can read. It is removed when you save or drop the note.
- Notes cannot be saved outside the workspace, including through symbolic links.
- Note contents are never logged.

Archiving a workspace with open scratchpads does not ask about them. Their drafts stay in the folder above.

## Project layout

```text
paseo-plugin.json     Plugin ID and supported Paseo versions
index.client.tsx      App side: panel, shortcuts, commands
index.server.ts       Daemon side: RPC handlers
client/
  scratch-panel.tsx   The tab
  save-dialog.tsx     The save dialog
  close-guard.ts      Detects closed tabs
  notes.ts            Note state and draft backup
  locales/            One JSON file per language
server/
  drafts.ts           Draft files
  save-note.ts        Saving to the project
shared/               RPC contracts and file naming
tests/                Unit, translation and privacy tests
OVERVIEW.md           Registry listing page
```

## Development

1. Clone the repository and install that directory with `paseo plugin install /absolute/path/to/paseo_scratchpad`. Run `npm install` once, then `npm run check` (types and tests) after each change.
2. Apply the change with `paseo plugin reload scratchpad`. Read errors with `paseo plugin logs scratchpad`.
3. For a release, raise `version` in `package.json` and update `CHANGELOG.md`.
4. When using a newer Paseo API, raise `requirements.paseo` in `paseo-plugin.json` and the `@getpaseo/plugin` version together.
5. Keep `README.md` and `README.ko.md` in step.

### Why a closed tab reopens

Paseo's own close confirmation (`tab.setModified`) offers only "Close without saving" and "Cancel", and a plugin cannot add "Save". So `close-guard.ts` reopens the closed tab at once and shows its own dialog. If Paseo adds a hook that runs before a tab closes, it can replace that file.

## Contributing

Translations are welcome: edit one file in `client/locales/` and open a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
