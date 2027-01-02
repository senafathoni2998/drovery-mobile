import React, { useState } from "react";
import { useRouter } from "expo-router";
import { Card, MenuRow } from "@/components/ui";
import { SaveFavoriteSheet } from "@/features/favorites/components/SaveFavoriteSheet";
import { draftOf, draftParams } from "@/features/delivery/utils/draft";
import type { ApiDelivery } from "@/services/api/types";

interface NextActionsProps {
  delivery: ApiDelivery;
  /** Whether nothing more happens to it. Only then is there something to order again. */
  isSettled: boolean;
}

/** What to do with a delivery apart from waiting for it. */
export function NextActions({ delivery, isSettled }: NextActionsProps) {
  const router = useRouter();
  const [isNaming, setIsNaming] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const params = draftParams(draftOf(delivery));

  return (
    <>
      <Card>
        {isSettled ? (
          // The same order, with the price of now to look at first.
          <MenuRow
            first
            icon="refresh"
            title="Order again"
            subtitle="You see the price of today first"
            onPress={() => router.push({ pathname: "/delivery-confirmation", params })}
          />
        ) : null}
        <MenuRow
          first={!isSettled}
          icon={isSaved ? "heart" : "heart-outline"}
          title={isSaved ? "Saved to favorites" : "Save to favorites"}
          subtitle={isSaved ? "Open your favorites" : "To order it again without the form"}
          onPress={() => (isSaved ? router.push("/favorites") : setIsNaming(true))}
        />
        <MenuRow
          icon="repeat"
          title="Repeat this delivery"
          subtitle="Every day, or on some days of the week"
          onPress={() =>
            router.push({
              pathname: "/repeat-delivery",
              params: { ...params, pickupTime: delivery.pickupTime },
            })
          }
        />
        <MenuRow
          icon="chatbox-outline"
          title="Contact support"
          subtitle="About this delivery"
          onPress={() =>
            router.push({ pathname: "/support-ticket", params: { about: delivery.trackingId } })
          }
        />
      </Card>
      {isNaming ? (
        <SaveFavoriteSheet
          deliveryId={delivery.id}
          suggestion={`${delivery.packages} to ${delivery.receiver}`}
          onSaved={() => {
            setIsSaved(true);
            setIsNaming(false);
          }}
          onClose={() => setIsNaming(false)}
        />
      ) : null}
    </>
  );
}
