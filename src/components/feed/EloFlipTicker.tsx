import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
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
  anchorTop: number;
  onFinished: () => void;
}

const SLOT_H = 18;

/**
 * Calm, minimal practice counter strip that slides cleanly out from directly
 * beneath the Group chat card (or top bar in Solo mode) inside a clipped slot
 * so it never covers header controls. Zero ELO, zero loud glow, 100% UI thread.
 */
export const EloFlipTicker = React.memo(function EloFlipTicker({
  event,
  theme,
  anchorTop,
  onFinished,
}: EloFlipTickerProps) {
  const palette = useMemo(() => getGamePalette(theme), [theme]);
  const isWin = event?.correct ?? true;
  const eventId = event?.id ?? 0;

  const slideY = useSharedValue(-42);
  const pillOpacity = useSharedValue(0);
  const flipProgress = useSharedValue(0);

  useEffect(() => {
    if (!event || eventId <= 0) {
      slideY.value = -42;
      pillOpacity.value = 0;
      flipProgress.value = 0;
      return;
    }

    let active = true;
    const smoothOut = Easing.bezier(0.22, 1, 0.36, 1);
    const smoothIn = Easing.in(Easing.cubic);

    slideY.value = -40;
    pillOpacity.value = 0;
    flipProgress.value = 0;

    pillOpacity.value = withTiming(1, { duration: 130, easing: smoothOut });
    slideY.value = withTiming(0, { duration: 190, easing: smoothOut });
    flipProgress.value = withDelay(
      110,
      withTiming(1, { duration: 220, easing: smoothOut })
    );

    const holdMs = 950;
    const exitMs = 190;

    const exitTimer = setTimeout(() => {
      if (!active) return;
      pillOpacity.value = withTiming(0, { duration: exitMs, easing: smoothIn });
      slideY.value = withTiming(-40, { duration: exitMs, easing: smoothIn });
    }, holdMs);

    const doneTimer = setTimeout(() => {
      if (active) onFinished();
    }, holdMs + exitMs + 20);

    return () => {
      active = false;
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [event, eventId, flipProgress, onFinished, pillOpacity, slideY]);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: pillOpacity.value,
    transform: [{ translateY: slideY.value }],
  }));

  const oldDigitStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - flipProgress.value * 1.35),
    transform: [{ translateY: -flipProgress.value * SLOT_H }],
  }));

  const newDigitStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, flipProgress.value * 1.35),
    transform: [{ translateY: (1 - flipProgress.value) * SLOT_H }],
  }));

  const dotColor = isWin ? palette.emerald : palette.error;
  const streakColor = theme.isDark ? '#D8A24A' : '#A97319';
  const pillBg = theme.isDark ? '#16161B' : '#FAF8F4';
  const pillBorder = theme.isDark ? '#2B2932' : '#DDD5CA';

  return (
    <View
      pointerEvents="none"
      style={[styles.clipHost, { top: anchorTop }]}
      accessibilityLiveRegion="polite"
    >
      <Animated.View
        style={[
          styles.pill,
          {
            backgroundColor: pillBg,
            borderColor: pillBorder,
          },
          pillStyle,
        ]}
      >
        <View style={[styles.dot, { backgroundColor: dotColor }]} />

        <View style={styles.countRow}>
          <View style={styles.flipWindow}>
            <Animated.Text
              style={[
                styles.countText,
                styles.absDigit,
                { color: theme.textSecondary },
                oldDigitStyle,
              ]}
            >
              {event ? `${event.prevDone}` : ''}
            </Animated.Text>
            <Animated.Text
              style={[
                styles.countText,
                { color: theme.textPrimary },
                newDigitStyle,
              ]}
            >
              {event ? `${event.nextDone}` : ''}
            </Animated.Text>
          </View>
          <Text style={[styles.doneWord, { color: theme.textSecondary }]}>
            done
          </Text>
        </View>

        {event && isWin && event.streak >= 2 ? (
          <>
            <Text style={[styles.sep, { color: theme.textMuted }]}>·</Text>
            <Text style={[styles.streakText, { color: streakColor }]}>
              {event.streak} streak
            </Text>
          </>
        ) : null}
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  clipHost: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 44,
    paddingTop: 6,
    alignItems: 'center',
    overflow: 'hidden',
    zIndex: 15,
  },
  pill: {
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 1,
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3.5,
  },
  flipWindow: {
    height: SLOT_H,
    minWidth: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  absDigit: {
    position: 'absolute',
  },
  countText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    lineHeight: SLOT_H,
    fontVariant: ['tabular-nums'],
  },
  doneWord: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
  },
  sep: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
  },
  streakText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
});
