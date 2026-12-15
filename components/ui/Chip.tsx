import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { statusMeta, type DeliveryStatusKind } from '@/services/deliveryStatus';
import { colors, palette, radius } from '@/styles/common';
import { renderIcon, type IconSpec } from './icon';
import { Text } from './Text';

export type ChipTone = 'neutral' | 'active' | 'success' | 'warning' | 'danger';

const TONES: Record<ChipTone, { bg: string; fg: string }> = {
  neutral: { bg: colors.neutral, fg: colors.text.primary },
  active: { bg: colors.mint, fg: colors.primary.dark },
  success: { bg: colors.mint, fg: colors.primary.dark },
  warning: { bg: colors.warningSoft, fg: colors.warning },
  danger: { bg: colors.errorSoft, fg: colors.error },
};

export type ChipProps = {
  label: string;
  /** active adds the green "in progress" dot. */
  tone?: ChipTone;
  icon?: IconSpec;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** A small status label. As wide as its text; it does not stretch. */
export function Chip({ label, tone = 'neutral', icon, style, testID }: ChipProps) {
  const { bg, fg } = TONES[tone];
  return (
    <View testID={testID} style={[styles.chip, { backgroundColor: bg }, style]}>
      {tone === 'active' ? <View testID={testID ? `${testID}-dot` : undefined} style={styles.dot} /> : null}
      {renderIcon(icon, fg, 14)}
      <Text numberOfLines={1} style={[styles.label, { color: fg }]}>
        {label}
      </Text>
    </View>
  );
}

const TONE_BY_KIND: Record<DeliveryStatusKind, ChipTone> = {
  pending: 'neutral',
  active: 'active',
  awaiting: 'active',
  success: 'success',
  canceled: 'danger',
  failed: 'danger',
  returning: 'warning',
  returned: 'warning',
};

export type StatusChipProps = {
  /** A delivery status from the API (`IN_TRANSIT`, …). Unknown values show as "Unknown". */
  status: string | null | undefined;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** The chip for a delivery status, with the label and tone from services/deliveryStatus. */
export function StatusChip({ status, style, testID }: StatusChipProps) {
  const meta = statusMeta(status);
  const tone = TONE_BY_KIND[meta.kind];
  return (
    <Chip
      label={meta.label}
      tone={tone}
      icon={tone === 'success' ? 'checkmark' : undefined}
      style={style}
      testID={testID}
    />
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 28,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: palette.greenGraphic,
  },
  label: {
    flexShrink: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
});
