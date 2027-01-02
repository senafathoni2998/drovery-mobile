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
} from "@/components/ui";
import { passwordApi } from "@/features/auth/services/passwordApi";
import { reasonOf } from "@/hooks/useLoaded";
import { t } from "@/i18n";
import { ApiError } from "@/services/api/apiClient";
import { saveTokens } from "@/services/api/tokenStorage";
import { registerForPushNotifications } from "@/services/notifications/push";
import { colors, spacing } from "@/styles/common";

type Problem = { at: "current" | "next" | "form"; says: string };

export function ChangePasswordScreen() {
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [saving, setSaving] = useState(false);

  const type = (set: (text: string) => void) => (text: string) => {
    set(text);
    setProblem(null);
  };
  const problemAt = (at: Problem["at"]) => (problem?.at === at ? problem.says : null);

  const handleSubmit = async () => {
    if (!current) return setProblem({ at: "current", says: t("Enter the password that you log in with now") });
    if (next.length < 6) return setProblem({ at: "next", says: t("At least 6 characters") });
    if (next === current) {
      return setProblem({ at: "next", says: t("This is the password that you have already") });
    }

    setSaving(true);
    try {
      const tokens = await passwordApi.changePassword(current, next);
      await saveTokens(tokens.accessToken, tokens.refreshToken);
      // The server forgot every phone of this account, this one too.
      void registerForPushNotifications();
      Alert.alert(t("Your password is changed"), t("Other phones with this account have to log in again."));
      router.back();
    } catch (failure) {
      const isWrong = failure instanceof ApiError && failure.code === "WRONG_PASSWORD";
      setProblem({ at: isWrong ? "current" : "form", says: reasonOf(failure) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardSpace style={styles.root}>
      <ScreenHeader title={t("Change password")} />
      <ScreenScroll>
        <Card style={styles.card}>
          <PasswordField
            label={t("Current password")}
            value={current}
            onChangeText={type(setCurrent)}
            error={problemAt("current")}
            editable={!saving}
          />
          <PasswordField
            label={t("New password")}
            hint={t("At least 6 characters")}
            value={next}
            onChangeText={type(setNext)}
            error={problemAt("next")}
            editable={!saving}
          />
          {problem?.at === "form" ? <Notice tone="error">{problem.says}</Notice> : null}
        </Card>
      </ScreenScroll>
      <BottomBar>
        <Button label={t("Change password")} onPress={handleSubmit} loading={saving} style={styles.action} />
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
    gap: 14,
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
  },
  action: {
    flex: 1,
  },
});
