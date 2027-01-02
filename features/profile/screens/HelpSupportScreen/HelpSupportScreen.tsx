import { t } from "@/i18n";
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
  { get question() { return t("How do I track my delivery?"); }, get answer() { return t("Go to the Delivery tab and tap on your active order."); } },
  { get question() { return t("How is the delivery price calculated?"); }, get answer() { return t("Pricing is based on package size, weight, type, and a base service fee."); } },
  { get question() { return t("Can I cancel an order?"); }, get answer() { return t("You can cancel before a drone is assigned."); } },
  { get question() { return t("What package sizes are available?"); }, get answer() { return t("Small (0.5 kg), Medium (1.5 kg), Large (3 kg), XL (5 kg)."); } },
  { get question() { return t("How do I change my default address?"); }, get answer() { return t("Go to Profile → Edit Profile and update the Default Address field."); } },
  { get question() { return t("Is my payment information secure?"); }, get answer() { return t("Yes. All card data is encrypted via Stripe."); } },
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
      <ScreenHeader title={t("Help and support")} onBack={() => router.back()} />

      <ScreenScroll testID="help-support-scroll" keyboardShouldPersistTaps="handled">
        <Text style={s.greeting}>{t("How can we help you?")}</Text>

        {/* ── Contact channels ── */}
        <Animated.View entering={FadeInDown.delay(80).duration(400)}>
          <Card style={s.card}>
            <Text accessibilityRole="header" style={s.sectionTitle}>
              {t("Contact us")}
            </Text>
            <MenuRow
              first
              icon="chatbubble-outline"
              title={t("Message us")}
              subtitle={t("The answer comes here in the app")}
              onPress={() => router.push("/support-ticket")}
            />
            <MenuRow
              icon="mail-outline"
              title={t("Email us")}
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
              {t("Frequently asked questions")}
            </Text>

            <TextField
              accessibilityLabel={t("Search questions")}
              placeholder={t("Search questions...")}
              value={search}
              onChangeText={setSearch}
              containerStyle={s.search}
              boxStyle={s.searchBox}
              left={<Ionicons name="search-outline" size={22} color={colors.text.muted} />}
              right={
                search ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t("Clear search")}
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
                {t("No results found for \"{search}\"", { search })}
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
