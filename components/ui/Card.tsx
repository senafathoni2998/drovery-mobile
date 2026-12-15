import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { colors, radius } from '@/styles/common';

/**
 * The white rounded block everything on a page sits in. Flat on purpose: no border,
 * no shadow. Spacing between cards belongs to the page (`commonStyles.screenContent`).
 */
export function Card({ style, ...rest }: ViewProps) {
  return <View {...rest} style={[styles.card, style]} />;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    paddingVertical: 18,
    paddingHorizontal: 16,
  },
});
