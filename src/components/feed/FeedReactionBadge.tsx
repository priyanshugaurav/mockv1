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
import { Flame } from 'lucide-react-native';
import { CharacterMascot } from '../CharacterMascot';
import { ThemePalette } from '../../theme/colors';
import { getGamePalette } from './feedGameShared';

export interface FeedReactionData {
  isCorrect: boolean;
  eloDelta: number;
  seconds: number;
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
  { angleDeg: -155, distance: 46, size: 7, isDiamond: true, useGold: true, delayMs: 20 },
  { angleDeg: -120, distance: 50, size: 5.5, isDiamond: false, useGold: false, delayMs: 0 },
  { angleDeg: -82, distance: 54, size: 7.5, isDiamond: true, useGold: true, delayMs: 30 },
  { angleDeg: -42, distance: 48, size: 5.5, isDiamond: false, useGold: false, delayMs: 15 },
  { angleDeg: -8, distance: 42, size: 6, isDiamond: true, useGold: false, delayMs: 25 },
  { angleDeg: 145, distance: 42, size: 5.5, isDiamond: false, useGold: true, delayMs: 10 },
  { angleDeg: 185, distance: 44, size: 5.5, isDiamond: true, useGold: false, delayMs: 28 },
  { angleDeg: -102, distance: 38, size: 4.5, isDiamond: false, useGold: true, delayMs: 42 },
];

const WIN_WORDS = ['Nailed it', 'Clean solve', 'Sharp'];
const STREAK_WORDS = ['On a roll', 'Locked in', 'Hot streak'];
const HOT_WORDS = ['Unstoppable', 'Crushing it', 'Pure focus'];
const MISS_WORDS = ['Not quite', 'Tricky one', 'Shake it off'];

function pickLabel(isCorrect: boolean, streak: number, seconds: number): string {
  const i = Math.abs(Math.round(seconds * 10)) % 3;
  if (!isCorrect) return MISS_WORDS[i];
  if (streak >= 3) return HOT_WORDS[i];
  if (streak >= 2) return STREAK_WORDS[i];
  return WIN_WORDS[i];
}

