import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Rect } from 'react-native-svg';
import { t } from '@/i18n';
import { colors, palette } from '@/styles/common';
import { DroneGroup } from './DroneArt';
import { Text } from './Text';

/** The opening picture. Decoration: screen readers skip it. */
export function LaunchArt() {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={240} height={240} viewBox="0 0 240 240">
        <Circle cx={120} cy={120} r={120} fill={palette.mint} />
        <Circle cx={186} cy={64} r={20} fill={palette.white} fillOpacity={0.7} />
        <Rect x={22} y={158} width={76} height={22} rx={11} fill={palette.white} fillOpacity={0.8} />
        <DroneGroup x={120} y={72} payload="parcel" />
      </Svg>
    </View>
  );
}

/**
 * The full-screen view shown while the app gets ready (fonts, stored session) and
 * on the entry route while the auth gate decides where to go.
 */
export function LaunchView({ testID }: { testID?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View testID={testID} style={styles.root}>
      <View style={styles.middle}>
        <LaunchArt />
        <Text accessibilityRole="header" style={styles.name}>
          Drovery
        </Text>
        <Text style={styles.tagline}>{t('Delivery by drone')}</Text>
      </View>
      <View style={[styles.bottom, { paddingBottom: 64 + insets.bottom }]}>
        <ActivityIndicator size="large" color={colors.primary.DEFAULT} accessibilityLabel={t('Loading')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.white,
  },
  middle: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  name: {
    marginTop: 28,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '800',
    letterSpacing: -0.68,
    color: colors.text.primary,
  },
  tagline: {
    marginTop: 4,
    fontSize: 16,
    lineHeight: 24,
    color: colors.text.muted,
  },
  bottom: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
});
