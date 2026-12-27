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
  data: FeedCelebrationData | null;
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
 * Persistent pre-warmed Knight celebration rendered ONCE above FlatList:
 * - Keeps knight.png decoded in GPU memory forever (0ms image decode hitch!)
 * - Single shared Reanimated timeline for all 10 sparks + unboxed hero Knight
 */
export const FeedKnightCelebration = React.memo(function FeedKnightCelebration({
  data,
  theme,
  scrimColor,
  badgeTop,
  onLanded,
}: FeedKnightCelebrationProps) {
  const palette = useMemo(() => getGamePalette(theme), [theme]);
  const isWin = data?.correct ?? true;
  const activeKey = data?.key ?? null;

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
    if (!data || !activeKey) {
      scrimOpacity.value = 0;
      heroOpacity.value = 0;
      glowOpacity.value = 0;
      burst.value = 0;
      return;
    }

    let active = true;
    const snappy = Easing.bezier(0.22, 1, 0.36, 1);

    // Reset synchronously on UI thread before kicking off timeline
    scrimOpacity.value = 0;
    heroOpacity.value = 0;
    heroY.value = 18;
    heroScale.value = 0.78;
    knightTilt.value = 0;
    eloScale.value = 0.74;
    eloOpacity.value = 0;
    glowScale.value = 0.72;
    glowOpacity.value = 0;
    burst.value = 0;

    scrimOpacity.value = withTiming(1, { duration: 145, easing: snappy });
    heroOpacity.value = withTiming(1, { duration: 125, easing: snappy });
    heroY.value = withTiming(0, { duration: 185, easing: snappy });
    heroScale.value = withSequence(
      withTiming(1.06, { duration: 130, easing: snappy }),
      withTiming(1, { duration: 90, easing: Easing.out(Easing.cubic) })
    );

    glowOpacity.value = withSequence(
      withTiming(data.correct ? 0.24 : 0.18, { duration: 145, easing: snappy }),
      withTiming(data.correct ? 0.12 : 0.08, { duration: 480, easing: Easing.out(Easing.quad) })
    );
    glowScale.value = withSequence(
      withTiming(1.16, { duration: 210, easing: snappy }),
      withTiming(1, { duration: 340, easing: Easing.out(Easing.cubic) })
    );

    eloOpacity.value = withTiming(1, { duration: 150, easing: snappy });
    eloScale.value = withSequence(
      withTiming(1.12, { duration: 140, easing: snappy }),
      withTiming(1, { duration: 85, easing: Easing.out(Easing.cubic) })
    );

    if (data.correct) {
      burst.value = withTiming(1, {
        duration: 560,
        easing: Easing.out(Easing.cubic),
      });
    } else {
      knightTilt.value = withSequence(
        withTiming(-7, { duration: 44 }),
        withTiming(6, { duration: 48 }),
        withTiming(-3, { duration: 40 }),
        withTiming(0, { duration: 40 })
      );
    }

    const holdMs = 800;
    const exitMs = 185;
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
    activeKey,
    burst,
    data,
    eloOpacity,
    eloScale,
    glowOpacity,
    glowScale,
    heroOpacity,
    heroScale,
    heroY,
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
  const tagIdx = data ? Math.abs(Math.round(data.seconds * 10)) % 3 : 0;
  const tagText = isWin ? WIN_TAGS[tagIdx] : MISS_TAGS[tagIdx];

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.root]}
      pointerEvents="none"
      accessibilityElementsHidden={!data}
      importantForAccessibility={data ? 'yes' : 'no-hide-descendants'}
    >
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
          {/* Ambient Soft Radial Glow Disc */}
          <Animated.View
            style={[
              styles.ambientGlow,
              { backgroundColor: accent },
              glowStyle,
            ]}
          />

          {/* 10 Geometric Spark Motes (single shared timeline) */}
          <View style={[styles.sparksOrigin, !isWin && styles.hidden]}>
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

          {/* Pre-decoded Free-Standing Full-Resolution Knight */}
          <Animated.View style={[styles.knightWrap, knightMotionStyle]}>
            <CharacterMascot
              size={118}
              mood={!data ? 'idle' : isWin ? 'correct' : 'wrong'}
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
                {data ? (isWin ? `+${data.eloDelta}` : `${data.eloDelta}`) : '+5'}
              </Text>
              <Text style={[styles.eloUnit, { color: theme.textSecondary }]}>
                ELO
              </Text>
            </View>

            {data ? (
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
            ) : null}
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    zIndex: 55,
  },
  scrim: {
    zIndex: 1,
  },
  stage: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 2,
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
  hidden: {
    opacity: 0,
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
