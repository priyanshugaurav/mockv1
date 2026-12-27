import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Flame } from 'lucide-react-native';
import { CharacterMascot } from '../CharacterMascot';
import { ThemePalette } from '../../theme/colors';
import { getGamePalette } from './feedGameShared';

export interface FeedCelebrationData {
  key: string;
  correct: boolean;
  eloDelta: number;
  seconds: number;
  streak: number;
}

interface FeedKnightCelebrationProps {
  data: FeedCelebrationData;
  theme: ThemePalette;
  scrimColor: string;
  badgeTop: number;
  onLanded: () => void;
}

interface SparkSpec {
  dx: number;
  dy: number;
  size: number;
  isDiamond: boolean;
  gold: boolean;
}

// Precomputed 10-point radial crown around the unboxed Knight (zero trig at runtime)
const SPARKS: SparkSpec[] = [
  { dx: -92, dy: -62, size: 7, isDiamond: true, gold: true },
  { dx: -64, dy: -98, size: 6, isDiamond: false, gold: false },
  { dx: -18, dy: -112, size: 8, isDiamond: true, gold: true },
  { dx: 28, dy: -108, size: 6, isDiamond: false, gold: false },
  { dx: 74, dy: -92, size: 7.5, isDiamond: true, gold: true },
  { dx: 98, dy: -46, size: 5.5, isDiamond: false, gold: false },
  { dx: 90, dy: 12, size: 6, isDiamond: true, gold: true },
  { dx: -96, dy: -12, size: 5.5, isDiamond: false, gold: false },
  { dx: -78, dy: 34, size: 6, isDiamond: true, gold: false },
  { dx: 54, dy: -68, size: 4.5, isDiamond: false, gold: true },
];

const WIN_TAGS = ['SHARP', 'CLEAN', 'NAILED IT'];
const MISS_TAGS = ['TOUGH ONE', 'SHAKE IT OFF', 'NEXT TIME'];

function SingleTimelineSpark({
  spec,
  burst,
  emeraldColor,
  goldColor,
}: {
  spec: SparkSpec;
  burst: SharedValue<number>;
  emeraldColor: string;
  goldColor: string;
}) {
  const style = useAnimatedStyle(() => {
    const p = burst.value;
    const opacity =
      p === 0 ? 0 : p < 0.22 ? p / 0.22 : Math.max(0, 1 - (p - 0.22) / 0.78);
    const scale = p < 0.3 ? 0.35 + (p / 0.3) * 0.95 : 1.3 - p * 0.75;
    return {
      opacity,
      transform: [
        { translateX: spec.dx * p },
        { translateY: spec.dy * p },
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
          backgroundColor: spec.gold ? goldColor : emeraldColor,
        },
        style,
      ]}
    />
  );
}

/**
 * Unboxed cinematic Knight celebration on a single UI-thread Reanimated timeline:
 * - No bulky circle border or SVG rasterization
 * - Soft ambient glow + 10 radial sparks driven by ONE shared value
 * - Oversized typographic `+5` / `−2` ELO payoff beneath the free-standing Knight
 */
