import React, { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { Card, Text } from "@/components/ui";
import { t } from "@/i18n";
import { colors, textStyles } from "@/styles/common";
import type { ApiDelivery } from "@/services/api/types";
import { getHandoffCode } from "../services/handoffCodeStore";
import { ShareWithReceiver } from "./ShareWithReceiver";

/** What to pass on to the receiver, for as long as the delivery is not over. */
export function ReceiverCard({ delivery }: { delivery: ApiDelivery }) {
  const { id, receiver, receiverPhone, shareUrl } = delivery;
  // Null when this phone does not have it: it was ordered on another one.
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    let left = false;
    getHandoffCode(id)
      .then((kept) => {
        if (!left) setCode(kept);
      })
      .catch(() => undefined);
    return () => {
      left = true;
    };
  }, [id]);

  if (!shareUrl && !code) return null;
  return (
    <Card>
      <Text accessibilityRole="header" style={textStyles.h2}>
        {t("For {receiver}", { receiver })}
      </Text>
      <Text style={styles.body}>
        {shareUrl
          ? t("With the link they can follow this delivery, without an account.")
          : t("They need the code when the drone arrives.")}
      </Text>
      <ShareWithReceiver
        receiver={receiver}
        receiverPhone={receiverPhone}
        shareUrl={shareUrl}
        code={code}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  body: {
    ...textStyles.body,
    marginTop: 4,
    color: colors.text.muted,
  },
});
