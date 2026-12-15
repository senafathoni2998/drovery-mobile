import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { palette } from '@/styles/common';

export type DottedLineProps = {
  /** Diameter of a dot, and the width of the line. */
  thickness?: number;
  /** Clear space between two dots. */
  gap?: number;
  color?: string;
  /** Spacing, or a fixed `height` with `flexGrow: 0`. The width always follows `thickness`. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * The vertical dotted line that joins the pickup to the drop-off of a route. Put it
 * in the column between the two markers: it fills the height that column leaves.
 *
 * It is drawn as a dashed stroke instead of a dotted border, because a dotted border
 * on one side only is not drawn the same way on Android, iOS and the web. It is
 * decoration, so screen readers skip it.
 */
export function DottedLine({ thickness = 2, gap = 2, color = palette.connector, style, testID }: DottedLineProps) {
  const middle = thickness / 2;
  return (
    <View
      testID={testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.line, style, { width: thickness }]}
    >
      <Svg width={thickness} height="100%" style={StyleSheet.absoluteFill}>
        <Line
          x1={middle}
          y1={middle}
          x2={middle}
          y2="100%"
          stroke={color}
          strokeWidth={thickness}
          strokeLinecap="round"
          // A short dash with round caps is a dot; the caps reach `thickness` into the gap.
          strokeDasharray={[thickness / 4, gap + thickness]}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    flexGrow: 1,
    flexShrink: 0,
    minHeight: 2,
    // The drawing must end at the marker below it on every platform.
    overflow: 'hidden',
  },
});
