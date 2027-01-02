import { t } from "@/i18n";
import { colors, commonStyles, radius, selectionColors } from "@/styles/common";
import React, { useEffect, useImperativeHandle, useRef, useState } from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Button, Sheet, Text } from "@/components/ui";

import {
  countsTo24,
  parseWireTime,
  toWireTime,
} from "@/features/delivery/utils/pickupDateTime";

const ITEM_H = 52;
const VISIBLE = 5;
const PAD = 2; // items above/below the center

const HOURS = Array.from({ length: 12 }, (_, i) =>
  String(i + 1).padStart(2, "0"),
); // "01".."12"
const HOURS_24 = Array.from({ length: 24 }, (_, i) =>
  String(i).padStart(2, "0"),
); // "00".."23"
const MINUTES = Array.from({ length: 12 }, (_, i) =>
  String(i * 5).padStart(2, "0"),
); // "00","05".."55"
const PICKER_H = ITEM_H * VISIBLE;

// The WHEEL stays 12-hour + AM/PM in English — that is the friendlier way to pick a time
// there. In Indonesian it has 24 hours, like every clock.
// Only the value crossing this component's boundary is 24-hour "HH:MM", because
// that is the only shape the backend's HH_MM regex accepts.
function parse(value?: string): { h: number; m: number; am: boolean } {
  const parsed = parseWireTime(value ?? "");
  if (!parsed) return { h: 9, m: 0, am: true };
  const { hours, minutes } = parsed;
  const h12 = hours % 12 === 0 ? 12 : hours % 12; // 1..12
  return {
    // HOURS is ["01".."12"], so index = h12 - 1. Mapping 12 to index 0 would land
    // the wheel on "01" — reopening the picker at noon or midnight showed 1 o'clock.
    h: countsTo24() ? hours : h12 - 1,
    // Clamp rather than wrap: minute 58 rounds to 12, and `% 12` turned that into
    // index 0 ("00") instead of the nearest real slot, "55".
    m: Math.min(Math.round(minutes / 5), MINUTES.length - 1),
    am: hours < 12,
  };
}

interface Props {
  visible: boolean;
  value?: string;
  onConfirm: (time: string) => void;
  onCancel: () => void;
}

export function CustomTimePicker({
  visible,
  value,
  onConfirm,
  onCancel,
}: Props) {
  const init = parse(value);
  const [hIdx, setHIdx] = useState(init.h);
  const [mIdx, setMIdx] = useState(init.m);
  const [isAm, setIsAm] = useState(init.am);
  const hRef = useRef<ScrollView>(null);
  const mRef = useRef<ScrollView>(null);

  // Turns both wheels to the chosen time when the sheet opens, and leaves them alone after that.
  const chosen = useRef({ h: hIdx, m: mIdx });
  useEffect(() => {
    chosen.current = { h: hIdx, m: mIdx };
  }, [hIdx, mIdx]);
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      hRef.current?.scrollTo({ y: chosen.current.h * ITEM_H, animated: false });
      mRef.current?.scrollTo({ y: chosen.current.m * ITEM_H, animated: false });
    }, 80);
    return () => clearTimeout(timer);
  }, [visible]);

  const handleConfirm = () => {
    // 12-hour wheel -> 24-hour wire value.
    const h12 = (hIdx + 1) % 12;
    const hours24 = countsTo24() ? hIdx : isAm ? h12 : h12 + 12;
    onConfirm(toWireTime(hours24, Number(MINUTES[mIdx])));
  };

  return (
    <Sheet visible={visible} onClose={onCancel}>
      {/* Header */}
      <View style={ts.headerBar}>
        <Button
          label={t("Cancel")}
          variant="text"
          size="sm"
          flush
          color={colors.text.muted}
          onPress={onCancel}
        />
        <Text accessibilityRole="header" style={commonStyles.sheetTitle}>
          {t("Select time")}
        </Text>
        <Button label={t("Done")} variant="text" size="sm" flush onPress={handleConfirm} />
      </View>

      {/* Pickers row */}
      <View style={ts.pickerRow}>
        {/* Rollers + band scoped together */}
        <View style={ts.rollersContainer}>
          <View style={ts.band} pointerEvents="none" />
          <Roller
            ref={hRef}
            label={t("Hour")}
            items={countsTo24() ? HOURS_24 : HOURS}
            index={hIdx}
            onChange={setHIdx}
          />
          <Text style={ts.colon}>:</Text>
          <Roller
            ref={mRef}
            label={t("Minute")}
            items={MINUTES}
            index={mIdx}
            onChange={setMIdx}
          />
        </View>

        {/* AM / PM toggle */}
        {countsTo24() ? null : (
        <View style={ts.ampm}>
          {(["AM", "PM"] as const).map((p) => {
            const active = isAm === (p === "AM");
            const paint = selectionColors(active);
            return (
              <Pressable
                key={p}
                accessibilityRole="radio"
                accessibilityLabel={p}
                accessibilityState={{ checked: active }}
                style={[
                  ts.ampmBtn,
                  { backgroundColor: paint.backgroundColor, borderColor: paint.borderColor },
                ]}
                onPress={() => setIsAm(p === "AM")}
              >
                <Text style={[ts.ampmTxt, { color: paint.color }]}>{p}</Text>
              </Pressable>
            );
          })}
        </View>
        )}
      </View>
    </Sheet>
  );
}

