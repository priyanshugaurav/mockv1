import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Flame } from 'lucide-react-native';
import { ThemePalette } from '../../theme/colors';
import { getGamePalette } from './feedGameShared';

export interface DopaminePulseEvent {
  id: number;
  isCorrect: boolean;
  eloDelta: number;
  streak: number;
}

interface SparkSpec {
  angleDeg: number;
  distance: number;
  size: number;
  isDiamond: boolean;
  useGold: boolean;
  delayMs: number;
}

const SPARKS: SparkSpec[] = [
  { angleDeg: -165, distance: 66, size: 7, isDiamond: true, useGold: true, delayMs: 10 },
  { angleDeg: -135, distance: 78, size: 6, isDiamond: false, useGold: false, delayMs: 0 },
  { angleDeg: -102, distance: 86, size: 8, isDiamond: true, useGold: true, delayMs: 25 },
  { angleDeg: -72, distance: 82, size: 6.5, isDiamond: false, useGold: false, delayMs: 12 },
  { angleDeg: -40, distance: 76, size: 7.5, isDiamond: true, useGold: true, delayMs: 20 },
  { angleDeg: -12, distance: 66, size: 5.5, isDiamond: false, useGold: false, delayMs: 30 },
  { angleDeg: 18, distance: 60, size: 6, isDiamond: true, useGold: false, delayMs: 18 },
  { angleDeg: 52, distance: 56, size: 5, isDiamond: false, useGold: true, delayMs: 35 },
  { angleDeg: 128, distance: 58, size: 5.5, isDiamond: true, useGold: false, delayMs: 28 },
  { angleDeg: 160, distance: 62, size: 5.5, isDiamond: false, useGold: true, delayMs: 15 },
];

