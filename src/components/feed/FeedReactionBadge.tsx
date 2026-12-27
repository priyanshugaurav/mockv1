import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { ArrowRight, Check, Flame, X } from 'lucide-react-native';
import { ThemePalette } from '../../theme/colors';
import { hapticLight } from '../../utils/haptics';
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
  { angleDeg: -145, distance: 34, size: 6, isDiamond: true, useGold: true, delayMs: 20 },
  { angleDeg: -108, distance: 38, size: 5, isDiamond: false, useGold: false, delayMs: 0 },
  { angleDeg: -68, distance: 42, size: 6.5, isDiamond: true, useGold: true, delayMs: 35 },
  { angleDeg: -26, distance: 34, size: 4.5, isDiamond: false, useGold: false, delayMs: 15 },
  { angleDeg: 18, distance: 30, size: 5, isDiamond: true, useGold: false, delayMs: 25 },
  { angleDeg: 150, distance: 30, size: 5, isDiamond: false, useGold: true, delayMs: 10 },
  { angleDeg: 196, distance: 33, size: 4.5, isDiamond: true, useGold: false, delayMs: 30 },
  { angleDeg: -86, distance: 26, size: 4, isDiamond: false, useGold: true, delayMs: 45 },
];

const WIN_TITLES_FIRST = ['Nailed it!', 'Clean solve!', 'Sharp!'];
const WIN_TITLES_STREAK = ['On a roll!', 'Locked in!', 'Momentum!'];
const WIN_TITLES_HOT = ['Unstoppable!', 'Crushing it!', 'Pure focus!'];
const MISS_TITLES = ['Not quite', 'Tricky one', 'Shake it off'];

