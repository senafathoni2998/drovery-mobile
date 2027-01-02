import Constants, { ExecutionEnvironment } from 'expo-constants';
import React, { type Ref } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { type MapViewProps } from 'react-native-maps';
import { t } from '@/i18n';
import { colors, textStyles } from '@/styles/common';
import { Text } from './Text';

/**
 * Whether a map can be drawn. Android closes the whole app over one without a key for Google
 * Maps, and app.config.ts says whether this build has one. Expo Go has its own.
 */
const canDraw = () =>
  Platform.OS !== 'android' ||
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
  Constants.expoConfig?.extra?.hasMapsKey !== false;

/** The map, or a plain surface in its place in a build without one. */
export function AppMap({ ref, ...props }: MapViewProps & { ref?: Ref<MapView> }) {
  if (canDraw()) return <MapView ref={ref} {...props} />;
  return (
    <View style={[styles.none, props.style]}>
      <Text style={styles.text}>{t('There is no map in this build of the app.')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  none: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  text: {
    ...textStyles.small,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
});
