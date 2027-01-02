import Constants from "expo-constants";
import React from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { Animated, Text } from "@/components/ui";
import { FadeIn, FadeInDown } from "react-native-reanimated";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { colors, commonStyles } from "@/styles/common";
import { ProfileHeader } from "./components/ProfileHeader";
import { StatsSection } from "./components/StatsSection";
import { MenuSections, type MenuSection } from "./components/MenuSections";
import { LogoutButton } from "./components/LogoutButton";

// ==================== COMPONENT ====================
export function ProfileScreen() {
  const router = useRouter();
  const { user, logout: authLogout } = useAuth();
  const userName = user?.name ?? "User";
  const userEmail = user?.email ?? "";

  const MENU_SECTIONS: MenuSection[] = [
    {
      title: "Account settings",
      items: [
        { icon: "person-outline", title: "Edit profile", onPress: () => router.push("/edit-profile") },
        { icon: "key-outline", title: "Change password", onPress: () => router.push("/change-password") },
        { icon: "card-outline", title: "Payment methods", onPress: () => router.push("/payment-methods") },
        { icon: "location-outline", title: "Saved addresses", onPress: () => router.push("/addresses") },
        { icon: "notifications-outline", title: "Notification settings", onPress: () => router.push("/notification-settings") },
        { icon: "trash-outline", title: "Delete account", onPress: () => router.push("/delete-account") },
      ],
    },
    {
      title: "Wallet and rewards",
      items: [
        { icon: "wallet-outline", title: "Wallet and credits", onPress: () => router.push("/wallet") },
        { icon: "gift-outline", title: "Refer and earn", onPress: () => router.push("/referrals") },
      ],
    },
    {
      title: "Deliveries",
      items: [
        { icon: "heart-outline", title: "Favorites", onPress: () => router.push("/favorites") },
        { icon: "repeat-outline", title: "Recurring deliveries", onPress: () => router.push("/recurring-deliveries") },
      ],
    },
    {
      title: "Support",
      items: [
        { icon: "chatbubble-outline", title: "My tickets", onPress: () => router.push("/support-tickets") },
        { icon: "help-circle-outline", title: "Help and support", onPress: () => router.push("/help-support") },
        { icon: "document-text-outline", title: "Terms and privacy", onPress: () => router.push("/terms-privacy") },
      ],
    },
  ];

  // No hardware-back handler here on purpose. Back from the Profile tab should go
  // back, not quit the app — and because tab screens never unmount, the old
  // mount-scoped exitApp() handler stayed live across every other screen too.

  const handleLogout = () => {
    Alert.alert("Log out?", "You need your password to log in again.", [
      { text: "Cancel", style: "cancel" },
      // No manual navigation: clearing auth state makes AuthGate (app/_layout.tsx)
      // redirect. Doing both dispatched two REPLACEs for the same transition.
      { text: "Log out", style: "destructive", onPress: () => void authLogout() },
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
