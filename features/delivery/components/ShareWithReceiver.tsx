import React from "react";
import { Linking, Share, StyleSheet, View } from "react-native";
import { Button } from "@/components/ui";
import { t } from "@/i18n";
import { spacing } from "@/styles/common";

interface ShareWithReceiverProps {
  receiver: string;
  receiverPhone?: string | null;
  /** The page where they follow the delivery. Null when the server has none. */
  shareUrl?: string | null;
  /** The handoff code. Null when this phone does not know it. */
  code?: string | null;
}

/**
 * As WhatsApp wants it: with the country, and only digits. Numbers from here are often written
 * without it. Null when it is not clear whose number it is: the code must not go to a stranger.
 */
function whatsAppNumber(phone: string): string | null {
  const typed = phone.replace(/[^\d+]/g, "");
  if (/^(\+|00)/.test(typed)) return typed.replace(/^(\+|00)/, "");
  if (/^62/.test(typed)) return typed;
  return /^0?8/.test(typed) ? typed.replace(/^0?/, "62") : null;
}

/** Tells the receiver about the delivery. They have no account, and no other way to know. */
export function ShareWithReceiver({ receiver, receiverPhone, shareUrl, code }: ShareWithReceiverProps) {
  if (!shareUrl && !code) return null;

  const message = [
    t("Hi {receiver}, a Drovery drone is bringing you a package.", { receiver }),
    shareUrl ? t("Follow it here: {link}", { link: shareUrl }) : null,
    code && shareUrl ? t("Your code is {code}. Type it on that page when the drone is there.", { code }) : null,
    code && !shareUrl ? t("Your code is {code}. Keep it ready for when the drone is there.", { code }) : null,
  ]
    .filter(Boolean)
    .join("\n");

  const share = () => void Share.share({ message }).catch(() => undefined);
  const chat = receiverPhone ? whatsAppNumber(receiverPhone) : null;
  const openChat = () =>
    void Linking.openURL(`https://wa.me/${chat}?text=${encodeURIComponent(message)}`).catch(share);

  return (
    <View style={styles.buttons}>
      {chat ? (
        <Button
          label={t("Send to {receiver} on WhatsApp", { receiver })}
          icon="logo-whatsapp"
          size="md"
          onPress={openChat}
        />
      ) : null}
      <Button
        label={chat ? t("Share another way") : t("Share with {receiver}", { receiver })}
        icon="share-social-outline"
        variant="secondary"
        size="md"
        onPress={share}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  buttons: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
