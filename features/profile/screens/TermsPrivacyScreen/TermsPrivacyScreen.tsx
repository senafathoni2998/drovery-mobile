import { borderRadius, colors, fontSize, spacing } from "@/styles/common";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatEffectiveDate, LEGAL_META, PRIVACY_SECTIONS, TERMS_SECTIONS } from "./content";

type Tab = "terms" | "privacy";

// ── Component ─────────────────────────────────────────────────────────────────

export function TermsPrivacyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<Tab>("terms");
  const [expanded, setExpanded] = useState<number | null>(0);

  const sections = activeTab === "terms" ? TERMS_SECTIONS : PRIVACY_SECTIONS;

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    setExpanded(0);
  };

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      {/* ── Header ── */}
      <LinearGradient
        colors={["#475569", "#334155"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.header}
      >
        <TouchableOpacity style={s.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={colors.white} />
        </TouchableOpacity>
        <View style={s.headerText}>
          <Text style={s.headerTitle}>Terms & Privacy</Text>
          <Text style={s.headerSubtitle}>
            Last updated {formatEffectiveDate(LEGAL_META.effectiveDate)}
          </Text>
        </View>
        <View style={s.headerDecor} />
      </LinearGradient>

      {/* ── Tab switcher ── */}
      <View style={s.tabs}>
        <TouchableOpacity
          style={[s.tab, activeTab === "terms" && s.tabActive]}
          onPress={() => handleTabChange("terms")}
        >
          <MaterialIcons
            name="gavel"
            size={16}
            color={activeTab === "terms" ? colors.primary.DEFAULT : colors.text.light}
          />
          <Text style={[s.tabText, activeTab === "terms" && s.tabTextActive]}>
            Terms of Service
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.tab, activeTab === "privacy" && s.tabActive]}
          onPress={() => handleTabChange("privacy")}
        >
          <MaterialIcons
            name="shield"
            size={16}
            color={activeTab === "privacy" ? colors.primary.DEFAULT : colors.text.light}
          />
          <Text style={[s.tabText, activeTab === "privacy" && s.tabTextActive]}>
            Privacy Policy
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + spacing.xxxl }]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View key={activeTab} entering={FadeInDown.duration(300)} style={s.sectionsCard}>
          {sections.map((section, i) => (
            <View key={i}>
              <TouchableOpacity
                style={s.sectionRow}
                onPress={() => setExpanded(expanded === i ? null : i)}
                activeOpacity={0.7}
              >
                <Text style={s.sectionTitle}>{section.title}</Text>
                <MaterialIcons
                  name={expanded === i ? "expand-less" : "expand-more"}
                  size={22}
                  color={colors.text.light}
                />
              </TouchableOpacity>
              {expanded === i && (
                <Text style={s.sectionBody}>{section.body}</Text>
              )}
              {i < sections.length - 1 && <View style={s.divider} />}
            </View>
          ))}
        </Animated.View>

        <Text style={s.footer}>
          Questions? Contact us at{" "}
          <Text style={s.footerLink}>{LEGAL_META.contactEmail}</Text>
        </Text>
      </ScrollView>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    overflow: "hidden",
    gap: spacing.md,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.xxl,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: fontSize.xl,
    fontWeight: "700",
    color: colors.white,
  },
  headerSubtitle: {
    fontSize: fontSize.sm,
    color: "rgba(255,255,255,0.7)",
    marginTop: 2,
  },
  headerDecor: {
    position: "absolute",
    right: -40,
    top: -40,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  // Tabs
  tabs: {
    flexDirection: "row",
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.DEFAULT,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabActive: {
    borderBottomColor: colors.primary.DEFAULT,
  },
  tabText: {
    fontSize: fontSize.sm,
    fontWeight: "500",
    color: colors.text.light,
  },
  tabTextActive: {
    color: colors.primary.DEFAULT,
    fontWeight: "600",
  },
  // Content
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionsCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border.DEFAULT,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    gap: spacing.sm,
  },
  sectionTitle: {
    flex: 1,
    fontSize: fontSize.base,
    fontWeight: "600",
    color: colors.text.primary,
  },
  sectionBody: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
    lineHeight: 22,
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border.light,
    marginHorizontal: 14,
  },
  footer: {
    fontSize: fontSize.sm,
    color: colors.text.placeholder,
    textAlign: "center",
  },
  footerLink: {
    color: colors.primary.DEFAULT,
    fontWeight: "500",
  },
});
