import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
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
  onLanded: () => void;
}

const CREST_SIZE = 186;

/**
 * Feather-light, 100% UI-thread Reanimated Knight celebration:
 * - Waits briefly until OptionTile/drill reveal lands cleanly
 * - Smooth matte focus scrim + crisp Knight crest pop in place
 * - Clean fade/settle dissolve right in place (zero erratic flight toward variable `#id`)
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
  const crestOpacity = useSharedValue(0);
  const crestScale = useSharedValue(0.84);
  const crestY = useSharedValue(10);
  const crestX = useSharedValue(0);
  const haloScale = useSharedValue(0.9);
  const haloOpacity = useSharedValue(0);

  useEffect(() => {
    let active = true;
    const easeOut = Easing.out(Easing.cubic);

    scrimOpacity.value = withTiming(1, { duration: 150, easing: easeOut });
    crestOpacity.value = withTiming(1, { duration: 150, easing: easeOut });
    crestScale.value = withTiming(1, { duration: 170, easing: easeOut });
    crestY.value = withTiming(0, { duration: 170, easing: easeOut });

    if (isWin) {
      haloOpacity.value = withSequence(
        withTiming(0.48, { duration: 130, easing: easeOut }),
        withTiming(0, { duration: 420, easing: easeOut })
      );
      haloScale.value = withTiming(1.3, { duration: 540, easing: easeOut });
    } else {
      crestX.value = withSequence(
        withTiming(-6, { duration: 36 }),
        withTiming(6, { duration: 42 }),
        withTiming(-3, { duration: 34 }),
        withTiming(0, { duration: 34 })
      );
    }

    const holdMs = 780;
    const exitMs = 200;

    const exitTimer = setTimeout(() => {
      if (!active) return;
      scrimOpacity.value = withTiming(0, { duration: exitMs, easing: easeOut });
      crestOpacity.value = withTiming(0, { duration: exitMs, easing: easeOut });
      crestScale.value = withTiming(1.06, { duration: exitMs, easing: easeOut });
      crestY.value = withTiming(-6, { duration: exitMs, easing: easeOut });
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
    crestOpacity,
    crestScale,
    crestX,
    crestY,
    haloOpacity,
    haloScale,
    isWin,
    onLanded,
    scrimOpacity,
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
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          styles.scrim,
          { backgroundColor: scrimColor },
          scrimStyle,
        ]}
      />

      <View style={[styles.host, { top: badgeTop }]}>
        <Animated.View style={[styles.crestWrap, crestStyle]}>
          {isWin ? (
            <Animated.View
              style={[styles.haloRing, { borderColor: accent }, haloStyle]}
            />
          ) : null}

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
    borderWidth: 2,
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
