import type { PluginWorkspacePanelProps } from "@getpaseo/plugin/client";
import {
  useActionHandler,
  useActionScope,
  useTranslation,
  useWorkspaceLayout,
} from "@getpaseo/plugin/client";
import { Loading, TextInput, useToast } from "@getpaseo/plugin/client/ui";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { isBlank, noteTitle } from "../shared/note-name";
import { type CloseGuard, noteKey } from "./close-guard";
import { messages } from "./messages";
import type { Notes } from "./notes";
import { SaveDialog } from "./save-dialog";

export const EDITOR_SCOPE = "editor";
const MONOSPACE = Platform.select({
  ios: "Menlo",
  android: "monospace",
  default: "ui-monospace, Menlo, Consolas, monospace",
});

export function createScratchPanel(notes: Notes, guard: CloseGuard) {
  return function ScratchPanel(props: PluginWorkspacePanelProps<{ id?: string }>) {
    const { theme, layout, workspaceId, params, tab } = props;
    const { colors } = theme;
    const { t } = useTranslation(messages);
    const toast = useToast();
    const workspaceLayout = useWorkspaceLayout(workspaceId);
    const focused = useWorkspaceLayout(workspaceId, (state) => state.focusedTabId === tab.id);
    const [saving, setSaving] = useState(false);

    const key = noteKey(workspaceId, tab.id, params.id);
    const note = useSyncExternalStore(notes.subscribe, () => notes.get(key));
    const title = noteTitle(note.text);
    const { setTitle } = tab;

    useEffect(() => {
      guard.watch(workspaceId);
      void notes.load(key);
    }, [workspaceId, key]);
    useEffect(() => setTitle(title), [setTitle, title]);

    useActionScope(EDITOR_SCOPE);
    useActionHandler("save", () => setSaving(true), {
      enabled: note.status === "ready" && !isBlank(note.text),
    });

    function finish() {
      guard.close(workspaceId, key);
      notes.remove(key).catch((error) => console.warn("[scratchpad] Draft not removed", error));
    }

    function onSaved(path: string) {
      const closing = note.closing;
      finish();
      if (!closing) workspaceLayout.open({ panelId: "paseo/file", params: { path } });
      toast.show(t("saved", { path }), { variant: "success" });
    }

    function onCancel() {
      setSaving(false);
      if (!note.closing) return;
      notes.setClosing(key, false);
      guard.focusNextClosing(workspaceId);
    }

    const root = { flex: 1, backgroundColor: colors.surface0 };
    const fontSize = theme.fontSize?.base ?? 14;
    const codeSize = theme.fontSize?.code ?? 14;

    if (note.status === "loading") {
      return (
        <View style={root}>
          <Loading />
        </View>
      );
    }
    if (note.status === "failed") {
      return (
        <View style={{ ...root, alignItems: "center", justifyContent: "center", gap: 12 }}>
          <Text style={{ fontSize, color: colors.foreground }}>{t("loadFailed")}</Text>
          <Pressable accessibilityRole="button" onPress={() => void notes.load(key)}>
            <Text style={{ fontSize, color: colors.accent }}>{t("retry")}</Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={root}>
        <TextInput
          accessibilityLabel={t("title")}
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus={!note.closing}
          multiline
          onChangeText={(text) => notes.edit(key, text)}
          placeholder={t("placeholder")}
          placeholderTextColor={colors.foregroundMuted}
          spellCheck={false}
          value={note.text}
          style={[
            {
              flex: 1,
              padding: layout.compact ? 16 : 24,
              borderWidth: 0,
              color: colors.foreground,
              fontFamily: MONOSPACE,
              fontSize: codeSize,
              lineHeight: Math.round(codeSize * 1.6),
              textAlignVertical: "top",
            },
            // The editor is the whole tab, so a focus ring would only frame the pane.
            Platform.OS === "web" ? { outlineWidth: 0 } : null,
          ]}
        />
        {note.backupFailed ? (
          <Text style={{ fontSize, padding: 8, color: colors.statusWarning }}>
            {t("draftFailed")}
          </Text>
        ) : null}
        {saving || (note.closing && focused) ? (
          <SaveDialog
            theme={theme}
            workspaceId={workspaceId}
            text={note.text}
            onSaved={onSaved}
            onDiscard={note.closing ? finish : undefined}
            onCancel={onCancel}
          />
        ) : null}
      </View>
    );
  };
}
