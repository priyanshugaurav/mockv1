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
  { angleDeg: -148, distance: 44, size: 6, isDiamond: true, useGold: true, delayMs: 15 },
  { angleDeg: -115, distance: 50, size: 5, isDiamond: false, useGold: false, delayMs: 0 },
  { angleDeg: -78, distance: 52, size: 6.5, isDiamond: true, useGold: true, delayMs: 30 },
  { angleDeg: -42, distance: 46, size: 5, isDiamond: false, useGold: false, delayMs: 12 },
  { angleDeg: -14, distance: 42, size: 4.5, isDiamond: true, useGold: true, delayMs: 25 },
  { angleDeg: 162, distance: 38, size: 4.5, isDiamond: false, useGold: false, delayMs: 20 },
  { angleDeg: -168, distance: 36, size: 4.5, isDiamond: true, useGold: false, delayMs: 35 },
  { angleDeg: -60, distance: 34, size: 4, isDiamond: false, useGold: true, delayMs: 42 },
];

const WIN_WORDS_1 = ['Nailed it', 'Clean!', 'Sharp'];
const WIN_WORDS_2 = ['On a roll', 'Locked in', 'Smooth'];
const WIN_WORDS_3 = ['Unstoppable', 'On fire', 'Crushing it'];

function getPraiseLabel(streak: number, seconds: number): string {
  const idx = Math.abs(Math.round(seconds * 10)) % 3;
  if (streak >= 3) return WIN_WORDS_3[idx];
  if (streak >= 2) return WIN_WORDS_2[idx];
  return WIN_WORDS_1[idx];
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
        duration: 500,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [p, spec.delayMs, triggerKey]);

  const rad = (spec.angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad) * spec.distance;
  const dy = Math.sin(rad) * spec.distance;

  const animStyle = useAnimatedStyle(() => {
    const opacity =
      p.value < 0.22 ? p.value / 0.22 : Math.max(0, 1 - (p.value - 0.22) / 0.78);
    const scale =
      p.value < 0.35 ? 0.35 + (p.value / 0.35) * 0.9 : 1.25 - p.value * 0.7;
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
  reaction: FeedReactionData | null;
  theme: ThemePalette;
  mascotSize?: number;
  showIdleMascot?: boolean;
}

/**
 * Open-canvas Knight + pure typographic dopamine burst (no card box, no border,
 * no Next button). Renders the idle Knight above MCQs when `showIdleMascot` is
 * true; upon resolution sparks burst around the Knight and a bold rolling
 * `+5` / `−2` readout pops cleanly beside him.
 */
export const FeedReactionBadge = React.memo(function FeedReactionBadge({
  reaction,
  theme,
  mascotSize = 76,
  showIdleMascot = true,
}: FeedReactionBadgeProps) {
  const palette = useMemo(() => getGamePalette(theme), [theme]);
  const isWin = reaction?.isCorrect ?? false;
  const resolved = reaction !== null;
  const sig = reaction
    ? `${reaction.isCorrect}-${reaction.seconds}-${reaction.eloDelta}-${reaction.streak}`
    : 'idle';

  const popOpacity = useSharedValue(0);
  const popX = useSharedValue(-10);
  const numScale = useSharedValue(0.6);
  const shakeX = useSharedValue(0);
  const [shownElo, setShownElo] = useState(
    reaction ? (isWin ? 0 : reaction.eloDelta) : 0
  );
  const [prevSig, setPrevSig] = useState(sig);

  if (sig !== prevSig) {
    setPrevSig(sig);
    setShownElo(reaction ? (isWin ? 0 : reaction.eloDelta) : 0);
  }

  useEffect(() => {
    if (!reaction) {
      popOpacity.value = 0;
      popX.value = -10;
      numScale.value = 0.6;
      shakeX.value = 0;
      return;
    }

    popOpacity.value = 0;
    popX.value = -10;
    numScale.value = 0.55;
    shakeX.value = 0;

    popOpacity.value = withTiming(1, {
      duration: 130,
      easing: Easing.out(Easing.cubic),
    });
    popX.value = withSpring(0, { damping: 14, stiffness: 290, mass: 0.7 });
    numScale.value = withSequence(
      withSpring(1.22, { damping: 9, stiffness: 360 }),
      withSpring(1, { damping: 14, stiffness: 260 })
    );

    if (!reaction.isCorrect) {
      shakeX.value = withSequence(
        withTiming(-6, { duration: 42 }),
        withTiming(6, { duration: 48 }),
        withTiming(-3, { duration: 38 }),
        withTiming(0, { duration: 38 })
      );
    }

    if (reaction.isCorrect && reaction.eloDelta > 0) {
      let step = 0;
      const timer = setInterval(() => {
        step += 1;
        setShownElo(step);
        if (step >= reaction.eloDelta) clearInterval(timer);
      }, 45);
      return () => clearInterval(timer);
    }
  }, [numScale, popOpacity, popX, reaction, shakeX, sig]);

  const readoutStyle = useAnimatedStyle(() => ({
    opacity: popOpacity.value,
    transform: [{ translateX: popX.value + shakeX.value }],
  }));

  const heroNumStyle = useAnimatedStyle(() => ({
    transform: [{ scale: numScale.value }],
  }));

  if (!showIdleMascot && !reaction) {
    return null;
  }

  const accent = isWin ? palette.emerald : palette.error;
  const goldColor = theme.isDark ? '#F0B44A' : '#C98212';
  const triggerKey = reaction
    ? Math.round(reaction.seconds * 10) + reaction.streak * 100
    : 0;

  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <View style={[styles.mascotHost, { width: mascotSize, height: mascotSize }]}>
        {resolved && isWin ? (
          <View style={styles.sparkCenter} pointerEvents="none">
            {SPARKS.map((spec, idx) => (
              <SparkParticle
                key={`sp-${idx}`}
                spec={spec}
                triggerKey={triggerKey}
                emeraldColor={accent}
                goldColor={goldColor}
              />
            ))}
          </View>
        ) : null}

        <CharacterMascot
          size={mascotSize}
          align="left"
          mood={
            !resolved ? 'idle' : isWin ? 'correct' : 'wrong'
          }
        />
      </View>

      {reaction ? (
        <Animated.View style={[styles.readoutCol, readoutStyle]}>
          <View style={styles.numberLine}>
            <Animated.Text
              style={[
                styles.heroDelta,
                { color: accent },
                heroNumStyle,
              ]}
            >
              {isWin ? `+${shownElo}` : `${reaction.eloDelta}`}
            </Animated.Text>

            <Text style={[styles.eloUnit, { color: theme.textSecondary }]}>
              ELO
            </Text>

            {isWin && reaction.streak >= 2 ? (
              <View style={styles.streakInline}>
                <Flame size={13} color={goldColor} fill={goldColor} />
                <Text style={[styles.streakNum, { color: goldColor }]}>
                  {reaction.streak}
                </Text>
              </View>
            ) : null}
          </View>

          <Text style={[styles.subLine, { color: theme.textSecondary }]}>
            {isWin
              ? `${getPraiseLabel(reaction.streak, reaction.seconds)} · ${reaction.seconds.toFixed(1)}s`
              : `${reaction.seconds.toFixed(1)}s`}
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mascotHost: {
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  sparkCenter: {
    position: 'absolute',
    left: '45%',
    top: '44%',
    width: 1,
    height: 1,
  },
  spark: {
    position: 'absolute',
  },
  readoutCol: {
    gap: 1,
  },
  numberLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  heroDelta: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 30,
    lineHeight: 33,
    letterSpacing: -0.9,
    fontVariant: ['tabular-nums'],
  },
  eloUnit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.2,
  },
  streakInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: 4,
    transform: [{ translateY: -1 }],
  },
  streakNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  subLine: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.1,
  },
});
