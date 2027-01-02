import Constants from "expo-constants";
import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { Animated, Text } from "@/components/ui";
import { FadeIn, FadeInDown } from "react-native-reanimated";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { LanguageSheet } from "@/features/profile/components/LanguageSheet";
import { LANGUAGES, t } from "@/i18n";
import { colors, commonStyles } from "@/styles/common";
import { ProfileHeader } from "./components/ProfileHeader";
import { StatsSection } from "./components/StatsSection";
import { MenuSections, type MenuSection } from "./components/MenuSections";
import { LogoutButton } from "./components/LogoutButton";

// ==================== COMPONENT ====================
export function ProfileScreen() {
  const router = useRouter();
  const { user, logout: authLogout } = useAuth();
  const { language } = useLanguage();
  const [isChoosing, setIsChoosing] = useState(false);
  const userName = user?.name ?? t("User");
  const userEmail = user?.email ?? "";

  const MENU_SECTIONS: MenuSection[] = [
    {
      title: t("Account settings"),
      items: [
        { icon: "person-outline", title: t("Edit profile"), onPress: () => router.push("/edit-profile") },
        { icon: "key-outline", title: t("Change password"), onPress: () => router.push("/change-password") },
        { icon: "card-outline", title: t("Payment methods"), onPress: () => router.push("/payment-methods") },
        { icon: "location-outline", title: t("Saved addresses"), onPress: () => router.push("/addresses") },
        { icon: "notifications-outline", title: t("Notification settings"), onPress: () => router.push("/notification-settings") },
        { icon: "language-outline", title: t("Language"), subtitle: LANGUAGES[language], onPress: () => setIsChoosing(true) },
        { icon: "trash-outline", title: t("Delete account"), onPress: () => router.push("/delete-account") },
      ],
    },
    {
      title: t("Wallet and rewards"),
      items: [
        { icon: "wallet-outline", title: t("Wallet and credits"), onPress: () => router.push("/wallet") },
        { icon: "gift-outline", title: t("Refer and earn"), onPress: () => router.push("/referrals") },
      ],
    },
    {
      title: t("Deliveries"),
      items: [
        { icon: "heart-outline", title: t("Favorites"), onPress: () => router.push("/favorites") },
        { icon: "repeat-outline", title: t("Recurring deliveries"), onPress: () => router.push("/recurring-deliveries") },
      ],
    },
    {
      title: t("Support"),
      items: [
        { icon: "chatbubble-outline", title: t("My tickets"), onPress: () => router.push("/support-tickets") },
        { icon: "help-circle-outline", title: t("Help and support"), onPress: () => router.push("/help-support") },
        { icon: "document-text-outline", title: t("Terms and privacy"), onPress: () => router.push("/terms-privacy") },
      ],
    },
  ];

  // No hardware-back handler here on purpose. Back from the Profile tab should go
  // back, not quit the app — and because tab screens never unmount, the old
  // mount-scoped exitApp() handler stayed live across every other screen too.

  const handleLogout = () => {
    Alert.alert(t("Log out?"), t("You need your password to log in again."), [
      { text: t("Cancel"), style: "cancel" },
      // No manual navigation: clearing auth state makes AuthGate (app/_layout.tsx)
      // redirect. Doing both dispatched two REPLACEs for the same transition.
      { text: t("Log out"), style: "destructive", onPress: () => void authLogout() },
    ]);
  };

  const handleEditProfile = () => {
    router.push("/edit-profile");
  };

  return (
    // The header panel adds the top inset; the tab bar owns the bottom one.
    <View style={commonStyles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Animated.View entering={FadeIn.duration(500).springify()}>
          <ProfileHeader
            userName={userName}
            userEmail={userEmail}
            onEdit={handleEditProfile}
          />
        </Animated.View>

        {/* Stats */}
        <Animated.View entering={FadeInDown.delay(100).duration(500).springify()}>
          <StatsSection />
        </Animated.View>

        {/* Menu Sections */}
        <Animated.View entering={FadeInDown.delay(100).duration(500).springify()}>
          <MenuSections sections={MENU_SECTIONS} />
        </Animated.View>

        {/* Logout Button */}
        <Animated.View entering={FadeInDown.delay(100).duration(500).springify()}>
          <LogoutButton onPress={handleLogout} />
        </Animated.View>

        {/* App Version */}
        <Text style={styles.versionText}>{`Drovery v${Constants.expoConfig?.version ?? ""}`}</Text>
      </ScrollView>
      {isChoosing ? <LanguageSheet onClose={() => setIsChoosing(false)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 20,
  },
  versionText: {
    marginTop: 14,
    fontSize: 13,
    lineHeight: 18,
    color: colors.text.muted,
    textAlign: "center",
  },
});
