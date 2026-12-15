import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { colors, palette, radius } from '@/styles/common';
import { Text } from './Text';

/** What the drone carries. */
export type DronePayload = 'parcel' | 'mail' | 'lock' | 'key' | 'none';

function Payload({ kind }: { kind: DronePayload }) {
  switch (kind) {
    case 'parcel':
      return (
        <>
          <Rect x={-32} y={58} width={64} height={48} rx={10} fill={palette.parcel} />
          <Rect x={-5} y={58} width={10} height={48} fill={palette.parcelDark} />
          <Rect x={-22} y={84} width={14} height={10} rx={2} fill={palette.white} fillOpacity={0.9} />
        </>
      );
    case 'mail':
      return (
        <>
          <Rect x={-38} y={58} width={76} height={52} rx={9} fill={palette.parcel} />
          <Path
            d="M-31 67L0 89L31 67"
            fill="none"
            stroke={palette.parcelDark}
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );
    case 'lock':
      return (
        <>
          <Path d="M-12 74v-6a12 12 0 0 1 24 0v6" fill="none" stroke={palette.ink} strokeWidth={6} strokeLinecap="round" />
          <Rect x={-27} y={72} width={54} height={42} rx={11} fill={palette.parcel} />
          <Circle cx={0} cy={89} r={5.5} fill={palette.ink} />
          <Rect x={-2.5} y={90} width={5} height={12} rx={2.5} fill={palette.ink} />
        </>
      );
    case 'key':
      return (
        <>
          <Path d="M-18 58v12M18 58v8" stroke={palette.ink} strokeWidth={3} strokeLinecap="round" />
          <Circle cx={-22} cy={86} r={13} fill="none" stroke={palette.parcel} strokeWidth={9} />
          <Rect x={-10} y={81.5} width={52} height={9} rx={4.5} fill={palette.parcel} />
          <Rect x={20} y={88} width={8} height={13} rx={2.5} fill={palette.parcel} />
          <Rect x={31} y={88} width={8} height={9} rx={2.5} fill={palette.parcel} />
        </>
      );
    default:
      return null;
  }
}

export type DroneGroupProps = {
  /** Where the middle of the drone's rotor line goes, in the coordinates of the enclosing `Svg`. */
  x?: number;
  y?: number;
  scale?: number;
  payload?: DronePayload;
  /** Extra shapes in the drone's own coordinates (a badge on the payload). */
  children?: ReactNode;
};

/**
 * The Drovery drone as an SVG group, for composing into a larger `Svg` scene.
 * Unscaled it spans x -92…92 and y -7…114 around its origin.
 */
export function DroneGroup({ x = 0, y = 0, scale = 1, payload = 'parcel', children }: DroneGroupProps) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Ellipse cx={-58} cy={-2} rx={34} ry={5} fill={palette.green} fillOpacity={0.28} />
      <Ellipse cx={58} cy={-2} rx={34} ry={5} fill={palette.green} fillOpacity={0.28} />
      <Rect x={-61} y={-2} width={6} height={16} rx={3} fill={palette.ink} />
      <Rect x={55} y={-2} width={6} height={16} rx={3} fill={palette.ink} />
      <Rect x={-70} y={12} width={140} height={10} rx={5} fill={palette.ink} />
      <Rect x={-34} y={4} width={68} height={40} rx={16} fill={palette.green} />
      <Circle cx={0} cy={24} r={9} fill={palette.white} />
      <Circle cx={0} cy={24} r={4} fill={palette.ink} />
      <Path d="M-18 44v14M18 44v14" stroke={palette.ink} strokeWidth={3} strokeLinecap="round" />
      <Payload kind={payload} />
      {children}
    </G>
  );
}

export type DroneArtProps = {
  /** Width in dp; the height follows at 8:5. */
  width?: number;
  payload?: DronePayload;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** The drone illustration on its own. Decoration: screen readers skip it. */
export function DroneArt({ width = 160, payload = 'parcel', style, testID }: DroneArtProps) {
  const height = (width * 5) / 8;
  return (
    <View
      testID={testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height }, style]}
    >
      <Svg width={width} height={height} viewBox="-100 -10 200 125">
        <DroneGroup payload={payload} />
      </Svg>
    </View>
  );
}

/** The four-rotor line icon. Fits anywhere an icon function is accepted: `icon={DroneIcon}`. */
export function DroneIcon({ size = 24, color = colors.text.primary }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M8 8l8 8M16 8l-8 8" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={6} cy={6} r={3} stroke={color} strokeWidth={1.9} />
      <Circle cx={18} cy={6} r={3} stroke={color} strokeWidth={1.9} />
      <Circle cx={6} cy={18} r={3} stroke={color} strokeWidth={1.9} />
      <Circle cx={18} cy={18} r={3} stroke={color} strokeWidth={1.9} />
      <Rect x={9.6} y={9.6} width={4.8} height={4.8} rx={1.3} fill={color} stroke={color} strokeWidth={1.9} />
    </Svg>
  );
}

