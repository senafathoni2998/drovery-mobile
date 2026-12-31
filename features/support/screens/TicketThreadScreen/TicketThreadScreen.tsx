import { colors, palette, radius, spacing, textStyles } from "@/styles/common";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Animated, BottomBar, EmptyState, ScreenHeader, Text, TextField } from "@/components/ui";
import { FadeInDown } from "react-native-reanimated";
import { useTicketThread } from "@/features/support/hooks/useTicketThread";
import type { Message } from "@/features/support/services/ticketsApi";

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// ── Component ─────────────────────────────────────────────────────────────────

export function TicketThreadScreen() {
  const router = useRouter();
  const { ticketId } = useLocalSearchParams<{ ticketId: string }>();
  const { messages, loading, error, send } = useTicketThread(ticketId ?? "");

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const handleSend = async () => {
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setDraft("");
    try {
      setSending(true);
      await send(trimmed);
      requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
    } catch {
      // Restore the draft so the user can retry; nothing was persisted.
      setDraft(trimmed);
    } finally {
      setSending(false);
    }
  };

  const canSend = !!draft.trim() && !sending;

  return (
    <KeyboardAvoidingView
      style={s.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={s.root}>
        <ScreenHeader title="Conversation" onBack={() => router.back()} />

        {loading ? (
          <View testID="thread-loading" style={s.loadingState}>
            <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
          </View>
        ) : error ? (
          <Animated.View entering={FadeInDown.duration(400)}>
            <EmptyState icon="alert-circle-outline" title="Couldn't load messages" message={error} />
          </Animated.View>
        ) : (
          <ScrollView
            ref={scrollRef}
            style={s.flex}
            contentContainerStyle={s.thread}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() =>
              scrollRef.current?.scrollToEnd({ animated: false })
            }
          >
            {messages.length === 0 ? (
              <Animated.View entering={FadeInDown.duration(400)}>
                <EmptyState
                  icon="chatbubble-outline"
                  title="No messages yet"
                  message="Send a message to start the conversation."
                />
              </Animated.View>
            ) : (
              messages.map((m) => <MessageBubble key={m.id} message={m} />)
            )}
          </ScrollView>
        )}

        {/* ── Composer ── */}
        <BottomBar testID="thread-composer" style={s.composer}>
          <TextField
            accessibilityLabel="Message"
            placeholder="Type a message..."
            value={draft}
            onChangeText={setDraft}
            maxLength={2000}
            multiline
            editable={!loading}
            containerStyle={s.composerField}
            boxStyle={s.composerBox}
            style={s.composerInput}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send message"
            accessibilityState={{ disabled: !canSend }}
            style={[s.sendButton, !canSend && s.sendButtonDisabled]}
            onPress={handleSend}
            disabled={!canSend}
          >
            {sending ? (
              <ActivityIndicator size="small" color={colors.text.muted} />
            ) : (
              <Ionicons name="send" size={20} color={canSend ? colors.white : colors.text.muted} />
            )}
          </Pressable>
        </BottomBar>
      </View>
    </KeyboardAvoidingView>
  );
}

// ── MessageBubble ─────────────────────────────────────────────────────────────

function MessageBubble({ message }: { message: Message }) {
  const isOwn = message.senderRole === "USER";
  const isSystem = message.senderRole === "SYSTEM";
  const time = formatTime(message.createdAt);

  if (isSystem) {
    return (
      <View style={s.systemRow}>
        <View style={s.systemBubble}>
          <Text style={s.systemText}>{message.content}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[s.row, isOwn ? s.rowOwn : s.rowAgent]}>
      <View style={[s.bubble, isOwn ? s.bubbleOwn : s.bubbleAgent]}>
        <Text style={[s.bubbleText, isOwn ? s.bubbleTextOwn : s.bubbleTextAgent]}>
          {message.content}
        </Text>
      </View>
      {time ? <Text style={[s.bubbleTime, isOwn && s.bubbleTimeOwn]}>{time}</Text> : null}
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  flex: {
    flex: 1,
  },
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  thread: {
    paddingTop: 14,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  row: {
    gap: 4,
  },
  rowOwn: {
    alignItems: "flex-end",
  },
  rowAgent: {
    alignItems: "flex-start",
  },
  bubble: {
    maxWidth: 280,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  bubbleOwn: {
    backgroundColor: palette.green,
    borderBottomRightRadius: 4,
  },
  bubbleAgent: {
    backgroundColor: palette.white,
    borderBottomLeftRadius: 4,
  },
  bubbleText: textStyles.body,
  bubbleTextOwn: {
    color: palette.white,
  },
  bubbleTextAgent: {
    color: palette.ink,
  },
  bubbleTime: {
    fontSize: 12,
    lineHeight: 16,
    color: palette.inkMuted,
  },
  bubbleTimeOwn: {
    textAlign: "right",
  },
  // System notice
  systemRow: {
    alignItems: "center",
  },
  systemBubble: {
    maxWidth: "90%",
    backgroundColor: palette.neutral,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  systemText: {
    ...textStyles.caption,
    textAlign: "center",
  },
  // Composer
  composer: {
    gap: 10,
    alignItems: "flex-end",
  },
  composerField: {
    flex: 1,
  },
  composerBox: {
    minHeight: 48,
    borderRadius: 24,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  composerInput: {
    minHeight: 0,
    maxHeight: 120,
    paddingVertical: 10,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: palette.green,
    justifyContent: "center",
    alignItems: "center",
  },
  sendButtonDisabled: {
    backgroundColor: palette.neutral,
  },
});
