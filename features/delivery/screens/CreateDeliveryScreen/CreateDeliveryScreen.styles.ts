import { colors, palette, radius, textStyles } from "@/styles/common";
import { StyleSheet } from "react-native";

// Styles shared by the form's components. PriceEstimationScreen reads
// `scrollContent` and `formCard` from here as well.
export const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  // The stack of section cards: 16 dp side margin, cards 12 dp apart.
  formCard: {
    paddingTop: 12,
    paddingHorizontal: 16,
    gap: 12,
  },
  // The main action shares the bottom bar row
  submit: {
    flex: 1,
  },
  // Section card
  sectionHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    gap: 12,
  },
  sectionHeaderWithAction: {
    minHeight: 44,
  },
  sectionCardWithAction: {
    paddingTop: 10,
  },
  sectionTitle: {
    ...textStyles.h2,
    flexShrink: 1,
  },
  sectionBody: {
    gap: 16,
    marginTop: 12,
  },
  // A labelled field: label, control, error
  inputGroup: {
    gap: 6,
  },
  label: textStyles.label,
  hint: textStyles.small,
  errorText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600" as const,
    color: colors.error,
  },
  // Picker box (location in the plain layout, date, time)
  pickerBox: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: colors.outline,
    borderRadius: radius.input,
    backgroundColor: colors.white,
  },
  pickerBoxError: {
    borderColor: colors.border.error,
  },
  pickerText: {
    ...textStyles.bodyStrong,
    flex: 1,
    minWidth: 0,
    color: colors.text.primary,
  },
  pickerTextPlaceholder: {
    fontWeight: "400" as const,
    color: colors.text.placeholder,
  },
  // Swap
  swapButtonContainer: {
    alignItems: "center" as const,
  },
  // One-of-many tiles (size, package type)
  tileGrid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 8,
  },
  tile: {
    alignItems: "center" as const,
    justifyContent: "center" as const,
    borderWidth: 1.5,
    borderRadius: radius.tile,
  },
  sizeTile: {
    flex: 1,
    minHeight: 76,
    gap: 4,
  },
  sizeIconBox: {
    height: 30,
    alignItems: "center" as const,
    justifyContent: "flex-end" as const,
  },
  sizeLabel: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700" as const,
  },
  typeTile: {
    minHeight: 86,
    gap: 6,
    paddingHorizontal: 2,
  },
  typeBubble: {
    width: 36,
    height: 36,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    borderRadius: radius.pill,
  },
  typeLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600" as const,
    textAlign: "center" as const,
  },
  tick: {
    position: "absolute" as const,
    top: 5,
    right: 5,
    width: 16,
    height: 16,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    borderRadius: radius.pill,
    backgroundColor: palette.green,
  },
  labelRow: {
    flexDirection: "row" as const,
    alignItems: "baseline" as const,
    justifyContent: "space-between" as const,
    gap: 12,
  },
  // Date / time row
  row: {
    flexDirection: "row" as const,
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },
});
