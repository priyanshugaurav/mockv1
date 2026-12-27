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
import { hapticDopamineMiss, hapticDopamineWin } from '../../utils/haptics';
import { getGamePalette } from './feedGameShared';

export interface FeedCelebrationData {
  key: string;
  correct: boolean;
  eloDelta: number;
  seconds: number;
  streak: number;
  delayMs?: number;
}

interface FeedKnightCelebrationProps {
  data: FeedCelebrationData;
  theme: ThemePalette;
  scrimColor: string;
  badgeTop: number;
  targetOffset: { dx: number; dy: number };
  onLanded: () => void;
}

const CREST_SIZE = 186;

/**
 * Stutter-free, staggered 100% UI-thread celebration:
 * 1. Waits `delayMs` so the option tile / drill reveal finishes landing cleanly first
 * 2. Soft focus scrim dims + Knight crest springs in + delicate hardware haptic tick
 * 3. Knight crest gently fades at center while a crisp `+5`/`−2` pill glides
 *    directly onto the fixed-height `#id` ELO slot.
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
  const enterDelay = data.delayMs ?? 210;

  const scrimOpacity = useSharedValue(0);
  const crestOpacity = useSharedValue(0);
  const crestScale = useSharedValue(0.76);
  const crestY = useSharedValue(14);
  const crestShakeX = useSharedValue(0);
  const haloScale = useSharedValue(0.88);
  const haloOpacity = useSharedValue(0);

  // Detached clean pill that glides straight to fixed `#id` slot
  const pillOpacity = useSharedValue(0);
  const pillScale = useSharedValue(0.9);
  const pillX = useSharedValue(0);
  const pillY = useSharedValue(0);

  useEffect(() => {
    let active = true;
    const smoothOut = Easing.out(Easing.cubic);
    const glideCurve = Easing.bezier(0.25, 0.85, 0.3, 1);

    // Phase A: Let option tile reveal land first, then trigger Knight + light haptic
    const hapticTimer = setTimeout(() => {
      if (!active) return;
      if (isWin) hapticDopamineWin();
      else hapticDopamineMiss();
    }, enterDelay + 30);

    scrimOpacity.value = withDelay(
      enterDelay,
      withTiming(1, { duration: 190, easing: smoothOut })
    );
    crestOpacity.value = withDelay(
      enterDelay,
      withTiming(1, { duration: 150, easing: smoothOut })
    );
    crestScale.value = withDelay(
      enterDelay,
      withSpring(1, { damping: 17, stiffness: 250, mass: 0.78 })
    );
    crestY.value = withDelay(
      enterDelay,
      withSpring(0, { damping: 18, stiffness: 240, mass: 0.78 })
    );

    haloOpacity.value = withDelay(
      enterDelay,
      withSequence(
        withTiming(0.5, { duration: 140, easing: smoothOut }),
        withTiming(0, { duration: 460, easing: Easing.out(Easing.quad) })
      )
    );
    haloScale.value = withDelay(
      enterDelay,
      withTiming(1.34, { duration: 580, easing: smoothOut })
    );

    if (!isWin) {
      crestShakeX.value = withDelay(
        enterDelay + 40,
        withSequence(
          withTiming(-6, { duration: 42 }),
          withTiming(6, { duration: 46 }),
          withTiming(-3, { duration: 38 }),
          withTiming(0, { duration: 38 })
        )
      );
    }

    // Phase B: Hold calmly, then dissolve Knight gently while `+5` pill glides to `#id`
    const releaseAt = enterDelay + 880;
    const glideMs = 290;

    const releaseTimer = setTimeout(() => {
      if (!active) return;

      // Lift scrim smoothly
      scrimOpacity.value = withTiming(0, { duration: 220, easing: smoothOut });

      // Gentle in-place fade for the Knight crest (never shrinks into pixel mush)
      crestScale.value = withTiming(0.84, { duration: 180, easing: smoothOut });
      crestOpacity.value = withTiming(0, { duration: 170, easing: smoothOut });

      // Crisp pill detaches and glides smoothly onto fixed `#id` slot
      pillOpacity.value = withSequence(
        withTiming(1, { duration: 50 }),
        withDelay(glideMs - 90, withTiming(0, { duration: 90 }))
      );
      pillScale.value = withSequence(
        withTiming(1.12, { duration: 90, easing: smoothOut }),
        withTiming(0.88, { duration: glideMs - 90, easing: glideCurve })
      );
      pillX.value = withTiming(targetOffset.dx, {
        duration: glideMs,
        easing: glideCurve,
      });
      pillY.value = withTiming(targetOffset.dy, {
        duration: glideMs,
        easing: glideCurve,
      });
    }, releaseAt);

    const doneTimer = setTimeout(() => {
      if (active) onLanded();
    }, releaseAt + glideMs);

    return () => {
      active = false;
      clearTimeout(hapticTimer);
      clearTimeout(releaseTimer);
      clearTimeout(doneTimer);
    };
  }, [
    crestOpacity,
    crestScale,
    crestShakeX,
    crestY,
    enterDelay,
    haloOpacity,
    haloScale,
    isWin,
    onLanded,
    pillOpacity,
    pillScale,
    pillX,
    pillY,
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
      { translateX: crestShakeX.value },
      { translateY: crestY.value },
      { scale: crestScale.value },
    ],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity: haloOpacity.value,
    transform: [{ scale: haloScale.value }],
  }));

  const pillStyle = useAnimatedStyle(() => ({
    opacity: pillOpacity.value,
    transform: [
      { translateX: pillX.value },
      { translateY: pillY.value },
      { scale: pillScale.value },
    ],
  }));

  const accent = isWin ? palette.emerald : palette.error;
  const pillBg = isWin ? palette.emeraldBg : palette.errorBg;
  const deltaStr = isWin ? `+${data.eloDelta}` : `${data.eloDelta}`;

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

      {/* Centered Knight Crest + Gliding ELO Pill */}
      <View style={[styles.host, { top: badgeTop }]}>
        <View style={styles.crestWrap}>
          <Animated.View style={[styles.crestInnerHost, crestStyle]}>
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
                size={76}
                mood={isWin ? 'correct' : 'wrong'}
              />

              <View style={styles.eloRow}>
                <Text style={[styles.eloNum, { color: accent }]}>
                  {deltaStr}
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

          {/* Compact Floating Pill gliding smoothly onto fixed `#id` slot */}
          <Animated.View
            style={[
              styles.glidePill,
              {
                backgroundColor: pillBg,
                borderColor: accent,
              },
              pillStyle,
            ]}
          >
            <Text style={[styles.glidePillText, { color: accent }]}>
              {deltaStr}
            </Text>
          </Animated.View>
        </View>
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
  crestInnerHost: {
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
  glidePill: {
    position: 'absolute',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  glidePillText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
    letterSpacing: 0.2,
    fontVariant: ['tabular-nums'],
  },
});
