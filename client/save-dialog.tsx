import type { PluginSurfaceProps } from "@getpaseo/plugin/client";
import { useRpc, useTranslation } from "@getpaseo/plugin/client";
import { Modal, TextInput } from "@getpaseo/plugin/client/ui";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { saveNote } from "../shared/contracts";
import { suggestPath } from "../shared/note-name";
import { messages } from "./messages";

interface SaveDialogProps {
  theme: PluginSurfaceProps["theme"];
  workspaceId: string;
  text: string;
  onSaved(path: string): void;
  /** Present when the tab is closing, where the note can also be thrown away. */
  onDiscard?: () => void;
  onCancel(): void;
}

export function SaveDialog(props: SaveDialogProps) {
  const { theme, workspaceId, text, onSaved, onDiscard, onCancel } = props;
  const { t } = useTranslation(messages);
  const save = useRpc(saveNote);
  const [path, setPath] = useState(() => suggestPath(text, new Date()));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { colors } = theme;
  const fontSize = theme.fontSize?.base ?? 14;

  async function submit() {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const result = await save({ workspaceId, path, text });
      if (result.status === "saved") return onSaved(result.path);
      setError(t(result.reason));
    } catch (cause) {
      setError(t("failed", { message: cause instanceof Error ? cause.message : String(cause) }));
    }
    setSaving(false);
  }

  function button(label: string, onPress: () => void, primary = false) {
    return (
      <Pressable
        accessibilityRole="button"
        disabled={saving}
        onPress={onPress}
        style={{
          paddingVertical: 8,
          paddingHorizontal: 14,
          borderRadius: 6,
          borderWidth: 1,
          borderColor: primary ? colors.accent : colors.border,
          backgroundColor: primary ? colors.accent : colors.surface2,
          opacity: saving ? 0.6 : 1,
        }}
      >
        <Text style={{ fontSize, color: primary ? colors.accentForeground : colors.foreground }}>
          {label}
        </Text>
      </Pressable>
    );
  }

  return (
    <Modal
      title={t(onDiscard ? "closeTitle" : "saveToProject")}
      open
      onOpenChange={(open) => {
        if (!open && !saving) onCancel();
      }}
    >
      <Modal.Content>
        <Text style={{ fontSize, color: colors.foregroundMuted }}>
          {t(onDiscard ? "closeMessage" : "saveMessage")}
        </Text>
        <View style={{ gap: 6 }}>
          <Text style={{ fontSize, color: colors.foreground }}>{t("path")}</Text>
          <TextInput
            accessibilityLabel={t("path")}
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
            editable={!saving}
            onChangeText={setPath}
            spellCheck={false}
            onSubmitEditing={() => void submit()}
            value={path}
            style={{
              fontSize,
              padding: 10,
              borderRadius: 6,
              borderWidth: 1,
              borderColor: error ? colors.statusDanger : colors.border,
              backgroundColor: colors.surface2,
              color: colors.foreground,
            }}
          />
          {error ? (
            <Text accessibilityRole="alert" style={{ fontSize, color: colors.statusDanger }}>
              {error}
            </Text>
          ) : null}
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 8 }}>
          {button(t("cancel"), onCancel)}
          {onDiscard ? button(t("discard"), onDiscard) : null}
          {button(t("save"), () => void submit(), true)}
        </View>
      </Modal.Content>
    </Modal>
  );
}
