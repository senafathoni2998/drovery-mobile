import { colors, palette, radius, spacing, textStyles } from "@/styles/common";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { BottomBar, Button, Card, ScreenHeader, Text, TextField } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { profileApi } from "@/features/profile/services/profileApi";

// ── Types ─────────────────────────────────────────────────────────────────────

interface EditProfileFormData {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  bio: string;
}

function initialsOf(name: string | undefined | null): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

// ── Component ─────────────────────────────────────────────────────────────────

export function EditProfileScreen() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const [saving, setSaving] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<EditProfileFormData>({
    defaultValues: {
      fullName: user?.name ?? "",
      email: user?.email ?? "",
      phone: user?.phone ?? "",
      address: user?.address ?? "",
      bio: user?.bio ?? "",
    },
    mode: "onTouched",
  });

  const onSubmit = async (data: EditProfileFormData) => {
    setSaving(true);
    try {
      await profileApi.updateMe({
        name: data.fullName,
        phone: data.phone,
        address: data.address,
        bio: data.bio,
      });
      await refreshUser();
      router.back();
    } catch (err) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const initials = initialsOf(user?.name);

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScreenHeader title="Edit profile" />

      <ScrollView
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Avatar ── */}
        <View style={s.avatarRow}>
          <View style={s.avatarWrapper}>
            <View style={s.avatar}>
              {initials ? (
                <Text style={s.avatarText}>{initials}</Text>
              ) : (
                <Ionicons name="person" size={36} color={palette.greenDark} />
              )}
            </View>
            {/* Decoration only: nothing changes the photo yet. */}
            <View
              testID="avatar-edit-badge"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={s.avatarEditBadge}
            >
              <MaterialIcons name="camera-alt" size={20} color={colors.white} />
            </View>
          </View>
        </View>

        <Card style={s.card}>
          <Text accessibilityRole="header" style={s.sectionTitle}>
            Personal information
          </Text>
          <View style={s.fields}>
            <Controller
              control={control}
              name="fullName"
              rules={{ required: "Full name is required" }}
              render={({ field: { onChange, onBlur, value } }) => (
                <TextField
                  label="Full name"
                  placeholder="Enter your full name"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  autoCapitalize="words"
                  error={errors.fullName?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="email"
              rules={{
                required: "Email is required",
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email" },
              }}
              render={({ field: { onChange, onBlur, value } }) => (
                <TextField
                  label="Email"
                  placeholder="Enter your email"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  error={errors.email?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="phone"
              rules={{ required: "Phone number is required" }}
              render={({ field: { onChange, onBlur, value } }) => (
                <TextField
                  label="Phone number"
                  placeholder="Enter your phone number"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  keyboardType="phone-pad"
                  autoCapitalize="words"
                  error={errors.phone?.message}
                />
              )}
            />
          </View>
        </Card>

        <Card style={s.card}>
          <Text accessibilityRole="header" style={s.sectionTitle}>
            Default address
          </Text>
          <View style={s.fields}>
            <Controller
              control={control}
              name="address"
              rules={{ required: "Address is required" }}
              render={({ field: { onChange, onBlur, value } }) => (
                <TextField
                  label="Address"
                  placeholder="Enter your default address"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  autoCapitalize="words"
                  multiline
                  numberOfLines={3}
                  error={errors.address?.message}
                />
              )}
            />
          </View>
        </Card>

        <Card style={s.card}>
          <Text accessibilityRole="header" style={s.sectionTitle}>
            About
          </Text>
          <View style={s.fields}>
            <Controller
              control={control}
              name="bio"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextField
                  label="Bio"
                  placeholder="Tell us a little about yourself (optional)"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  autoCapitalize="words"
                  multiline
                  numberOfLines={3}
                />
              )}
            />
          </View>
        </Card>
      </ScrollView>

      {/* ── Save button ── */}
      <BottomBar>
        <Button label="Save changes" onPress={handleSubmit(onSubmit)} loading={saving} disabled={saving} style={s.save} />
      </BottomBar>
    </KeyboardAvoidingView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: spacing.lg,
  },
  avatarRow: {
    alignItems: "center",
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  avatarWrapper: {
    position: "relative",
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: radius.pill,
    backgroundColor: palette.mint,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 30,
    fontWeight: "800",
    color: palette.greenDark,
  },
  avatarEditBadge: {
    position: "absolute",
    right: -10,
    bottom: -10,
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: palette.green,
    borderWidth: 3,
    borderColor: palette.ground,
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  sectionTitle: {
    ...textStyles.h2,
    marginBottom: 14,
  },
  fields: {
    gap: 14,
  },
  save: {
    flex: 1,
  },
});
