import React, { useEffect, useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Avatar } from "@/components/Avatar";
import { EmptyState } from "@/components/ui";
import { useChat } from "@/hooks/useChat";
import { useMembers } from "@/hooks/useMembers";
import { colors, font, radius, spacing } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import type { Message } from "@/types/database";

function timeLabel(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
}

export default function ChatScreen() {
  const { profile, household } = useAuth();
  const { members } = useMembers(household?.id);
  const { messages, send } = useChat(household?.id, profile?.id);
  const [text, setText] = useState("");
  const listRef = useRef<FlatList<Message>>(null);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages.length]);

  const onSend = () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    send(t);
  };

  const renderItem = ({ item }: { item: Message }) => {
    const mine = item.sender_id === profile?.id;
    const sender = members.find((m) => m.id === item.sender_id);
    return (
      <View style={[styles.msgRow, mine ? styles.msgRowMine : styles.msgRowOther]}>
        {!mine ? (
          <Avatar
            emoji={sender?.avatar_emoji ?? "🙂"}
            color={sender?.color ?? colors.primary}
            size={30}
          />
        ) : null}
        <View
          style={[
            styles.bubble,
            mine
              ? { backgroundColor: colors.primary, borderTopRightRadius: 4 }
              : { backgroundColor: colors.card, borderTopLeftRadius: 4 },
          ]}
        >
          {!mine ? (
            <Text style={[styles.sender, { color: sender?.color ?? colors.primary }]}>
              {sender?.display_name ?? "Onbekend"}
            </Text>
          ) : null}
          <Text style={[styles.body, mine && { color: "#fff" }]}>{item.body}</Text>
          <Text style={[styles.time, mine && { color: "#E0F2F1" }]}>
            {timeLabel(item.created_at)}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>💬 Gezinschat</Text>
        <Text style={styles.headerSub}>{household?.name}</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        {messages.length === 0 ? (
          <EmptyState
            emoji="👋"
            title="Nog geen berichten"
            subtitle="Stuur het eerste bericht naar je gezin."
          />
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(m) => m.id}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          />
        )}

        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder="Typ een bericht..."
            placeholderTextColor={colors.textFaint}
            value={text}
            onChangeText={setText}
            multiline
            onSubmitEditing={onSend}
          />
          <Pressable
            style={[styles.sendBtn, { opacity: text.trim() ? 1 : 0.4 }]}
            onPress={onSend}
            disabled={!text.trim()}
          >
            <Text style={styles.sendIcon}>➤</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { fontSize: font.h2, fontWeight: "900", color: colors.text },
  headerSub: { fontSize: font.small, color: colors.textMuted },
  list: { padding: spacing.lg, gap: spacing.sm },
  msgRow: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm, maxWidth: "85%" },
  msgRowMine: { alignSelf: "flex-end" },
  msgRowOther: { alignSelf: "flex-start" },
  bubble: {
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    flexShrink: 1,
  },
  sender: { fontSize: font.tiny, fontWeight: "800", marginBottom: 2 },
  body: { fontSize: font.body, color: colors.text },
  time: { fontSize: 10, color: colors.textFaint, alignSelf: "flex-end", marginTop: 2 },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
  },
  input: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: font.body,
    color: colors.text,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  sendIcon: { color: "#fff", fontSize: 18, marginLeft: 2 },
});