export const FeedKnightCelebration = React.memo(function FeedKnightCelebration({
  data,
  theme,
  scrimColor,
  badgeTop,
  onLanded,
}: FeedKnightCelebrationProps) {
  const palette = useMemo(() => getGamePalette(theme), [theme]);
  const isWin = data.correct;

  const scrimOpacity = useSharedValue(0);
  const heroOpacity = useSharedValue(0);
  const heroY = useSharedValue(22);
  const heroScale = useSharedValue(0.76);
  const knightTilt = useSharedValue(0);
  const eloScale = useSharedValue(0.72);
  const eloOpacity = useSharedValue(0);
  const glowScale = useSharedValue(0.7);
  const glowOpacity = useSharedValue(0);
  const burst = useSharedValue(0);

  useEffect(() => {
    let active = true;
    const snappy = Easing.bezier(0.22, 1, 0.36, 1);

    // 1. Scrim + free-standing Knight pop in cleanly
    scrimOpacity.value = withTiming(1, { duration: 150, easing: snappy });
    heroOpacity.value = withTiming(1, { duration: 130, easing: snappy });
    heroY.value = withTiming(0, { duration: 190, easing: snappy });
    heroScale.value = withSequence(
      withTiming(1.06, { duration: 135, easing: snappy }),
      withTiming(1, { duration: 95, easing: Easing.out(Easing.cubic) })
    );

    // Soft ambient backdrop glow
    glowOpacity.value = withSequence(
      withTiming(isWin ? 0.24 : 0.18, { duration: 150, easing: snappy }),
      withTiming(isWin ? 0.12 : 0.08, { duration: 500, easing: Easing.out(Easing.quad) })
    );
    glowScale.value = withSequence(
      withTiming(1.16, { duration: 220, easing: snappy }),
      withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) })
    );

    // 2. Hero `+5` / `−2` punches right behind Knight entry
    eloOpacity.value = withTiming(1, { duration: 160, easing: snappy });
    eloScale.value = withSequence(
      withTiming(1.12, { duration: 145, easing: snappy }),
      withTiming(1, { duration: 90, easing: Easing.out(Easing.cubic) })
    );

    if (isWin) {
      burst.value = withTiming(1, {
        duration: 580,
        easing: Easing.out(Easing.cubic),
      });
    } else {
      knightTilt.value = withSequence(
        withTiming(-7, { duration: 48 }),
        withTiming(6, { duration: 52 }),
        withTiming(-3, { duration: 44 }),
        withTiming(0, { duration: 44 })
      );
    }

    // 3. Calm hold, then crisp upward dissolve in place
    const holdMs = 820;
    const exitMs = 190;
    const exitCurve = Easing.in(Easing.cubic);

    const exitTimer = setTimeout(() => {
      if (!active) return;
      scrimOpacity.value = withTiming(0, { duration: exitMs, easing: exitCurve });
      heroOpacity.value = withTiming(0, { duration: exitMs, easing: exitCurve });
      heroY.value = withTiming(-14, { duration: exitMs, easing: exitCurve });
      heroScale.value = withTiming(1.04, { duration: exitMs, easing: exitCurve });
    }, holdMs);

    const doneTimer = setTimeout(() => {
      if (active) onLanded();
    }, holdMs + exitMs + 16);

    return () => {
      active = false;
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [
    burst,
    eloOpacity,
    eloScale,
    glowOpacity,
    glowScale,
    heroOpacity,
    heroScale,
    heroY,
    isWin,
    knightTilt,
    onLanded,
    scrimOpacity,
  ]);

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: scrimOpacity.value,
  }));

  const heroStyle = useAnimatedStyle(() => ({
    opacity: heroOpacity.value,
    transform: [
      { translateY: heroY.value },
      { scale: heroScale.value },
    ],
  }));

  const knightMotionStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${knightTilt.value}deg` }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ scale: glowScale.value }],
  }));

  const eloStyle = useAnimatedStyle(() => ({
    opacity: eloOpacity.value,
    transform: [{ scale: eloScale.value }],
  }));

  const accent = isWin ? palette.emerald : palette.error;
  const goldColor = theme.isDark ? '#F0B44A' : '#C98212';
  const tagIdx = Math.abs(Math.round(data.seconds * 10)) % 3;
  const tagText = isWin ? WIN_TAGS[tagIdx] : MISS_TAGS[tagIdx];

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Rich Matte Focus Scrim */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          styles.scrim,
          { backgroundColor: scrimColor },
          scrimStyle,
        ]}
      />

      <View style={[styles.stage, { top: Math.max(24, badgeTop - 24) }]}>
        <Animated.View style={[styles.heroCluster, heroStyle]}>
          {/* Ambient Soft Radial Glow Disc (unbordered) */}
          <Animated.View
            style={[
              styles.ambientGlow,
              { backgroundColor: accent },
              glowStyle,
            ]}
          />

          {/* 10 Geometric Spark Motes (single shared timeline) */}
          {isWin ? (
            <View style={styles.sparksOrigin}>
              {SPARKS.map((spec, idx) => (
                <SingleTimelineSpark
                  key={`sp-${idx}`}
                  spec={spec}
                  burst={burst}
                  emeraldColor={accent}
                  goldColor={goldColor}
                />
              ))}
            </View>
          ) : null}

          {/* Free-Standing Full-Resolution Knight */}
          <Animated.View style={[styles.knightWrap, knightMotionStyle]}>
            <CharacterMascot
              size={118}
              mood={isWin ? 'correct' : 'wrong'}
            />
          </Animated.View>

          {/* Bold Editorial Typography Payoff */}
          <Animated.View style={[styles.payoffStack, eloStyle]}>
            <View style={styles.eloLine}>
              <Text
                style={[
                  styles.heroDelta,
                  {
                    color: accent,
                    textShadowColor: theme.isDark
                      ? 'rgba(0, 0, 0, 0.55)'
                      : 'rgba(255, 255, 255, 0.7)',
                  },
                ]}
              >
                {isWin ? `+${data.eloDelta}` : `${data.eloDelta}`}
              </Text>
              <Text style={[styles.eloUnit, { color: theme.textSecondary }]}>
                ELO
              </Text>
            </View>

            <View style={styles.metaLine}>
              <Text style={[styles.praiseTag, { color: theme.textPrimary }]}>
                {tagText}
              </Text>

              {isWin && data.streak >= 2 ? (
                <>
                  <Text style={[styles.sepDot, { color: theme.textMuted }]}>
                    ·
                  </Text>
                  <View style={styles.streakInline}>
                    <Flame size={12} color={goldColor} fill={goldColor} />
                    <Text style={[styles.streakNum, { color: goldColor }]}>
                      {data.streak}
                    </Text>
                  </View>
                </>
              ) : null}

              <Text style={[styles.sepDot, { color: theme.textMuted }]}>·</Text>
              <Text style={[styles.timeText, { color: theme.textSecondary }]}>
                {data.seconds.toFixed(1)}s
              </Text>
            </View>
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  scrim: {
    zIndex: 25,
  },
  stage: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 35,
  },
  heroCluster: {
    width: 240,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  ambientGlow: {
    position: 'absolute',
    top: 6,
    width: 156,
    height: 156,
    borderRadius: 78,
  },
  sparksOrigin: {
    position: 'absolute',
    top: 90,
    width: 1,
    height: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spark: {
    position: 'absolute',
  },
  knightWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  payoffStack: {
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  eloLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  heroDelta: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 54,
    lineHeight: 58,
    letterSpacing: -2.0,
    fontVariant: ['tabular-nums'],
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 16,
  },
  eloUnit: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11.5,
    letterSpacing: 2.2,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  praiseTag: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: 1.4,
  },
  sepDot: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  streakInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
  },
  streakNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  timeText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
});