function SparkParticle({
  spec,
  triggerKey,
  emeraldColor,
  goldColor,
}: {
  spec: SparkSpec;
  triggerKey: number;
  emeraldColor: string;
  goldColor: string;
}) {
  const p = useSharedValue(0);

  useEffect(() => {
    p.value = 0;
    p.value = withDelay(
      spec.delayMs,
      withTiming(1, {
        duration: 540,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [p, spec.delayMs, triggerKey]);

  const rad = (spec.angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad) * spec.distance;
  const dy = Math.sin(rad) * spec.distance;

  const animStyle = useAnimatedStyle(() => {
    const opacity =
      p.value < 0.22 ? p.value * 4.5 : Math.max(0, 1 - (p.value - 0.22) / 0.78);
    const scale =
      p.value < 0.35 ? 0.35 + (p.value / 0.35) * 0.9 : 1.25 - p.value * 0.65;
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

interface FeedReactionBadgeProps {
  reaction: FeedReactionData;
  theme: ThemePalette;
  compact?: boolean;
}

/**
 * Open-canvas Knight celebration scene (no box card, no border, no Next button)
 * rendered cleanly above the resolved card with radial sparks, rolling ELO
 * counter, and streak flame readout.
 */
export const FeedReactionBadge = React.memo(function FeedReactionBadge({
  reaction,
  theme,
  compact = false,
}: FeedReactionBadgeProps) {
  const palette = useMemo(() => getGamePalette(theme), [theme]);
  const isWin = reaction.isCorrect;

  const mascotSize = compact ? 68 : 88;
  const entryOpacity = useSharedValue(0);
  const mascotY = useSharedValue(18);
  const mascotScale = useSharedValue(0.55);
  const mascotTilt = useSharedValue(0);
  const numScale = useSharedValue(0.65);

  const sig = `${reaction.isCorrect}-${reaction.seconds}-${reaction.eloDelta}-${reaction.streak}`;
  const [prevSig, setPrevSig] = useState(sig);
  const [shownElo, setShownElo] = useState(isWin ? 0 : reaction.eloDelta);

  if (sig !== prevSig) {
    setPrevSig(sig);
    setShownElo(isWin ? 0 : reaction.eloDelta);
  }

  useEffect(() => {
    entryOpacity.value = 0;
    mascotY.value = 18;
    mascotScale.value = 0.55;
    mascotTilt.value = 0;
    numScale.value = 0.65;

    entryOpacity.value = withTiming(1, {
      duration: 130,
      easing: Easing.out(Easing.cubic),
    });
    mascotY.value = withSpring(0, { damping: 14, stiffness: 290, mass: 0.7 });
    mascotScale.value = withSpring(1, { damping: 11, stiffness: 320, mass: 0.65 });
    numScale.value = withDelay(
      55,
      withSequence(
        withSpring(1.18, { damping: 10, stiffness: 350 }),
        withSpring(1, { damping: 14, stiffness: 260 })
      )
    );

    if (!isWin) {
      mascotTilt.value = withSequence(
        withTiming(-8, { duration: 48 }),
        withTiming(8, { duration: 54 }),
        withTiming(-4, { duration: 44 }),
        withTiming(0, { duration: 44 })
      );
    }

    if (isWin && reaction.eloDelta > 0) {
      let step = 0;
      const timer = setInterval(() => {
        step += 1;
        setShownElo(step);
        if (step >= reaction.eloDelta) clearInterval(timer);
      }, 48);
      return () => clearInterval(timer);
    }
  }, [
    entryOpacity,
    isWin,
    mascotScale,
    mascotTilt,
    mascotY,
    numScale,
    reaction.eloDelta,
    sig,
  ]);

  const wrapStyle = useAnimatedStyle(() => ({
    opacity: entryOpacity.value,
  }));

  const mascotAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: mascotY.value },
      { scale: mascotScale.value },
      { rotate: `${mascotTilt.value}deg` },
    ],
  }));

  const numAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: numScale.value }],
  }));

  const accent = isWin ? palette.emerald : palette.error;
  const goldColor = theme.isDark ? '#F0B44A' : '#C98212';
  const word = pickLabel(isWin, reaction.streak, reaction.seconds);
  const triggerKey = Math.round(reaction.seconds * 10) + reaction.streak * 100;

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.scene, wrapStyle]}
      accessibilityLiveRegion="polite"
    >
      {/* Full-Resolution Knight Mascot + Radial Spark Burst */}
      <View
        style={[
          styles.mascotStage,
          { width: mascotSize, height: mascotSize },
        ]}
      >
        {isWin
          ? SPARKS.map((spec, idx) => (
              <SparkParticle
                key={`sp-${idx}`}
                spec={spec}
                triggerKey={triggerKey}
                emeraldColor={accent}
                goldColor={goldColor}
              />
            ))
          : null}

        <Animated.View style={mascotAnimStyle}>
          <CharacterMascot
            size={mascotSize}
            align="left"
            mood={isWin ? 'correct' : 'wrong'}
          />
        </Animated.View>
      </View>

      {/* Open Editorial ELO Readout (Zero Card / Zero Border) */}
      <View style={styles.textStage}>
        <View style={styles.eloRow}>
          <Animated.Text
            style={[
              styles.eloHero,
              compact && styles.eloHeroCompact,
              { color: accent },
              numAnimStyle,
            ]}
          >
            {isWin ? `+${shownElo}` : `${reaction.eloDelta}`}
          </Animated.Text>
          <Text style={[styles.eloUnit, { color: theme.textSecondary }]}>
            ELO
          </Text>

          {isWin && reaction.streak >= 2 ? (
            <View
              style={[
                styles.streakTag,
                {
                  backgroundColor: theme.isDark
                    ? 'rgba(240, 180, 74, 0.14)'
                    : 'rgba(201, 130, 18, 0.12)',
                },
              ]}
            >
              <Flame size={11.5} color={goldColor} fill={goldColor} />
              <Text style={[styles.streakNum, { color: goldColor }]}>
                {reaction.streak}
              </Text>
            </View>
          ) : null}
        </View>

        <Text style={[styles.subLine, { color: theme.textSecondary }]}>
          {word} · {reaction.seconds.toFixed(1)}s
        </Text>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  scene: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mascotStage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  spark: {
    position: 'absolute',
  },
  textStage: {
    justifyContent: 'center',
    gap: 2,
  },
  eloRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  eloHero: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 38,
    lineHeight: 42,
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
  },
  eloHeroCompact: {
    fontSize: 30,
    lineHeight: 34,
  },
  eloUnit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    letterSpacing: 1.4,
  },
  streakTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
    marginLeft: 2,
    alignSelf: 'center',
  },
  streakNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  subLine: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
});
