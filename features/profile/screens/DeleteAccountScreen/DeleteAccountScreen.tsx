import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, StyleSheet } from "react-native";
import {
  BottomBar,
  Button,
  Card,
  KeyboardSpace,
  Notice,
  PasswordField,
  ScreenHeader,
  ScreenScroll,
  Text,
} from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { profileApi } from "@/features/profile/services/profileApi";
import { useCreditBalance } from "@/features/wallet/hooks/useCreditBalance";
import { reasonOf } from "@/hooks/useLoaded";
import { ApiError } from "@/services/api/apiClient";
import { colors, spacing, textStyles } from "@/styles/common";
import { formatCurrency } from "@/utils/currency";

/** Google Play asks for a way to do this inside the app. */
export function DeleteAccountScreen() {
  const router = useRouter();
  const { logout } = useAuth();
  const credits = useCreditBalance();
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<{ says: string; code?: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await profileApi.deleteAccount(password);
      await logout();
      Alert.alert("Your account is deleted");
    } catch (failure) {
      const code = failure instanceof ApiError ? failure.code : undefined;
      setProblem({ says: reasonOf(failure), code });
    } finally {
      setDeleting(false);
    }
  };

  const handlePress = () => {
    if (!password) return setProblem({ says: "Enter your password", code: "WRONG_PASSWORD" });
    Alert.alert("Delete your account?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => void handleDelete() },
    ]);
  };

  const isAboutPassword = problem?.code === "WRONG_PASSWORD";

  return (
    <KeyboardSpace style={styles.root}>
      <ScreenHeader title="Delete account" />
      <ScreenScroll>
        <Card style={styles.card}>
          <Text accessibilityRole="header" style={styles.title}>
            What is deleted
          </Text>
          <Text style={styles.body}>
            Your name, email and phone number, your addresses, favorites and recurring deliveries, your
            conversations with support, and the photos that you added.
          </Text>
          <Text accessibilityRole="header" style={styles.title}>
            What stays
          </Text>
          <Text style={styles.body}>
            Your orders stay for 3 years, without your name, in case there is a question about one.
          </Text>
          {credits > 0 ? (
            <Notice tone="warning" icon="wallet-outline">
              {`You still have ${formatCurrency(credits)} of credits. They are lost, and cannot be paid out.`}
            </Notice>
          ) : null}
        </Card>

        <Card style={styles.card}>
          <PasswordField
            label="Your password"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setProblem(null);
            }}
            error={isAboutPassword ? problem?.says : null}
            editable={!deleting}
          />
          {problem && !isAboutPassword ? <Notice tone="error">{problem.says}</Notice> : null}
          {problem?.code === "ACCOUNT_BUSY" ? (
            <Button
              label="Show my orders"
              variant="secondary"
              size="sm"
              onPress={() => router.push("/orders")}
            />
          ) : null}
        </Card>
      </ScreenScroll>
      <BottomBar>
        <Button
          label="Delete my account"
          danger
          onPress={handlePress}
          loading={deleting}
          style={styles.action}
        />
      </BottomBar>
    </KeyboardSpace>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  card: {
    gap: spacing.sm,
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
  },
  title: textStyles.h2,
  body: {
    ...textStyles.body,
    color: colors.text.muted,
  },
  action: {
    flex: 1,
  },
});
