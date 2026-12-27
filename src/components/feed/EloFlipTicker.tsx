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
import { Flame } from 'lucide-react-native';
import { ThemePalette } from '../../theme/colors';
import { getGamePalette } from './feedGameShared';

export interface EloFlipEvent {
  id: number;
  fromElo: number;
  toElo: number;
  delta: number;
  correct: boolean;
  streak: number;
}

interface EloFlipTickerProps {
  event: EloFlipEvent | null;
  theme: ThemePalette;
  topInset: number;
  onFinished: () => void;
}

const SLOT_H = 22;

/**
 * Chess.com / split-flap style top micro-ticker:
 * - Invisible when idle (0 layout space, zero screen dimming, zero Knight clutter)
 * - Drops cleanly from top, flips `1,480 → 1,485` (rolls up on gain, down on loss)
 * - 100% UI-thread Reanimated (zero SVGs, zero elevation shadows, zero intervals)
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
  const deltaScale = useSharedValue(0.8);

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
    deltaScale.value = 0.78;

    // 1. Drop down cleanly from top edge
    pillOpacity.value = withTiming(1, { duration: 130, easing: snappyOut });
    pillY.value = withTiming(0, { duration: 165, easing: snappyOut });

    // 2. Flip old rating out & new rating in (after brief settle so eye reads change)
    flipProgress.value = withDelay(
      140,
      withTiming(1, { duration: 220, easing: snappyOut })
    );
    deltaScale.value = withDelay(
      120,
      withSequence(
        withTiming(1.14, { duration: 100, easing: snappyOut }),
        withTiming(1, { duration: 110, easing: Easing.out(Easing.cubic) })
      )
    );

    // 3. Hold calmly, then slide back out of sight
    const holdMs = 960;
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
  }, [deltaScale, event, eventId, flipProgress, onFinished, pillOpacity, pillY]);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: pillOpacity.value,
    transform: [{ translateY: pillY.value }],
  }));

  // Direction: gains roll upward like a rising odometer; losses roll downward
  const dir = isWin ? -1 : 1;

  const oldDigitStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - flipProgress.value * 1.4),
    transform: [{ translateY: dir * flipProgress.value * SLOT_H }],
  }));

  const newDigitStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, flipProgress.value * 1.35),
    transform: [{ translateY: -dir * (1 - flipProgress.value) * SLOT_H }],
  }));

  const deltaStyle = useAnimatedStyle(() => ({
    transform: [{ scale: deltaScale.value }],
  }));

  const accent = isWin ? palette.emerald : palette.error;
  const goldColor = theme.isDark ? '#F0B44A' : '#C98212';
  const pillBg = theme.isDark ? '#18181D' : '#FAF8F4';
  const borderCol = isWin
    ? theme.isDark
      ? 'rgba(60, 163, 104, 0.42)'
      : 'rgba(46, 125, 79, 0.36)'
    : theme.isDark
      ? 'rgba(201, 90, 82, 0.42)'
      : 'rgba(169, 63, 57, 0.34)';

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
        {/* Split-flap rating slot */}
        <View style={styles.flipWindow}>
          <Animated.Text
            style={[
              styles.eloDigits,
              styles.absDigit,
              { color: theme.textSecondary },
              oldDigitStyle,
            ]}
          >
            {event ? event.fromElo.toLocaleString('en-US') : ''}
          </Animated.Text>
          <Animated.Text
            style={[
              styles.eloDigits,
              { color: theme.textPrimary },
              newDigitStyle,
            ]}
          >
            {event ? event.toElo.toLocaleString('en-US') : ''}
          </Animated.Text>
        </View>

        <Text style={[styles.sep, { color: theme.textMuted }]}>·</Text>

        {/* Delta readout */}
        <Animated.Text
          style={[styles.deltaText, { color: accent }, deltaStyle]}
        >
          {event ? (isWin ? `+${event.delta}` : `${event.delta}`) : ''}
        </Animated.Text>

        {event && isWin && event.streak >= 2 ? (
          <View style={styles.streakWrap}>
            <Flame size={11.5} color={goldColor} fill={goldColor} />
            <Text style={[styles.streakNum, { color: goldColor }]}>
              {event.streak}
            </Text>
          </View>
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
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 7,
  },
  flipWindow: {
    height: SLOT_H,
    minWidth: 48,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  absDigit: {
    position: 'absolute',
  },
  eloDigits: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
    lineHeight: SLOT_H,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  sep: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  deltaText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    letterSpacing: 0.1,
    fontVariant: ['tabular-nums'],
  },
  streakWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: 1,
  },
  streakNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
});
