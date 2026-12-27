import React, { useEffect, useMemo, useState } from 'react';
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
import Svg, { Circle } from 'react-native-svg';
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
  targetOffset: { dx: number; dy: number };
  onCollapseStart: () => void;
  onLanded: () => void;
}

const CREST_SIZE = 208;
const STROKE = 3.5;
const RADIUS = (CREST_SIZE - STROKE - 4) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface SparkSpec {
  angleDeg: number;
  distance: number;
  size: number;
  isDiamond: boolean;
  useGold: boolean;
  delayMs: number;
}

const SPARKS: SparkSpec[] = [
  { angleDeg: -162, distance: 122, size: 7, isDiamond: true, useGold: true, delayMs: 25 },
  { angleDeg: -128, distance: 132, size: 6, isDiamond: false, useGold: false, delayMs: 0 },
  { angleDeg: -96, distance: 138, size: 8, isDiamond: true, useGold: true, delayMs: 40 },
  { angleDeg: -62, distance: 134, size: 6, isDiamond: false, useGold: false, delayMs: 15 },
  { angleDeg: -26, distance: 128, size: 7, isDiamond: true, useGold: true, delayMs: 30 },
  { angleDeg: 14, distance: 122, size: 5.5, isDiamond: false, useGold: false, delayMs: 20 },
  { angleDeg: 148, distance: 124, size: 6, isDiamond: true, useGold: false, delayMs: 35 },
  { angleDeg: 184, distance: 120, size: 5.5, isDiamond: false, useGold: true, delayMs: 12 },
];

