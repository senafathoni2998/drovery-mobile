import { localeTag, t } from "@/i18n";
import { colors, palette, radius, spacing, textStyles } from "@/styles/common";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import {
  Animated,
  BottomBar,
  Button,
  EmptyState,
  InlineError,
  KeyboardSpace,
  LoadProblem,
  ScreenHeader,
  Text,
  TextField,
} from "@/components/ui";
import { FadeInDown } from "react-native-reanimated";
import { useTicketThread } from "@/features/support/hooks/useTicketThread";
import { ticketsApi, type Message } from "@/features/support/services/ticketsApi";

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const time = d.toLocaleTimeString(localeTag(), { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === new Date().toDateString()) return time;
  return `${d.toLocaleDateString(localeTag(), { day: "numeric", month: "short" })}, ${time}`;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function TicketThreadScreen() {
  const router = useRouter();
  // Without a ticket it is a talk that has not started: the first message starts it.
  const { ticketId, about } = useLocalSearchParams<{ ticketId?: string; about?: string }>();
  const { messages, isKnown, hasMore, loading, loadingEarlier, error, refetch, loadEarlier, send } =
    useTicketThread(ticketId ?? "");

  const [draft, setDraft] = useState(ticketId || !about ? "" : `${t("About delivery {id}:", { id: about })} `);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  // The newest message stays in view, when it comes in and when the keyboard takes away room.
  // Except for somebody who scrolled up to read, and did not just send something.
  const newest = messages[messages.length - 1];
  const shown = useRef<string>(undefined);
  const isAtEnd = useRef(true);
  const toEnd = (animated: boolean) => scrollRef.current?.scrollToEnd({ animated });
  const handleSizeChange = () => {
    if (shown.current === newest?.id) return;
    if (isAtEnd.current || newest?.senderRole === "USER") toEnd(shown.current !== undefined);
    shown.current = newest?.id;
  };
  const handleScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
    isAtEnd.current = contentOffset.y + layoutMeasurement.height >= contentSize.height - 40;
  };

  const handleSend = async () => {
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setDraft("");
    setProblem(null);
    try {
      setSending(true);
      if (ticketId) await send(trimmed);
      else router.setParams({ ticketId: (await ticketsApi.create(trimmed)).ticketId, about: "" });
    } catch (reason) {
      // Back in the field, to send it again.
      setDraft((typed) => [trimmed, typed].filter(Boolean).join("\n"));
      setProblem(t("Your message was not sent. {reason}", { reason: reason instanceof Error ? reason.message : "" }).trim());
    } finally {
      setSending(false);
    }
  };

  const canSend = !!draft.trim() && !sending;

  return (
    <KeyboardSpace style={s.flex}>
      <View style={s.root}>
        <ScreenHeader title={t("Conversation")} onBack={() => router.back()} />

        {!ticketId ? (
          <View style={s.flex}>
            <EmptyState
              icon="chatbubble-outline"
              title={t("How can we help?")}
              message={t("Write to us below. The answer comes here, and as a notification.")}
            />
          </View>
        ) : loading ? (
          <View testID="thread-loading" style={s.loadingState}>
            <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
          </View>
        ) : !isKnown ? (
          <LoadProblem
            what={t("your messages")}
            reason={error ?? t("Conversation not found")}
            onRetry={refetch}
            style={s.flex}
          />
        ) : (
          <ScrollView
            ref={scrollRef}
            testID="thread-scroll"
            style={s.flex}
            contentContainerStyle={s.thread}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            maintainVisibleContentPosition={{ minIndexForVisible: 1 }}
            onContentSizeChange={handleSizeChange}
            onLayout={() => isAtEnd.current && toEnd(false)}
            onScroll={handleScroll}
            scrollEventThrottle={100}
          >
            {hasMore ? (
              <Button
                label={t("Load earlier messages")}
                variant="text"
                size="sm"
                loading={loadingEarlier}
                onPress={loadEarlier}
              />
            ) : null}
            {messages.length === 0 ? (
              <Animated.View entering={FadeInDown.duration(400)}>
                <EmptyState
                  icon="chatbubble-outline"
                  title={t("No messages yet")}
                  message={t("Send a message to start the conversation.")}
                />
              </Animated.View>
            ) : (
              messages.map((m) => <MessageBubble key={m.id} message={m} />)
            )}
          </ScrollView>
        )}

        {problem ? <InlineError style={s.notice} message={problem} /> : null}
        {error && isKnown ? (
          <LoadProblem
            what={t("your messages")}
            reason={error}
            isStale
            onRetry={refetch}
            style={s.notice}
          />
        ) : null}

        {/* ── Composer ── */}
        <BottomBar testID="thread-composer" style={s.composer}>
          <TextField
            accessibilityLabel={t("Message")}
            placeholder={t("Type a message...")}
            value={draft}
            onChangeText={setDraft}
            maxLength={2000}
            multiline
            editable={!loading || !ticketId}
            containerStyle={s.composerField}
            boxStyle={s.composerBox}
            style={s.composerInput}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("Send message")}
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
    </KeyboardSpace>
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
  notice: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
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