function SparkDot({
  spec,
  triggerId,
  emeraldColor,
  goldColor,
}: {
  spec: SparkSpec;
  triggerId: number;
  emeraldColor: string;
  goldColor: string;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (triggerId <= 0) return;
    progress.value = 0;
    progress.value = withDelay(
      spec.delayMs,
      withTiming(1, {
        duration: 540,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [progress, spec.delayMs, triggerId]);

  const rad = (spec.angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad) * spec.distance;
  const dy = Math.sin(rad) * spec.distance;

  const animStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const opacity =
      p === 0 ? 0 : p < 0.2 ? p / 0.2 : Math.max(0, 1 - (p - 0.2) / 0.8);
    const scale = p < 0.3 ? 0.35 + (p / 0.3) * 0.95 : 1.3 - p * 0.8;
    return {
      opacity,
      transform: [
        { translateX: dx * p },
        { translateY: dy * p },
        { rotate: spec.isDiamond ? '45deg' : '0deg' },
        { scale },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.spark,
        {
          width: spec.size,
          height: spec.size,
          borderRadius: spec.isDiamond ? 1.5 : spec.size / 2,
          backgroundColor: spec.useGold ? goldColor : emeraldColor,
        },
        animStyle,
      ]}
    />
  );
}

/**
 * Zero-layout-footprint dopamine overlay rendered once above the FEED pager:
 * - Peripheral screen-edge color pulse (emerald on win, muted crimson on miss)
 * - Radial geometric sparks + bold floating `+5` / `−2` & flame streak count
 * Takes 0px inside cards so long questions and drills never shift or clip.
 */
export const FeedDopamineOverlay = React.memo(function FeedDopamineOverlay({
  event,
  theme,
}: {
  event: DopaminePulseEvent | null;
  theme: ThemePalette;
}) {
  const palette = useMemo(() => getGamePalette(theme), [theme]);
  const isWin = event?.isCorrect ?? true;
  const triggerId = event?.id ?? 0;

  const edgeOpacity = useSharedValue(0);
  const floatOpacity = useSharedValue(0);
  const floatY = useSharedValue(10);
  const floatX = useSharedValue(0);
  const floatScale = useSharedValue(0.5);

  useEffect(() => {
    if (!event || triggerId <= 0) return;

    edgeOpacity.value = 0;
    floatOpacity.value = 0;
    floatY.value = 12;
    floatX.value = 0;
    floatScale.value = 0.55;

    if (event.isCorrect) {
      edgeOpacity.value = withSequence(
        withTiming(0.68, { duration: 100, easing: Easing.out(Easing.cubic) }),
        withTiming(0, { duration: 380, easing: Easing.inOut(Easing.cubic) })
      );

      floatOpacity.value = withSequence(
        withTiming(1, { duration: 90, easing: Easing.out(Easing.cubic) }),
        withDelay(
          260,
          withTiming(0, { duration: 320, easing: Easing.in(Easing.cubic) })
        )
      );

      floatScale.value = withSequence(
        withSpring(1.16, { damping: 9, stiffness: 360, mass: 0.65 }),
        withSpring(1, { damping: 14, stiffness: 250 })
      );

      floatY.value = withTiming(-44, {
        duration: 670,
        easing: Easing.out(Easing.cubic),
      });
    } else {
      edgeOpacity.value = withSequence(
        withTiming(0.45, { duration: 90, easing: Easing.out(Easing.cubic) }),
        withTiming(0, { duration: 300, easing: Easing.inOut(Easing.cubic) })
      );

      floatOpacity.value = withSequence(
        withTiming(1, { duration: 80 }),
        withDelay(240, withTiming(0, { duration: 280 }))
      );

      floatScale.value = withSpring(1, { damping: 14, stiffness: 300 });
      floatY.value = withTiming(-20, {
        duration: 580,
        easing: Easing.out(Easing.cubic),
      });
      floatX.value = withSequence(
        withTiming(-8, { duration: 42 }),
        withTiming(8, { duration: 48 }),
        withTiming(-4, { duration: 40 }),
        withTiming(0, { duration: 40 })
      );
    }
  }, [edgeOpacity, event, floatOpacity, floatScale, floatX, floatY, triggerId]);

  const edgeStyle = useAnimatedStyle(() => ({
    opacity: edgeOpacity.value,
  }));

  const heroStyle = useAnimatedStyle(() => ({
    opacity: floatOpacity.value,
    transform: [
      { translateX: floatX.value },
      { translateY: floatY.value },
      { scale: floatScale.value },
    ],
  }));

  if (!event || triggerId <= 0) return null;

  const accent = isWin ? palette.emerald : palette.error;
  const goldColor = theme.isDark ? '#F0B44A' : '#C98212';

  return (
    <View style={[StyleSheet.absoluteFill, styles.root]} pointerEvents="none">
      {/* Subtle Peripheral Edge Pulse */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          styles.edgeFrame,
          { borderColor: accent },
          edgeStyle,
        ]}
      />

      {/* Centered Zero-Box Spark Burst + Bold Delta */}
      <View style={styles.centerHost}>
        {isWin ? (
          <View style={styles.sparksOrigin}>
            {SPARKS.map((spec, idx) => (
              <SparkDot
                key={`sp-${idx}`}
                spec={spec}
                triggerId={triggerId}
                emeraldColor={accent}
                goldColor={goldColor}
              />
            ))}
          </View>
        ) : null}

        <Animated.View style={[styles.deltaStack, heroStyle]}>
          <Text
            style={[
              styles.heroDelta,
              {
                color: accent,
                textShadowColor: theme.isDark
                  ? 'rgba(0, 0, 0, 0.72)'
                  : 'rgba(255, 255, 255, 0.85)',
              },
            ]}
          >
            {isWin ? `+${event.eloDelta}` : `${event.eloDelta}`}
          </Text>

          {isWin && event.streak >= 2 ? (
            <View style={styles.streakRow}>
              <Flame size={15} color={goldColor} fill={goldColor} />
              <Text style={[styles.streakLabel, { color: goldColor }]}>
                {event.streak} in a row
              </Text>
            </View>
          ) : null}
        </Animated.View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    zIndex: 60,
  },
  edgeFrame: {
    borderWidth: 2.5,
  },
  centerHost: {
    position: 'absolute',
    top: '39%',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparksOrigin: {
    position: 'absolute',
    width: 1,
    height: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spark: {
    position: 'absolute',
  },
  deltaStack: {
    alignItems: 'center',
    gap: 2,
  },
  heroDelta: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 48,
    lineHeight: 52,
    letterSpacing: -1.6,
    fontVariant: ['tabular-nums'],
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 14,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  streakLabel: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    letterSpacing: 0.2,
    fontVariant: ['tabular-nums'],
  },
});
