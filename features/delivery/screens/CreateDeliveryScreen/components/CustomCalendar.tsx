import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Button, Text } from "@/components/ui";
import Animated, { SlideInDown, SlideOutDown } from "react-native-reanimated";
import { MaterialIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, commonStyles, radius, selectionColors, textStyles } from "@/styles/common";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

interface Props {
  visible: boolean;
  initialDate?: Date;
  onConfirm: (date: Date) => void;
  onCancel: () => void;
}

export function CustomCalendar({ visible, initialDate, onConfirm, onCancel }: Props) {
  const insets = useSafeAreaInsets();
  const [viewDate, setViewDate] = useState(() => {
    const d = initialDate ?? new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selected, setSelected] = useState<Date>(initialDate ?? new Date());

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const today = new Date();

  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrev = new Date(year, month, 0).getDate();

  const cells: Array<{ day: number; thisMonth: boolean }> = [];
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    cells.push({ day: daysInPrev - i, thisMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, thisMonth: true });
  }
  while (cells.length < 42) {
    cells.push({ day: cells.length - daysInMonth - firstDayOfWeek + 1, thisMonth: false });
  }

  const weeks = Array.from({ length: 6 }, (_, w) => cells.slice(w * 7, w * 7 + 7));

  const isSelected = (cell: (typeof cells)[0]) =>
    cell.thisMonth &&
    cell.day === selected.getDate() &&
    month === selected.getMonth() &&
    year === selected.getFullYear();

  const isToday = (cell: (typeof cells)[0]) =>
    cell.thisMonth &&
    cell.day === today.getDate() &&
    month === today.getMonth() &&
    year === today.getFullYear();

  return (
    <Modal visible={visible} transparent animationType="none">
      <View style={commonStyles.scrim}>
        <Animated.View
          entering={SlideInDown}
          exiting={SlideOutDown}
          style={[commonStyles.sheet, { paddingBottom: 20 + insets.bottom }]}
        >
          <View style={commonStyles.sheetHandle} />

          {/* Header */}
          <View style={s.headerBar}>
            <Button
              label="Cancel"
              variant="text"
              size="sm"
              flush
              color={colors.text.muted}
              onPress={onCancel}
            />
            <Text accessibilityRole="header" style={commonStyles.sheetTitle}>
              Select date
            </Text>
            <Button label="Done" variant="text" size="sm" flush onPress={() => onConfirm(selected)} />
          </View>

          {/* Month navigation */}
          <View style={s.monthNav}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              style={s.navBtn}
              onPress={() => setViewDate(new Date(year, month - 1, 1))}
            >
              <MaterialIcons name="chevron-left" size={24} color={colors.text.primary} />
            </Pressable>
            <Text style={s.monthLabel}>
              {MONTH_NAMES[month]} {year}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next month"
              style={s.navBtn}
              onPress={() => setViewDate(new Date(year, month + 1, 1))}
            >
              <MaterialIcons name="chevron-right" size={24} color={colors.text.primary} />
            </Pressable>
          </View>

          {/* Day name labels */}
          <View style={s.dayLabels}>
            {DAY_LABELS.map((d) => (
              <Text key={d} style={s.dayLabel}>
                {d}
              </Text>
            ))}
          </View>

          {/* Calendar grid */}
          <View style={s.grid}>
            {weeks.map((week, wi) => (
              <View key={wi} style={s.week}>
                {week.map((cell, ci) => {
                  const sel = isSelected(cell);
                  const tod = isToday(cell);
                  const paint = selectionColors(true);
                  return (
                    <Pressable
                      key={ci}
                      accessibilityRole="button"
                      accessibilityLabel={`${cell.day}`}
                      accessibilityState={{ selected: sel, disabled: !cell.thisMonth }}
                      style={[
                        s.cell,
                        sel && {
                          backgroundColor: paint.backgroundColor,
                          borderColor: paint.borderColor,
                          borderWidth: 1.5,
                        },
                      ]}
                      onPress={() => {
                        if (!cell.thisMonth) return;
                        setSelected(new Date(year, month, cell.day));
                      }}
                    >
                      <Text
                        style={[
                          s.cellText,
                          !cell.thisMonth && s.cellTextOther,
                          !sel && tod && s.cellTextToday,
                          sel && { color: paint.color, fontWeight: "700" },
                        ]}
                      >
                        {cell.day}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  monthNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  navBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.neutral,
    alignItems: "center",
    justifyContent: "center",
  },
  monthLabel: textStyles.h2,
  dayLabels: {
    flexDirection: "row",
    marginBottom: 4,
  },
  dayLabel: {
    ...textStyles.caption,
    flex: 1,
    textAlign: "center",
  },
  grid: {
    gap: 2,
  },
  week: {
    flexDirection: "row",
  },
  cell: {
    flex: 1,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
  },
  cellText: {
    ...textStyles.body,
    color: colors.text.primary,
  },
  cellTextOther: {
    color: colors.text.muted,
  },
  cellTextToday: {
    color: colors.primary.dark,
    fontWeight: "700",
  },
});
