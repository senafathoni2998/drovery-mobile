import { t } from "@/i18n";
import { colors, palette, radius, spacing, textStyles } from "@/styles/common";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import {
  BottomBar,
  Button,
  Card,
  KeyboardSpace,
  ScreenHeader,
  Text,
  TextField,
  useFieldInView,
} from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { profileApi } from "@/features/profile/services/profileApi";
import { reasonOf } from "@/hooks/useLoaded";

// ── Types ─────────────────────────────────────────────────────────────────────

interface EditProfileFormData {
  fullName: string;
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
  const scroll = useRef<ScrollView>(null);
  const field = useFieldInView(scroll);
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
        name: data.fullName.trim(),
        phone: data.phone.trim(),
        address: data.address.trim(),
        bio: data.bio.trim(),
      });
      await refreshUser();
      router.back();
    } catch (failure) {
      Alert.alert(t("Couldn't save your profile"), reasonOf(failure));
    } finally {
      setSaving(false);
    }
  };

  const initials = initialsOf(user?.name);

  return (
    <KeyboardSpace style={s.root}>
      <ScreenHeader title={t("Edit profile")} />

      <ScrollView
        ref={scroll}
        {...field}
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
          </View>
        </View>

        <Card style={s.card}>
          <Text accessibilityRole="header" style={s.sectionTitle}>
            {t("Personal information")}
          </Text>
          <View style={s.fields}>
            <Controller
              control={control}
              name="fullName"
              rules={{ validate: (name) => !!name.trim() || t("Full name is required") }}
              render={({ field: { onChange, onBlur, value } }) => (
                <TextField
                  label={t("Full name")}
                  placeholder={t("Enter your full name")}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  autoCapitalize="words"
                  error={errors.fullName?.message}
                />
              )}
            />

            <TextField
              label={t("Email")}
              value={user?.email ?? ""}
              editable={false}
              hint={t("You log in with this, so it can't be changed here.")}
            />

            <Controller
              control={control}
              name="phone"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextField
                  label={t("Phone number (optional)")}
                  placeholder={t("Enter your phone number")}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  keyboardType="phone-pad"
                />
              )}
            />
          </View>
        </Card>

        <Card style={s.card}>
          <Text accessibilityRole="header" style={s.sectionTitle}>
            {t("Default address")}
          </Text>
          <View style={s.fields}>
            <Controller
              control={control}
              name="address"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextField
                  label={t("Address (optional)")}
                  placeholder={t("Enter your default address")}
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

        <Card style={s.card}>
          <Text accessibilityRole="header" style={s.sectionTitle}>
            {t("About")}
          </Text>
          <View style={s.fields}>
            <Controller
              control={control}
              name="bio"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextField
                  label={t("Bio")}
                  placeholder={t("Tell us a little about yourself (optional)")}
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
        <Button label={t("Save changes")} onPress={handleSubmit(onSubmit)} loading={saving} disabled={saving} style={s.save} />
      </BottomBar>
    </KeyboardSpace>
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
