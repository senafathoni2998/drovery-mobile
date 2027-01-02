import { colors, palette, spacing } from "@/styles/common";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Animated, Card, Notice, PillTabs, ScreenHeader, ScreenScroll, Text } from "@/components/ui";
import { FadeInDown } from "react-native-reanimated";
import { currentLanguage, t } from "@/i18n";
import { formatEffectiveDate, LEGAL_META, PRIVACY_SECTIONS, TERMS_SECTIONS } from "./content";

type Tab = "terms" | "privacy";

const TABS = [
  { key: "terms", get label() { return t("Terms of service"); } },
  { key: "privacy", get label() { return t("Privacy policy"); } },
] as const;

// ── Component ─────────────────────────────────────────────────────────────────

export function TermsPrivacyScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("terms");
  const [expanded, setExpanded] = useState<number | null>(0);

  const sections = activeTab === "terms" ? TERMS_SECTIONS : PRIVACY_SECTIONS;

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    setExpanded(0);
  };

  return (
    <View style={s.root}>
      <ScreenHeader title={t("Terms and privacy")} onBack={() => router.back()} />

      <ScreenScroll testID="terms-privacy-scroll">
        <Text style={s.updated}>
          {t("Last updated {date}", { date: formatEffectiveDate(LEGAL_META.effectiveDate) })}
        </Text>

        {/* What counts is the text that a lawyer wrote, and there is only the one. */}
        {currentLanguage() === "en" ? null : (
          <Notice tone="neutral" icon="language-outline" style={s.notice}>
            {t("This text is only there in English.")}
          </Notice>
        )}

        <PillTabs options={TABS} value={activeTab} onChange={handleTabChange} style={s.tabs} />

        <Animated.View key={activeTab} entering={FadeInDown.duration(300)}>
          <Card style={s.card}>
            {sections.map((section, i) => {
              const open = expanded === i;
              return (
                <View key={i} style={i > 0 ? s.divider : null}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={section.title}
                    accessibilityState={{ expanded: open }}
                    style={s.sectionRow}
                    onPress={() => setExpanded(open ? null : i)}
                  >
                    <Text style={s.sectionTitle}>{section.title}</Text>
                    <Ionicons
                      name={open ? "chevron-up" : "chevron-down"}
                      size={20}
                      color={colors.text.muted}
                    />
                  </Pressable>
                  {open && <Text style={s.sectionBody}>{section.body}</Text>}
                </View>
              );
            })}
          </Card>
        </Animated.View>

        <Text style={s.footer}>
          {t("Questions? Contact us at")}{" "}
          <Text style={s.footerLink}>{LEGAL_META.contactEmail}</Text>
        </Text>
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
  updated: {
    fontSize: 14,
    lineHeight: 20,
    color: palette.inkMuted,
    marginTop: spacing.md,
    marginHorizontal: 20,
  },
  notice: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
  },
  tabs: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
  },
  card: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
    paddingVertical: 6,
  },
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    minHeight: 56,
    paddingVertical: 10,
  },
  sectionTitle: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "700",
    color: palette.ink,
  },
  sectionBody: {
    fontSize: 14,
    lineHeight: 21,
    color: palette.inkMuted,
    paddingBottom: 14,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border.DEFAULT,
  },
  footer: {
    fontSize: 14,
    lineHeight: 20,
    color: palette.inkMuted,
    textAlign: "center",
    marginTop: spacing.lg,
    marginHorizontal: 20,
  },
  footerLink: {
    color: palette.greenDark,
    fontWeight: "700",
  },
});
