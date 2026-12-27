import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Check, Flame, X } from 'lucide-react-native';
import { ThemePalette } from '../../theme/colors';
import { getGamePalette } from './feedGameShared';

export interface PracticeFlipEvent {
  id: number;
  prevDone: number;
  nextDone: number;
  correct: boolean;
  streak: number;
}

interface EloFlipTickerProps {
  event: PracticeFlipEvent | null;
  theme: ThemePalette;
  topInset: number;
  onFinished: () => void;
}

const SLOT_H = 22;

/**
 * Minimal top split-flap ticker for Practice Feed (ZERO ELO rating):
 * - Rolls solved count upward (`3 → 4 done`) with Check/X + optional flame streak
 * - 100% UI-thread Reanimated, invisible when idle, never dims or blocks input
 */
export const EloFlipTicker = React.memo(function EloFlipTicker({
  event,
  theme,
  topInset,
  onFinished,
}: EloFlipTickerProps) {
  const palette = useMemo(() => getGamePalette(theme), [theme]);
  const isWin = event?.correct ?? true;
  const eventId = event?.id ?? 0;

  const pillY = useSharedValue(-46);
  const pillOpacity = useSharedValue(0);
  const flipProgress = useSharedValue(0);
  const badgeScale = useSharedValue(0.75);

  useEffect(() => {
    if (!event || eventId <= 0) {
      pillOpacity.value = 0;
      pillY.value = -46;
      flipProgress.value = 0;
      return;
    }

    let active = true;
    const snappyOut = Easing.bezier(0.22, 1, 0.36, 1);
    const exitIn = Easing.in(Easing.cubic);

    pillY.value = -44;
    pillOpacity.value = 0;
    flipProgress.value = 0;
    badgeScale.value = 0.72;

    pillOpacity.value = withTiming(1, { duration: 130, easing: snappyOut });
    pillY.value = withTiming(0, { duration: 165, easing: snappyOut });

    flipProgress.value = withDelay(
      120,
      withTiming(1, { duration: 220, easing: snappyOut })
    );
    badgeScale.value = withDelay(
      90,
      withSequence(
        withTiming(1.12, { duration: 100, easing: snappyOut }),
        withTiming(1, { duration: 110, easing: Easing.out(Easing.cubic) })
      )
    );

    const holdMs = 920;
    const exitMs = 175;
    const exitTimer = setTimeout(() => {
      if (!active) return;
      pillOpacity.value = withTiming(0, { duration: exitMs, easing: exitIn });
      pillY.value = withTiming(-44, { duration: exitMs, easing: exitIn });
    }, holdMs);

    const doneTimer = setTimeout(() => {
      if (active) onFinished();
    }, holdMs + exitMs + 20);

    return () => {
      active = false;
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [badgeScale, event, eventId, flipProgress, onFinished, pillOpacity, pillY]);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: pillOpacity.value,
    transform: [{ translateY: pillY.value }],
  }));

  const oldDigitStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - flipProgress.value * 1.4),
    transform: [{ translateY: -flipProgress.value * SLOT_H }],
  }));

  const newDigitStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, flipProgress.value * 1.35),
    transform: [{ translateY: (1 - flipProgress.value) * SLOT_H }],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));

  const accent = isWin ? palette.emerald : palette.error;
  const goldColor = theme.isDark ? '#F0B44A' : '#C98212';
  const pillBg = theme.isDark ? '#18181D' : '#FAF8F4';
  const borderCol = isWin
    ? theme.isDark
      ? 'rgba(60, 163, 104, 0.40)'
      : 'rgba(46, 125, 79, 0.34)'
    : theme.isDark
      ? 'rgba(201, 90, 82, 0.40)'
      : 'rgba(169, 63, 57, 0.32)';

  return (
    <View
      pointerEvents="none"
      style={[styles.host, { top: topInset }]}
      accessibilityLiveRegion="polite"
    >
      <Animated.View
        style={[
          styles.ticker,
          {
            backgroundColor: pillBg,
            borderColor: borderCol,
          },
          pillStyle,
        ]}
      >
        <Animated.View
          style={[styles.statusDot, { backgroundColor: accent }, iconStyle]}
        >
          {isWin ? (
            <Check size={11.5} color="#FAF8F4" strokeWidth={3.2} />
          ) : (
            <X size={11} color="#FAF8F4" strokeWidth={3.2} />
          )}
        </Animated.View>

        <View style={styles.flipWrap}>
          <View style={styles.flipWindow}>
            <Animated.Text
              style={[
                styles.countDigits,
                styles.absDigit,
                { color: theme.textSecondary },
                oldDigitStyle,
              ]}
            >
              {event ? `${event.prevDone}` : ''}
            </Animated.Text>
            <Animated.Text
              style={[
                styles.countDigits,
                { color: theme.textPrimary },
                newDigitStyle,
              ]}
            >
              {event ? `${event.nextDone}` : ''}
            </Animated.Text>
          </View>
          <Text style={[styles.doneLabel, { color: theme.textSecondary }]}>
            done
          </Text>
        </View>

        {event && isWin && event.streak >= 2 ? (
          <>
            <Text style={[styles.sep, { color: theme.textMuted }]}>·</Text>
            <View style={styles.streakWrap}>
              <Flame size={12} color={goldColor} fill={goldColor} />
              <Text style={[styles.streakNum, { color: goldColor }]}>
                {event.streak}
              </Text>
            </View>
          </>
        ) : null}
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 70,
  },
  ticker: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 9,
    paddingRight: 13,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  statusDot: {
    width: 19,
    height: 19,
    borderRadius: 9.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flipWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  flipWindow: {
    height: SLOT_H,
    minWidth: 16,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  absDigit: {
    position: 'absolute',
  },
  countDigits: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
    lineHeight: SLOT_H,
    fontVariant: ['tabular-nums'],
  },
  doneLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
  },
  sep: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  streakWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
  },
  streakNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
});
