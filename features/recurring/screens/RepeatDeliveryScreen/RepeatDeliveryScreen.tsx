import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import {
  BottomBar,
  Button,
  Card,
  DetailRow,
  EmptyState,
  InlineError,
  Notice,
  PillTabs,
  ScreenHeader,
  ScreenScroll,
  Text,
} from "@/components/ui";
import { DateTimePickerField } from "@/features/delivery/screens/CreateDeliveryScreen/components/DateTimePickerField";
import { RouteBlock } from "@/features/delivery/components/RouteBlock";
import { isComplete, readDraft } from "@/features/delivery/utils/draft";
import { isOnAnotherClock, jakartaTime, suggestedPickup } from "@/features/delivery/utils/jakartaTime";
import { parseWireDate, WIRE_TIME_RE } from "@/features/delivery/utils/pickupDateTime";
import { recurringApi, type RecurrenceFreq } from "@/features/recurring/services/recurringApi";
import { DAYS } from "@/features/recurring/utils/cadence";
import { reasonOf } from "@/hooks/useLoaded";
import { isUnanswered } from "@/services/api/apiClient";
import { commonStyles, radius, selectionColors, textStyles } from "@/styles/common";

const FREQUENCIES = [
  { key: "DAILY", label: "Every day" },
  { key: "WEEKLY", label: "On some days" },
] as const;

/** Turns a delivery into one that is ordered again by itself. */
export function RepeatDeliveryScreen() {
  const router = useRouter();
  const draft = readDraft(useLocalSearchParams());

  const [freq, setFreq] = useState<RecurrenceFreq>("DAILY");
  // The day of today, in Jakarta: a start that is likely close.
  const [days, setDays] = useState(() => [parseWireDate(jakartaTime().date)?.getDay() ?? 1]);
  const [time, setTime] = useState(
    WIRE_TIME_RE.test(draft.pickupTime) ? draft.pickupTime : suggestedPickup().time,
  );
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  if (!isComplete(draft)) {
    return (
      <View style={commonStyles.container}>
        <ScreenHeader title="Repeat delivery" />
        <EmptyState
          icon="repeat"
          title="Which delivery?"
          message="Open a delivery, and choose to repeat it from there."
          actionLabel="See my deliveries"
          onAction={() => router.replace("/orders?tab=completed")}
        />
      </View>
    );
  }

  const toggleDay = (day: number) => {
    setProblem(null);
    setDays((chosen) => (chosen.includes(day) ? chosen.filter((d) => d !== day) : [...chosen, day]));
  };

  const handleSave = async () => {
    if (freq === "WEEKLY" && days.length === 0) return setProblem("Choose at least one day.");
    setProblem(null);
    setSaving(true);
    try {
      await recurringApi.create({
        freq,
        ...(freq === "WEEKLY" && { daysOfWeek: [...days].sort() }),
        timeOfDay: time,
        fromAddress: draft.from,
        toAddress: draft.to,
        receiver: draft.receiver,
        receiverPhone: draft.receiverPhone || undefined,
        packages: draft.packages,
        packageSize: draft.packageSize,
        packageWeight: Number(draft.packageWeight),
        packageTypes: draft.packageTypes,
      });
      router.replace("/recurring-deliveries");
    } catch (failure) {
      if (isUnanswered(failure)) {
        // It may be there already, and a second one orders everything twice.
        Alert.alert(
          "We did not get an answer",
          "Look in your recurring deliveries before you try again.",
          [
            { text: "Stay here", style: "cancel" },
            { text: "Look", onPress: () => router.replace("/recurring-deliveries") },
          ],
        );
      } else setProblem(reasonOf(failure));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={commonStyles.container}>
      <ScreenHeader title="Repeat delivery" />
      <ScreenScroll contentContainerStyle={commonStyles.screenContent}>
        <Card>
          <Text accessibilityRole="header" style={s.title}>
            {draft.packages}
          </Text>
          <RouteBlock from={draft.from} to={draft.to} />
          <View style={s.details}>
            <DetailRow first label="Receiver" value={draft.receiver} />
            {draft.receiverPhone ? (
              <DetailRow label="Receiver's phone" value={draft.receiverPhone} />
            ) : null}
            <DetailRow label="Package" value={`${draft.packageSize}, ${draft.packageWeight} kg`} />
          </View>
        </Card>

        <Card style={s.form}>
          <Text accessibilityRole="header" style={s.title}>
            When
          </Text>
          <PillTabs stretch options={FREQUENCIES} value={freq} onChange={setFreq} />
          {freq === "WEEKLY" ? (
            <View style={s.days}>
              {DAYS.map(({ day, short, name }) => {
                const isChosen = days.includes(day);
                const paint = selectionColors(isChosen);
                return (
                  <Pressable
                    key={day}
                    accessibilityRole="checkbox"
                    accessibilityLabel={name}
                    accessibilityState={{ checked: isChosen }}
                    onPress={() => toggleDay(day)}
                    style={[s.day, { backgroundColor: paint.backgroundColor, borderColor: paint.borderColor }]}
                  >
                    <Text style={[s.dayText, { color: paint.color }]}>{short}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          <DateTimePickerField
            mode="time"
            icon="schedule"
            label="Pickup time"
            placeholder="Select time"
            value={time}
            onChange={setTime}
          />
          {isOnAnotherClock() ? (
            <Text style={textStyles.small}>In Jakarta time (WIB), where the drones fly.</Text>
          ) : null}
          {problem ? <InlineError message={problem} /> : null}
        </Card>

        <Notice tone="info" icon="information-circle-outline">
          Each delivery is ordered some hours ahead, and paid at the price of that moment. You can
          pause or delete this at any time.
        </Notice>
      </ScreenScroll>

      <BottomBar>
        <Button label="Start repeating" icon="repeat" loading={saving} onPress={handleSave} style={s.save} />
      </BottomBar>
    </View>
  );
}

const s = StyleSheet.create({
  title: {
    ...textStyles.h2,
    marginBottom: 14,
  },
  details: {
    marginTop: 14,
  },
  form: {
    gap: 14,
  },
  days: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 4,
  },
  day: {
    flex: 1,
    maxWidth: 48,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderRadius: radius.pill,
  },
  dayText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
  },
  save: {
    flex: 1,
  },
});