interface RollerProps {
  label: string;
  items: string[];
  index: number;
  onChange: (index: number) => void;
}

/** A wheel to spin. For a screen reader it is one thing with a value, that goes up and down. */
const Roller = React.forwardRef<ScrollView, RollerProps>(function Roller(
  { label, items, index, onChange },
  ref,
) {
  const wheel = useRef<ScrollView>(null);
  useImperativeHandle(ref, () => wheel.current as ScrollView);

  const nearest = (position: number) => Math.min(Math.max(Math.round(position), 0), items.length - 1);
  const handleSnap = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    onChange(nearest(e.nativeEvent.contentOffset.y / ITEM_H));
  const turn = (by: number) => {
    const next = nearest(index + by);
    wheel.current?.scrollTo({ y: next * ITEM_H, animated: true });
    onChange(next);
  };

  const padded = [...Array(PAD).fill(null), ...items, ...Array(PAD).fill(null)];
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: items[index] }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => turn(e.nativeEvent.actionName === "increment" ? 1 : -1)}
      style={ts.roller}
    >
      <ScrollView
        ref={wheel}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_H}
        decelerationRate="fast"
        onMomentumScrollEnd={handleSnap}
        onScrollEndDrag={handleSnap}
      >
        {padded.map((item, i) => (
          <View key={i} style={ts.rollerCell}>
            <Text style={[ts.rollerTxt, !item && ts.ghost]}>{item ?? "00"}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
});

const ts = StyleSheet.create({
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  rollersContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  // The selected row: mint fill, green border.
  band: {
    position: "absolute",
    left: 0,
    right: 0,
    top: ITEM_H * PAD,
    height: ITEM_H,
    backgroundColor: colors.mint,
    borderRadius: radius.tile,
    borderWidth: 1.5,
    borderColor: colors.primary.DEFAULT,
    zIndex: -1,
  },
  colon: {
    fontSize: 32,
    fontWeight: "700",
    color: colors.text.primary,
    paddingHorizontal: 4,
    alignSelf: "center",
  },
  ampm: {
    marginLeft: 12,
    gap: 8,
  },
  ampmBtn: {
    minWidth: 64,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: radius.tile,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  ampmTxt: {
    fontSize: 15,
    fontWeight: "700",
  },
  roller: {
    height: PICKER_H,
    flex: 1,
  },
  rollerCell: {
    height: ITEM_H,
    alignItems: "center",
    justifyContent: "center",
  },
  rollerTxt: {
    fontSize: 20,
    fontWeight: "600",
    color: colors.text.primary,
  },
  ghost: { opacity: 0 },
});