function pickHeadline(isCorrect: boolean, streak: number, seconds: number): string {
  const seed = Math.abs(Math.round(seconds * 10)) % 3;
  if (!isCorrect) return MISS_TITLES[seed];
  if (streak >= 3) return WIN_TITLES_HOT[seed];
  if (streak >= 2) return WIN_TITLES_STREAK[seed];
  return WIN_TITLES_FIRST[seed];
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
        duration: 460,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [p, spec.delayMs, triggerKey]);

  const rad = (spec.angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad) * spec.distance;
  const dy = Math.sin(rad) * spec.distance;

  const animStyle = useAnimatedStyle(() => {
    const opacity =
      p.value < 0.25 ? p.value * 4 : Math.max(0, 1 - (p.value - 0.25) / 0.75);
    const scale = p.value < 0.35 ? 0.4 + (p.value / 0.35) * 0.85 : 1.25 - p.value * 0.65;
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
  onNext?: () => void;
}

/**
 * Duolingo-inspired tactile verdict card that slides up strictly after a FEED
 * card resolves — featuring a 3D check/cross emblem, radial spark burst,
 * rolling +ELO counter, streak flame chip, and one-tap Next trigger.
 */
export const FeedReactionBadge = React.memo(function FeedReactionBadge({
  reaction,
  theme,
  onNext,
}: FeedReactionBadgeProps) {
  const palette = useMemo(() => getGamePalette(theme), [theme]);
  const isDark = theme.isDark;
  const isWin = reaction.isCorrect;

  const cardY = useSharedValue(18);
  const cardOpacity = useSharedValue(0);
  const cardShake = useSharedValue(0);
  const iconScale = useSharedValue(0.35);
  const eloScale = useSharedValue(0.8);
  const [shownElo, setShownElo] = useState(isWin ? 0 : reaction.eloDelta);
  const [prevSig, setPrevSig] = useState(
    `${reaction.isCorrect}-${reaction.seconds}-${reaction.eloDelta}`
  );
  const sig = `${reaction.isCorrect}-${reaction.seconds}-${reaction.eloDelta}`;

  if (sig !== prevSig) {
    setPrevSig(sig);
    setShownElo(isWin ? 0 : reaction.eloDelta);
  }

  useEffect(() => {
    cardOpacity.value = 0;
    cardY.value = 18;
    iconScale.value = 0.35;
    eloScale.value = 0.8;
    cardShake.value = 0;

    cardOpacity.value = withTiming(1, { duration: 140, easing: Easing.out(Easing.cubic) });
    cardY.value = withSpring(0, { damping: 16, stiffness: 310, mass: 0.75 });
    iconScale.value = withSpring(1, { damping: 10, stiffness: 340, mass: 0.65 });
    eloScale.value = withDelay(
      60,
      withSequence(
        withSpring(1.18, { damping: 11, stiffness: 360 }),
        withSpring(1, { damping: 14, stiffness: 260 })
      )
    );

    if (!isWin) {
      cardShake.value = withSequence(
        withTiming(-5, { duration: 40 }),
        withTiming(5, { duration: 45 }),
        withTiming(-3, { duration: 38 }),
        withTiming(0, { duration: 38 })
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
    cardOpacity,
    cardShake,
    cardY,
    eloScale,
    iconScale,
    isWin,
    reaction.eloDelta,
    sig,
  ]);

  const cardAnimStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ translateY: cardY.value }, { translateX: cardShake.value }],
  }));

  const iconAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  const eloAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: eloScale.value }],
  }));

  const accent = isWin ? palette.emerald : palette.error;
  const deepLip = isWin
    ? isDark
      ? '#1E5B39'
      : '#1E5B39'
    : isDark
      ? '#7A2E29'
      : '#7F2B26';
  const surfaceBg = isWin
    ? isDark
      ? '#112119'
      : '#E8F4ED'
    : isDark
      ? '#211414'
      : '#F8EAE8';
  const goldColor = isDark ? '#F0B44A' : '#C98212';
  const headline = pickHeadline(isWin, reaction.streak, reaction.seconds);
  const triggerKey = Math.round(reaction.seconds * 10) + reaction.streak * 100;

  return (
    <Animated.View
      style={[
        styles.banner,
        {
          backgroundColor: surfaceBg,
          borderColor: accent,
          borderBottomColor: deepLip,
        },
        cardAnimStyle,
      ]}
      accessibilityLiveRegion="polite"
    >
      {/* Left: Chunky 3D Medallion + Burst Sparks */}
      <View style={styles.leftCluster}>
        <View style={styles.emblemHost}>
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

          <Animated.View
            style={[
              styles.emblem,
              {
                backgroundColor: accent,
                borderBottomColor: deepLip,
              },
              iconAnimStyle,
            ]}
          >
            {isWin ? (
              <Check size={19} color="#FAF8F4" strokeWidth={3.4} />
            ) : (
              <X size={18} color="#FAF8F4" strokeWidth={3.4} />
            )}
          </Animated.View>
        </View>

        <View style={styles.copyCol}>
          <View style={styles.titleRow}>
            <Text
              style={[styles.headline, { color: accent }]}
              numberOfLines={1}
            >
              {headline}
            </Text>

            {isWin && reaction.streak >= 2 ? (
              <View
                style={[
                  styles.streakChip,
                  {
                    backgroundColor: isDark
                      ? 'rgba(240, 180, 74, 0.16)'
                      : 'rgba(201, 130, 18, 0.14)',
                    borderColor: isDark
                      ? 'rgba(240, 180, 74, 0.42)'
                      : 'rgba(201, 130, 18, 0.35)',
                  },
                ]}
              >
                <Flame size={11} color={goldColor} fill={goldColor} />
                <Text style={[styles.streakText, { color: goldColor }]}>
                  {reaction.streak}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.subMetaRow}>
            <Animated.Text
              style={[
                styles.eloPunch,
                { color: theme.textPrimary },
                eloAnimStyle,
              ]}
            >
              {isWin ? `+${shownElo}` : `${reaction.eloDelta}`} ELO
            </Animated.Text>
            <Text style={[styles.dot, { color: theme.textMuted }]}>·</Text>
            <Text style={[styles.timeText, { color: theme.textSecondary }]}>
              {reaction.seconds.toFixed(1)}s
            </Text>
            {!isWin ? (
              <>
                <Text style={[styles.dot, { color: theme.textMuted }]}>·</Text>
                <Text style={[styles.tipText, { color: theme.textSecondary }]}>
                  See Solution
                </Text>
              </>
            ) : null}
          </View>
        </View>
      </View>

      {/* Right: Tactile Next Keycap CTA */}
      {onNext ? (
        <Pressable
          onPress={() => {
            hapticLight();
            onNext();
          }}
          style={({ pressed }) => [
            styles.nextBtn,
            {
              backgroundColor: accent,
              borderBottomColor: deepLip,
              borderBottomWidth: pressed ? 1 : 3.5,
              transform: [{ translateY: pressed ? 2.5 : 0 }],
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Next question"
        >
          <Text style={styles.nextLabel}>Next</Text>
          <ArrowRight size={14} color="#FAF8F4" strokeWidth={2.8} />
        </Pressable>
      ) : null}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  banner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 18,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    paddingVertical: 11,
    paddingHorizontal: 13,
    marginBottom: 10,
  },
  leftCluster: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    minWidth: 0,
  },
  emblemHost: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spark: {
    position: 'absolute',
  },
  emblem: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyCol: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headline: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    letterSpacing: -0.35,
    flexShrink: 1,
  },
  streakChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  streakText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  subMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  eloPunch: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.1,
  },
  dot: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  timeText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  tipText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 13,
  },
  nextLabel: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
    color: '#FAF8F4',
    letterSpacing: 0.1,
  },
});
