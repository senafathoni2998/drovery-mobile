import React, { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Notice, Text, TextField } from "@/components/ui";
import { t } from "@/i18n";
import { palette, textStyles } from "@/styles/common";
import { ApiError } from "@/services/api/apiClient";
import { deliveryApi } from "../../../services/deliveryApi";
import {
  clearHandoffCode,
  getHandoffCode,
} from "../../../services/handoffCodeStore";

interface HandoffConfirmCardProps {
  deliveryId: string;
  toAddress: string;
  receiver: string;
  /** The receiver has a page where they can type the code too. */
  hasReceiverPage: boolean;
  /** Re-fetch the delivery (the server is the source of truth for the new state). */
  onConfirmed: () => Promise<void>;
}

/**
 * Inline card shown ONLY while a delivery is AWAITING_HANDOFF. The recipient's
 * 6-digit code finalizes the delivery (→ DELIVERED). Errors are discriminated by
 * HTTP status (never message text).
 */
export function HandoffConfirmCard({
  deliveryId,
  toAddress,
  receiver,
  hasReceiverPage,
  onConfirmed,
}: HandoffConfirmCardProps) {
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The code the customer asked for. Null when this phone does not have it.
  const [mine, setMine] = useState<string | null>();
  const [renewing, setRenewing] = useState(false);
  const [renewError, setRenewError] = useState<string | null>(null);

  const readMine = () => getHandoffCode(deliveryId).catch(() => null);

  const handleChange = (v: string) => {
    setCode(v.replace(/\D/g, "").slice(0, 6));
    setError(null);
  };

  const handleConfirm = async () => {
    if (submitting || code.length !== 6) return;
    setSubmitting(true);
    setError(null);
    try {
      await deliveryApi.confirmHandoff(deliveryId, code);
      void clearHandoffCode(deliveryId); // code is spent
      Alert.alert(t("Delivery confirmed"), t("Your package has been handed off."));
      await onConfirmed(); // busy until then, so that it is not confirmed twice
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      if (status === 401) {
        // Wrong code, still under the attempt cap.
        setCode("");
        setError(t("That code isn't right. Check it with your recipient and try again."));
        // Refused although it is the one on this phone: it was replaced on another one.
        if (err instanceof ApiError && err.code === "HANDOFF_INVALID_CODE" && code === (await readMine())) {
          void clearHandoffCode(deliveryId);
          setMine(null);
        }
      } else if (status === 423) {
        // Locked: the package goes home. Resync the UI.
        void clearHandoffCode(deliveryId);
        Alert.alert(
          t("Too many wrong codes"),
          t("The drone takes the package back to its base. Write to support about what happens next."),
        );
        await onConfirmed();
      } else if (status === 409 || status === 404) {
        // Raced (already completed / no longer awaiting / gone) — resync.
        Alert.alert(
          t("Couldn't confirm"),
          err instanceof ApiError
            ? err.message
            : t("This delivery is no longer awaiting handoff."),
        );
        await onConfirmed();
      } else {
        // Network / 5xx — keep the entered code so the user can retry.
        setError(
          status === 0
            ? t("Network problem — check your connection and try again.")
            : t("Something went wrong. Please try again."),
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReveal = async () => setMine(await readMine());

  const handleNewCode = async () => {
    setRenewing(true);
    setRenewError(null);
    try {
      setMine(await deliveryApi.newHandoffCode(deliveryId));
    } catch (err) {
      setRenewError(err instanceof Error ? err.message : t("Please try again."));
      // Settled in the meantime: show how.
      if (err instanceof ApiError && err.status === 409) await onConfirmed();
    } finally {
      setRenewing(false);
    }
  };

  return (
    <Card>
      <Text accessibilityRole="header" style={styles.title}>
        {t("Confirm handoff")}
      </Text>
      <Text style={styles.helper}>
        {t("Enter the 6-digit code to release your package. The drone is waiting at {address}.", {
          address: toAddress,
        })}
      </Text>
      {hasReceiverPage ? (
        <Text style={styles.helper}>
          {t("{receiver} can also type it on the page of the link that you sent.", { receiver })}
        </Text>
      ) : null}

      <TextField
        containerStyle={styles.field}
        style={styles.codeInput}
        value={code}
        onChangeText={handleChange}
        keyboardType="number-pad"
        maxLength={6}
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        placeholder="••••••"
        editable={!submitting}
        error={error}
        accessibilityLabel={t("6-digit handoff code")}
        accessibilityHint={t("Enter the code shared with your recipient to release the package")}
      />

      <View style={styles.caution}>
        <Ionicons name="information-circle-outline" size={18} color={palette.inkMuted} />
        <Text style={styles.cautionText}>
          {t("After 5 wrong codes the drone takes the package back.")}
        </Text>
      </View>

      <Button
        label={t("Confirm handoff")}
        onPress={() => void handleConfirm()}
        disabled={code.length !== 6}
        loading={submitting}
        style={styles.confirm}
      />

      <Button
        label={t("Forgot the code? Show mine")}
        variant="text"
        size="sm"
        onPress={handleReveal}
        style={styles.reveal}
      />
      {mine ? <Text selectable style={styles.mine}>{mine}</Text> : null}
      {mine === null ? (
        <View style={styles.missing}>
          <Text style={styles.missingText}>
            {t("The code is not on this phone. You can get a new one here. The code from before will stop working.")}
          </Text>
          {renewError ? (
            <Notice tone="error">{t("Couldn't get a new code. {reason}", { reason: renewError })}</Notice>
          ) : null}
          <Button
            label={t("Get a new code")}
            variant="secondary"
            size="sm"
            onPress={() => void handleNewCode()}
            loading={renewing}
          />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: textStyles.h2,
  helper: {
    ...textStyles.body,
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    color: palette.inkMuted,
  },
  field: {
    marginTop: 14,
  },
  codeInput: {
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: 8,
    textAlign: "center",
  },
  caution: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  cautionText: {
    ...textStyles.small,
    flex: 1,
  },
  confirm: {
    marginTop: 16,
  },
  reveal: {
    alignSelf: "center",
    marginTop: 4,
  },
  mine: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "800",
    letterSpacing: 8,
    textAlign: "center",
    marginTop: 4,
    color: palette.ink,
  },
  missing: {
    gap: 12,
    marginTop: 4,
  },
  missingText: {
    ...textStyles.small,
    textAlign: "center",
  },
});