function CrestSpark({
  spec,
  emeraldColor,
  goldColor,
}: {
  spec: SparkSpec;
  emeraldColor: string;
  goldColor: string;
}) {
  const p = useSharedValue(0);

  useEffect(() => {
    p.value = withDelay(
      spec.delayMs,
      withTiming(1, {
        duration: 560,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [p, spec.delayMs]);

  const rad = (spec.angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad) * spec.distance;
  const dy = Math.sin(rad) * spec.distance;

  const animStyle = useAnimatedStyle(() => {
    const opacity =
      p.value < 0.2 ? p.value / 0.2 : Math.max(0, 1 - (p.value - 0.2) / 0.8);
    const scale =
      p.value < 0.3 ? 0.3 + (p.value / 0.3) * 0.9 : 1.2 - p.value * 0.7;
    return {
      opacity,
      transform: [
        { translateX: dx * p.value },
        { translateY: dy * p.value },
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
 * Refined Knight crest celebration shown over a soft spotlight dim scrim.
 * Bursts radial sparks, counts up `+5` (or shakes `−2`), holds briefly,
 * then flies directly into the question's `#id` ELO badge slot.
 */
export const FeedKnightCelebration = React.memo(function FeedKnightCelebration({
  data,
  theme,
  targetOffset,
  onCollapseStart,
  onLanded,
}: FeedKnightCelebrationProps) {
  const palette = useMemo(() => getGamePalette(theme), [theme]);
  const isWin = data.correct;

  const entryScale = useSharedValue(0.45);
  const entryOpacity = useSharedValue(0);
  const entryY = useSharedValue(22);
  const shakeX = useSharedValue(0);
  const flyX = useSharedValue(0);
  const flyY = useSharedValue(0);
  const flyScale = useSharedValue(1);
  const flyOpacity = useSharedValue(1);
  const haloProgress = useSharedValue(0);
  const numScale = useSharedValue(1);
  const [shownElo, setShownElo] = useState(isWin ? 0 : data.eloDelta);

  useEffect(() => {
    let active = true;

    entryOpacity.value = withTiming(1, {
      duration: 160,
      easing: Easing.out(Easing.cubic),
    });
    entryScale.value = withSpring(1, { damping: 14, stiffness: 230 });
    entryY.value = withSpring(0, { damping: 15, stiffness: 220 });
    haloProgress.value = withTiming(1, {
      duration: 680,
      easing: Easing.out(Easing.cubic),
    });

    if (!isWin) {
      shakeX.value = withSequence(
        withTiming(-7, { duration: 48 }),
        withTiming(7, { duration: 52 }),
        withTiming(-4, { duration: 44 }),
        withTiming(0, { duration: 44 })
      );
    }

    let countTimer: ReturnType<typeof setInterval> | null = null;
    if (isWin && data.eloDelta > 0) {
      let step = 0;
      countTimer = setInterval(() => {
        if (!active) return;
        step += 1;
        setShownElo(step);
        numScale.value = withSequence(
          withTiming(1.16, { duration: 45 }),
          withSpring(1, { damping: 12, stiffness: 310 })
        );
        if (step >= data.eloDelta && countTimer) {
          clearInterval(countTimer);
          countTimer = null;
        }
      }, 72);
    }

    const holdTimer = setTimeout(() => {
      if (!active) return;
      onCollapseStart();

      flyScale.value = withSequence(
        withTiming(1.06, { duration: 85, easing: Easing.out(Easing.cubic) }),
        withTiming(0.14, { duration: 360, easing: Easing.bezier(0.4, 0, 0.2, 1) })
      );
      flyX.value = withDelay(
        85,
        withTiming(targetOffset.dx, {
          duration: 360,
          easing: Easing.bezier(0.4, 0, 0.2, 1),
        })
      );
      flyY.value = withDelay(
        85,
        withTiming(targetOffset.dy, {
          duration: 360,
          easing: Easing.bezier(0.4, 0, 0.2, 1),
        })
      );
      flyOpacity.value = withDelay(
        260,
        withTiming(0, { duration: 190, easing: Easing.in(Easing.cubic) })
      );
    }, 1150);

    const doneTimer = setTimeout(() => {
      if (active) onLanded();
    }, 1620);

    return () => {
      active = false;
      clearTimeout(holdTimer);
      clearTimeout(doneTimer);
      if (countTimer) clearInterval(countTimer);
    };
  }, [
    data.eloDelta,
    entryOpacity,
    entryScale,
    entryY,
    flyOpacity,
    flyScale,
    flyX,
    flyY,
    haloProgress,
    isWin,
    numScale,
    onCollapseStart,
    onLanded,
    shakeX,
    targetOffset.dx,
    targetOffset.dy,
  ]);

  const wrapperStyle = useAnimatedStyle(() => ({
    opacity: entryOpacity.value * flyOpacity.value,
    transform: [
      { translateX: shakeX.value + flyX.value },
      { translateY: entryY.value + flyY.value },
      { scale: entryScale.value * flyScale.value },
    ],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity:
      haloProgress.value < 0.24
        ? (haloProgress.value / 0.24) * 0.45
        : Math.max(0, 0.45 * (1 - (haloProgress.value - 0.24) / 0.76)),
    transform: [{ scale: 0.88 + haloProgress.value * 0.46 }],
  }));

  const numStyle = useAnimatedStyle(() => ({
    transform: [{ scale: numScale.value }],
  }));

  const accent = isWin ? palette.emerald : palette.error;
  const goldColor = theme.isDark ? '#F0B44A' : '#C98212';
  const arcFraction = isWin ? Math.min(0.92, 0.62 + data.streak * 0.08) : 0.24;

  return (
    <Animated.View pointerEvents="none" style={[styles.wrapper, wrapperStyle]}>
      {/* Concentric burst halo */}
      <Animated.View
        style={[styles.haloRing, { borderColor: accent }, haloStyle]}
      />

      {/* Radial geometric sparks on correct */}
      {isWin
        ? SPARKS.map((spec, idx) => (
            <CrestSpark
              key={`cs-${idx}`}
              spec={spec}
              emeraldColor={accent}
              goldColor={goldColor}
            />
          ))
        : null}

      {/* Minimal Heraldic Crest */}
      <View
        style={[
          styles.crest,
          {
            backgroundColor: theme.isDark ? '#141418' : '#FAF8F4',
            borderColor: theme.border,
          },
        ]}
      >
        <View
          style={[
            styles.innerHairline,
            { borderColor: palette.divider },
          ]}
        />

        <Svg width={CREST_SIZE} height={CREST_SIZE} style={styles.ringSvg}>
          <Circle
            cx={CREST_SIZE / 2}
            cy={CREST_SIZE / 2}
            r={RADIUS}
            stroke={palette.divider}
            strokeWidth={STROKE}
            fill="none"
          />
          <Circle
            cx={CREST_SIZE / 2}
            cy={CREST_SIZE / 2}
            r={RADIUS}
            stroke={accent}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${CIRCUMFERENCE * arcFraction} ${CIRCUMFERENCE * (1 - arcFraction)}`}
            transform={`rotate(-90 ${CREST_SIZE / 2} ${CREST_SIZE / 2})`}
            fill="none"
          />
        </Svg>

        <View style={styles.innerStack}>
          <CharacterMascot
            size={84}
            mood={isWin ? 'correct' : 'wrong'}
          />

          <Animated.View style={[styles.eloRow, numStyle]}>
            <Text style={[styles.eloNum, { color: accent }]}>
              {isWin ? `+${shownElo}` : `${data.eloDelta}`}
            </Text>
            <Text style={[styles.eloTag, { color: theme.textSecondary }]}>
              ELO
            </Text>
          </Animated.View>

          <View style={styles.captionRow}>
            {isWin && data.streak >= 2 ? (
              <>
                <Flame size={11.5} color={goldColor} fill={goldColor} />
                <Text style={[styles.captionStreak, { color: goldColor }]}>
                  {data.streak}
                </Text>
                <Text style={[styles.captionDot, { color: theme.textMuted }]}>
                  ·
                </Text>
              </>
            ) : null}
            <Text style={[styles.captionText, { color: theme.textSecondary }]}>
              {data.seconds.toFixed(1)}s
            </Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    width: CREST_SIZE,
    height: CREST_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloRing: {
    position: 'absolute',
    width: CREST_SIZE,
    height: CREST_SIZE,
    borderRadius: CREST_SIZE / 2,
    borderWidth: 1.5,
  },
  spark: {
    position: 'absolute',
  },
  crest: {
    width: CREST_SIZE,
    height: CREST_SIZE,
    borderRadius: CREST_SIZE / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.34,
    shadowRadius: 28,
    elevation: 12,
  },
  innerHairline: {
    position: 'absolute',
    width: CREST_SIZE - 20,
    height: CREST_SIZE - 20,
    borderRadius: (CREST_SIZE - 20) / 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  ringSvg: {
    position: 'absolute',
    width: CREST_SIZE,
    height: CREST_SIZE,
  },
  innerStack: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -4,
  },
  eloRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginTop: -2,
  },
  eloNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 38,
    lineHeight: 42,
    letterSpacing: -1.3,
    fontVariant: ['tabular-nums'],
  },
  eloTag: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.3,
  },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 1,
  },
  captionStreak: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  captionDot: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
  },
  captionText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
});
