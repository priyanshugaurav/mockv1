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
  targetOffset: { dx: number; dy: number };
  onLanded: () => void;
}

const CREST_SIZE = 188;

/**
 * Stutter-free, 100% UI-thread Reanimated Knight crest celebration:
 * - Zero SVGs, zero shadow elevation redraws, zero React setInterval loops
 * - Smooth matte focus scrim -> spring crest pop -> quick flight to `#id +5`
 */
export const FeedKnightCelebration = React.memo(function FeedKnightCelebration({
  data,
  theme,
  scrimColor,
  badgeTop,
  targetOffset,
  onLanded,
}: FeedKnightCelebrationProps) {
  const palette = useMemo(() => getGamePalette(theme), [theme]);
  const isWin = data.correct;

  const scrimOpacity = useSharedValue(0);
  const crestOpacity = useSharedValue(0);
  const crestScale = useSharedValue(0.62);
  const crestY = useSharedValue(18);
  const crestX = useSharedValue(0);
  const haloScale = useSharedValue(0.85);
  const haloOpacity = useSharedValue(0);

  useEffect(() => {
    let active = true;
    const smoothOut = Easing.out(Easing.cubic);
    const flyCurve = Easing.bezier(0.32, 0, 0.2, 1);

    // 1. Focus dim scrim + Crest pop in simultaneously on UI thread
    scrimOpacity.value = withTiming(1, { duration: 170, easing: smoothOut });
    crestOpacity.value = withTiming(1, { duration: 140, easing: smoothOut });
    crestScale.value = withSpring(1, { damping: 16, stiffness: 250, mass: 0.75 });
    crestY.value = withSpring(0, { damping: 17, stiffness: 240, mass: 0.75 });

    // Single lightweight outer halo pulse
    haloOpacity.value = withSequence(
      withTiming(0.55, { duration: 140, easing: smoothOut }),
      withTiming(0, { duration: 480, easing: Easing.out(Easing.quad) })
    );
    haloScale.value = withTiming(1.36, { duration: 600, easing: smoothOut });

    if (!isWin) {
      crestX.value = withSequence(
        withTiming(-7, { duration: 42 }),
        withTiming(7, { duration: 48 }),
        withTiming(-3, { duration: 40 }),
        withTiming(0, { duration: 40 })
      );
    }

    // 2. Smoothly fade focus scrim + arc crest straight into `#id +5` slot
    const holdMs = 920;
    const flyMs = 340;

    const timer = setTimeout(() => {
      if (!active) return;
      scrimOpacity.value = withTiming(0, { duration: 240, easing: smoothOut });
      crestScale.value = withTiming(0.16, { duration: flyMs, easing: flyCurve });
      crestX.value = withTiming(targetOffset.dx, { duration: flyMs, easing: flyCurve });
      crestY.value = withTiming(targetOffset.dy, { duration: flyMs, easing: flyCurve });
      crestOpacity.value = withDelay(
        170,
        withTiming(0, { duration: 170, easing: Easing.in(Easing.cubic) })
      );
    }, holdMs);

    const doneTimer = setTimeout(() => {
      if (active) onLanded();
    }, holdMs + flyMs + 20);

    return () => {
      active = false;
      clearTimeout(timer);
      clearTimeout(doneTimer);
    };
  }, [
    crestOpacity,
    crestScale,
    crestX,
    crestY,
    haloOpacity,
    haloScale,
    isWin,
    onLanded,
    scrimOpacity,
    targetOffset.dx,
    targetOffset.dy,
  ]);

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: scrimOpacity.value,
  }));

  const crestStyle = useAnimatedStyle(() => ({
    opacity: crestOpacity.value,
    transform: [
      { translateX: crestX.value },
      { translateY: crestY.value },
      { scale: crestScale.value },
    ],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity: haloOpacity.value,
    transform: [{ scale: haloScale.value }],
  }));

  const accent = isWin ? palette.emerald : palette.error;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Matte Focus Scrim */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          styles.scrim,
          { backgroundColor: scrimColor },
          scrimStyle,
        ]}
      />

      {/* Centered Knight Crest */}
      <View style={[styles.host, { top: badgeTop }]}>
        <Animated.View style={[styles.crestWrap, crestStyle]}>
          <Animated.View
            style={[styles.haloRing, { borderColor: accent }, haloStyle]}
          />

          <View
            style={[
              styles.crest,
              {
                backgroundColor: theme.isDark ? '#141418' : '#FAF8F4',
                borderColor: accent,
              },
            ]}
          >
            <CharacterMascot
              size={78}
              mood={isWin ? 'correct' : 'wrong'}
            />

            <View style={styles.eloRow}>
              <Text style={[styles.eloNum, { color: accent }]}>
                {isWin ? `+${data.eloDelta}` : `${data.eloDelta}`}
              </Text>
              <Text style={[styles.eloTag, { color: theme.textSecondary }]}>
                ELO
              </Text>
            </View>

            <Text style={[styles.captionText, { color: theme.textMuted }]}>
              {isWin && data.streak >= 2
                ? `${data.streak} streak · ${data.seconds.toFixed(1)}s`
                : `${data.seconds.toFixed(1)}s`}
            </Text>
          </View>
        </Animated.View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  scrim: {
    zIndex: 25,
  },
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 35,
  },
  crestWrap: {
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
    borderWidth: 2,
  },
  crest: {
    width: CREST_SIZE,
    height: CREST_SIZE,
    borderRadius: CREST_SIZE / 2,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eloRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginTop: -2,
  },
  eloNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -1.1,
    fontVariant: ['tabular-nums'],
  },
  eloTag: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.2,
  },
  captionText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
});
