import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Card, EmptyState, LoadProblem, MenuRow, ScreenHeader, ScreenScroll, Text } from "@/components/ui";
import { deliveryApi } from "@/features/delivery/services/deliveryApi";
import { useLoaded } from "@/hooks/useLoaded";
import { t } from "@/i18n";
import type { DeliveryStatus } from "@/services/api/types";
import { colors, commonStyles, textStyles } from "@/styles/common";

interface ChooseDeliveryProps {
  workflowId: string;
  title: string;
  onChoose: (deliveryId: string) => void;
}

/** When the drone is there for it, and what to say while there is none. */
const READY: Record<string, { status: DeliveryStatus; title: string; message: string }> = {
  load_package: {
    status: "PICKUP_IN_PROGRESS",
    get title() { return t("No drone to load yet"); },
    get message() { return t("You can load a package once its drone is at the pickup address."); },
  },
  unload_package: {
    status: "AWAITING_HANDOFF",
    get title() { return t("No drone to unload yet"); },
    get message() { return t("You can take a package out once its drone is at the drop-off address."); },
  },
};

/** One person has at most 20 deliveries under way, so this is all of them. */
const ALL = 20;

/**
 * Which delivery a package is loaded or unloaded for. Opened from Home that was never asked: the
 * QR code then never came, and no step was recorded.
 */
export function ChooseDelivery({ workflowId, title, onChoose }: ChooseDeliveryProps) {
  const router = useRouter();
  const ready = READY[workflowId];
  const { data, error, refetch } = useLoaded(async () => {
    const { items } = await deliveryApi.list({ status: "current", sort: "progress", limit: ALL });
    return items.filter((delivery) => delivery.status === ready.status);
  }, workflowId);

  // With one there is nothing to choose.
  const only = data?.length === 1 ? data[0].id : null;
  useEffect(() => {
    if (only) onChoose(only);
  }, [only, onChoose]);

  return (
    <View style={commonStyles.container}>
      <ScreenHeader title={title} />
      {error ? (
        <LoadProblem what={t("your deliveries")} reason={error} onRetry={refetch} />
      ) : !data || only ? (
        <ActivityIndicator
          size="large"
          color={colors.primary.DEFAULT}
          accessibilityLabel={t("Loading deliveries")}
          style={styles.spinner}
        />
      ) : data.length === 0 ? (
        <EmptyState
          icon="cube-outline"
          title={ready.title}
          message={ready.message}
          actionLabel={t("See my deliveries")}
          onAction={() => router.replace("/orders?tab=current")}
        />
      ) : (
        <ScreenScroll contentContainerStyle={commonStyles.screenContent}>
          <Text style={styles.question}>{t("Which delivery is it for?")}</Text>
          <Card>
            {data.map((delivery, index) => (
              <MenuRow
                key={delivery.id}
                first={index === 0}
                icon="cube-outline"
                title={delivery.packages}
                subtitle={t("To {receiver}, ID {id}", { receiver: delivery.receiver, id: delivery.trackingId })}
                onPress={() => onChoose(delivery.id)}
              />
            ))}
          </Card>
        </ScreenScroll>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  spinner: {
    marginTop: 60,
  },
  question: textStyles.body,
});
