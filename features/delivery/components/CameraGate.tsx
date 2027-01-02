import React, { useEffect, useRef } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { useCameraPermissions } from "expo-camera";
import { Button, IconBubble, ScreenHeader, Text } from "@/components/ui";
import { useInView } from "@/hooks/useInView";
import { colors, spacing, textStyles } from "@/styles/common";

interface CameraGateProps {
  /** What the camera is for, as the end of "Allow camera access to …". */
  reason: string;
  /** With a title it is a screen of its own, with a way back. */
  title?: string;
  /** What needs the camera. Only drawn with permission. */
  children: React.ReactNode;
}

/**
 * Asks for the camera before it shows what needs it. The phone asks once or twice. After that
 * only its settings can change the answer, and a button that asks again does nothing.
 */
export function CameraGate({ reason, title, children }: CameraGateProps) {
  const [permission, request, check] = useCameraPermissions();

  // Opening this was the customer's own doing, so the question comes at once.
  const hasAsked = useRef(false);
  const isOpenQuestion = permission?.status === "undetermined";
  useEffect(() => {
    if (!isOpenQuestion || hasAsked.current) return;
    hasAsked.current = true;
    void request();
  }, [isOpenQuestion, request]);

  // Back from the settings.
  const inView = useInView();
  useEffect(() => {
    if (inView) void check();
  }, [inView, check]);

  if (permission?.granted) return <>{children}</>;

  const canAsk = permission?.canAskAgain !== false;
  return (
    <View style={title ? styles.screen : undefined}>
      {title ? <ScreenHeader title={title} /> : null}
      {permission ? (
        <View style={[styles.content, title ? styles.centered : null]}>
          <IconBubble icon="camera-outline" size={64} iconSize={30} tone="neutral" />
          <Text style={styles.title}>Camera access required</Text>
          <Text style={styles.reason}>{`Allow camera access to ${reason}.`}</Text>
          <Button
            label={canAsk ? "Allow camera" : "Open settings"}
            size="md"
            onPress={() => void (canAsk ? request() : Linking.openSettings())}
            style={styles.button}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.xxl,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
  },
  title: {
    ...textStyles.h2,
    marginTop: spacing.sm,
    textAlign: "center",
  },
  reason: {
    ...textStyles.small,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  button: {
    marginTop: spacing.md,
  },
});
