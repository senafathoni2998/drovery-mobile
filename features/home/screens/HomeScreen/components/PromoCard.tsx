import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, textStyles } from "@/styles/common";

interface PromoCardProps {
  code: string;
  description: string;
}

export function PromoCard({ code, description }: PromoCardProps) {
  const handleClaim = () => {
    // TODO: Implement promo claim logic
  };

  return (
    <Animated.View entering={FadeInDown.delay(200).duration(500).springify()} style={styles.promoSection}>
      <View style={styles.promoCard}>
        <View style={styles.promoContent}>
          <View style={styles.promoIconContainer}>
            <Ionicons name="gift" size={24} color={colors.warning} />
          </View>
          <View style={styles.promoTextContainer}>
            <Text style={styles.promoTitle}>{description}</Text>
            <Text style={styles.promoSubtitle}>
              Use code <Text style={styles.promoCode}>{code}</Text> • valid today only
            </Text>
          </View>
          <Pressable accessibilityRole="button" style={styles.claimButton} onPress={handleClaim}>
            <Text style={styles.claimText}>Claim</Text>
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  promoSection: {
    marginTop: 12,
    marginHorizontal: 16,
  },
  promoCard: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    paddingVertical: 18,
    paddingHorizontal: 16,
  },
  promoContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  promoIconContainer: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.warningSoft,
    justifyContent: "center",
    alignItems: "center",
  },
  promoTextContainer: {
    flex: 1,
  },
  promoTitle: {
    ...textStyles.label,
    marginBottom: 4,
  },
  promoSubtitle: {
    ...textStyles.small,
  },
  promoCode: {
    fontWeight: "700",
    color: colors.text.primary,
  },
  claimButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.primary.DEFAULT,
  },
  claimText: {
    ...textStyles.label,
    fontWeight: "700",
    color: colors.white,
  },
});
