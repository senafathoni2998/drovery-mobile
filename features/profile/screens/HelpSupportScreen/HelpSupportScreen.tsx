import { colors, palette, spacing, textStyles } from "@/styles/common";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { Animated, Card, MenuRow, ScreenHeader, ScreenScroll, Text, TextField } from "@/components/ui";
import { FadeInDown } from "react-native-reanimated";
import { ENV } from "@/config/env";
import { useFAQ } from "@/features/profile/hooks/useFAQ";

// ── Fallback FAQ data (used while loading from API) ──────────────────────────

const FALLBACK_FAQS = [
  { question: "How do I track my delivery?", answer: "Go to the Delivery tab and tap on your active order." },
  { question: "How is the delivery price calculated?", answer: "Pricing is based on package size, weight, type, and a base service fee." },
  { question: "Can I cancel an order?", answer: "You can cancel before a drone is assigned." },
  { question: "What package sizes are available?", answer: "Small (0.5 kg), Medium (1.5 kg), Large (3 kg), XL (5 kg)." },
  { question: "How do I change my default address?", answer: "Go to Profile → Edit Profile and update the Default Address field." },
  { question: "Is my payment information secure?", answer: "Yes. All card data is encrypted via Stripe." },
];

// ── Component ─────────────────────────────────────────────────────────────────

export function HelpSupportScreen() {
  const router = useRouter();
  const [expanded, setExpanded] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const { data: apiFaqs } = useFAQ();

  const FAQS = apiFaqs.length > 0 ? apiFaqs : FALLBACK_FAQS;

  const filtered = FAQS.filter(
    (f) =>
      f.question.toLowerCase().includes(search.toLowerCase()) ||
      f.answer.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <View style={s.root}>
      <ScreenHeader title="Help and support" onBack={() => router.back()} />

      <ScreenScroll testID="help-support-scroll" keyboardShouldPersistTaps="handled">
        <Text style={s.greeting}>How can we help you?</Text>

        {/* ── Contact channels ── */}
        <Animated.View entering={FadeInDown.delay(80).duration(400)}>
          <Card style={s.card}>
            <Text accessibilityRole="header" style={s.sectionTitle}>
              Contact us
            </Text>
            <MenuRow
              first
              icon="chatbubble-outline"
              title="Message us"
              subtitle="The answer comes here in the app"
              onPress={() => router.push("/support-ticket")}
            />
            <MenuRow
              icon="mail-outline"
              title="Email us"
              subtitle={ENV.SUPPORT_EMAIL}
              onPress={() => void Linking.openURL(`mailto:${ENV.SUPPORT_EMAIL}`)}
            />
            {ENV.SUPPORT_WHATSAPP ? (
              <MenuRow
                icon="call-outline"
                title="WhatsApp"
                subtitle={ENV.SUPPORT_WHATSAPP}
                onPress={() =>
                  void Linking.openURL(`https://wa.me/${ENV.SUPPORT_WHATSAPP.replace(/\D/g, "")}`)
                }
              />
            ) : null}
          </Card>
        </Animated.View>

        {/* ── FAQ ── */}
        <Animated.View entering={FadeInDown.delay(160).duration(400)}>
          <Card style={s.card}>
            <Text accessibilityRole="header" style={s.sectionTitle}>
              Frequently asked questions
            </Text>

            <TextField
              accessibilityLabel="Search questions"
              placeholder="Search questions..."
              value={search}
              onChangeText={setSearch}
              containerStyle={s.search}
              boxStyle={s.searchBox}
              left={<Ionicons name="search-outline" size={22} color={colors.text.muted} />}
              right={
                search ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Clear search"
                    onPress={() => setSearch("")}
                    style={s.clear}
                  >
                    <Ionicons name="close" size={20} color={colors.text.muted} />
                  </Pressable>
                ) : undefined
              }
            />

            {filtered.length === 0 ? (
              <Text accessibilityRole="alert" style={s.noResults}>
                {`No results found for "${search}"`}
              </Text>
            ) : (
              filtered.map((faq, i) => {
                const open = expanded === i;
                return (
                  <View key={i} style={i > 0 ? s.divider : null}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={faq.question}
                      accessibilityState={{ expanded: open }}
                      style={s.faqRow}
                      onPress={() => setExpanded(open ? null : i)}
                    >
                      <Text style={s.faqQuestion}>{faq.question}</Text>
                      <Ionicons
                        name={open ? "chevron-up" : "chevron-down"}
                        size={20}
                        color={colors.text.muted}
                      />
                    </Pressable>
                    {open && <Text style={s.faqAnswer}>{faq.answer}</Text>}
                  </View>
                );
              })
            )}
          </Card>
        </Animated.View>
      </ScreenScroll>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  greeting: {
    ...textStyles.body,
    color: palette.inkMuted,
    marginTop: 14,
    marginHorizontal: 20,
  },
  card: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
    paddingTop: 16,
    paddingBottom: 6,
  },
  sectionTitle: {
    ...textStyles.h2,
    marginBottom: 4,
  },
  search: {
    marginTop: spacing.md,
    marginBottom: 4,
  },
  searchBox: {
    minHeight: 48,
    borderRadius: 9999,
    paddingHorizontal: 14,
  },
  clear: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  faqRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    minHeight: 56,
    paddingVertical: 10,
  },
  faqQuestion: {
    flex: 1,
    ...textStyles.bodyStrong,
    fontWeight: "700",
  },
  faqAnswer: {
    fontSize: 14,
    lineHeight: 21,
    color: palette.inkMuted,
    paddingBottom: 14,
  },
  noResults: {
    fontSize: 14,
    lineHeight: 20,
    color: palette.inkMuted,
    textAlign: "center",
    paddingTop: 18,
    paddingBottom: 20,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border.DEFAULT,
  },
});