/** The round green drone mark with the word "Drovery" beside it. */
export function BrandMark({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="Drovery" style={[styles.brand, style]}>
      <View style={styles.brandBadge}>
        <DroneIcon size={22} color={colors.white} />
      </View>
      <Text style={styles.brandName}>Drovery</Text>
    </View>
  );
}

// The scenes are drawn on the 390 dp wide frame of the design. `slice` keeps them
// at that scale on a narrower phone (trimming the edges evenly) and enlarges them
// on a wider one, so the panel can keep a fixed height on every width.
const FRAME_WIDTH = 390;

export type AuthHeroProps = {
  payload?: DronePayload;
  /** compact: sun and two clouds. login: the taller opening scene with a flight path. */
  scene?: 'compact' | 'login';
  /** Panel height below the status bar. Defaults to 224 (compact) or 288 (login). */
  height?: number;
  /** Drone position and scale on the 390 dp frame. */
  drone?: { x: number; y: number; scale: number };
  /** A round green check on the payload: "done". */
  badge?: boolean;
  /** Show the Drovery mark at the top left. */
  brand?: boolean;
  /** With it, a round white back button appears at the top left. */
  onBack?: () => void;
  backLabel?: string;
  testID?: string;
};

/**
 * The mint illustrated panel that opens the account screens (log in, sign up,
 * verify email, password recovery). It owns the top safe-area inset: the mint runs
 * up behind the status bar and everything inside starts below it.
 */
export function AuthHero({
  payload = 'parcel',
  scene = 'compact',
  height,
  drone,
  badge = false,
  brand = false,
  onBack,
  backLabel = 'Go back',
  testID,
}: AuthHeroProps) {
  const insets = useSafeAreaInsets();
  const isLogin = scene === 'login';
  const h = height ?? (isLogin ? 288 : 224);
  const at = drone ?? (isLogin ? { x: 212, y: 108, scale: 1 } : { x: 195, y: 62, scale: 0.92 });

  return (
    <View testID={testID} style={[styles.hero, { height: h + insets.top }]}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.scene, { top: insets.top, height: h }]}
      >
        <Svg width="100%" height={h} viewBox={`0 0 ${FRAME_WIDTH} ${h}`} preserveAspectRatio="xMidYMin slice">
          {isLogin ? (
            <>
              <Circle cx={322} cy={80} r={44} fill={palette.white} fillOpacity={0.7} />
              <Rect x={-24} y={190} width={150} height={34} rx={17} fill={palette.white} fillOpacity={0.8} />
              <Rect x={34} y={168} width={92} height={34} rx={17} fill={palette.white} fillOpacity={0.8} />
              <Rect x={282} y={218} width={140} height={30} rx={15} fill={palette.white} fillOpacity={0.8} />
              <Path
                d="M22 278C84 264 130 236 166 194"
                fill="none"
                stroke={palette.greenGraphic}
                strokeWidth={3}
                strokeLinecap="round"
                strokeDasharray="1 9"
              />
            </>
          ) : (
            <>
              <Circle cx={318} cy={64} r={36} fill={palette.white} fillOpacity={0.7} />
              <Rect x={-24} y={h - 78} width={150} height={30} rx={15} fill={palette.white} fillOpacity={0.8} />
              <Rect x={270} y={h - 52} width={150} height={28} rx={14} fill={palette.white} fillOpacity={0.8} />
            </>
          )}
          <DroneGroup x={at.x} y={at.y} scale={at.scale} payload={payload}>
            {badge ? (
              <>
                <Circle cx={38} cy={58} r={17} fill={palette.green} stroke={palette.mint} strokeWidth={4} />
                <Path
                  d="M30 58l6 6 11-12"
                  fill="none"
                  stroke={palette.white}
                  strokeWidth={4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            ) : null}
          </DroneGroup>
        </Svg>
      </View>
      {brand ? <BrandMark style={[styles.brandInHero, { top: 20 + insets.top }]} /> : null}
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          onPress={onBack}
          style={[styles.back, { top: 16 + insets.top }]}
        >
          <Ionicons name="arrow-back" size={22} color={colors.text.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    flexShrink: 0,
    overflow: 'hidden',
    backgroundColor: colors.mint,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  scene: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  back: {
    position: 'absolute',
    left: 16,
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandInHero: {
    position: 'absolute',
    left: 24,
  },
  brandBadge: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary.DEFAULT,
  },
  brandName: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    letterSpacing: -0.22,
    color: colors.text.primary,
  },
});
