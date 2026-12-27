import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { CharacterMascot } from '../CharacterMascot';
import { ThemePalette } from '../../theme/colors';
import { getGamePalette, SNAP_EASE } from './feedGameShared';

export interface FeedReactionData {
  isCorrect: boolean;
  eloDelta: number;
  seconds: number;
}

interface FeedReactionBadgeProps {
  reaction: FeedReactionData;
  theme: ThemePalette;
}

/**
 * Compact reaction badge shown strictly after a FEED card resolves (never
 * rendered as a static mascot while unanswered).
 */
export const FeedReactionBadge = React.memo(function FeedReactionBadge({
  reaction,
  theme,
}: FeedReactionBadgeProps) {
  const palette = useMemo(() => getGamePalette(theme), [theme]);
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    progress.value = withTiming(1, { duration: 150, easing: SNAP_EASE });
  }, [progress, reaction.isCorrect, reaction.seconds]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateY: (1 - progress.value) * 6 },
      { scale: 0.92 + progress.value * 0.08 },
    ],
  }));

  const accent = reaction.isCorrect ? palette.emerald : palette.error;
  const bg = reaction.isCorrect ? palette.emeraldBg : palette.errorBg;
  const deltaText =
    reaction.eloDelta >= 0
      ? `+${reaction.eloDelta} ELO`
      : `${reaction.eloDelta} ELO`;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.pill,
        {
          backgroundColor: bg,
          borderColor: accent,
        },
        animStyle,
      ]}
      accessibilityLiveRegion="polite"
    >
      <View style={styles.mascotBox}>
        <CharacterMascot
          size={30}
          mood={reaction.isCorrect ? 'correct' : 'wrong'}
        />
      </View>

      <Text style={[styles.verdict, { color: accent }]}>
        {reaction.isCorrect ? 'Nice' : 'Missed'}
      </Text>

      <Text style={[styles.sep, { color: palette.textMuted }]}>·</Text>

      <Text style={[styles.elo, { color: palette.textPrimary }]}>
        {deltaText}
      </Text>

      <Text style={[styles.sep, { color: palette.textMuted }]}>·</Text>

      <Text style={[styles.time, { color: palette.textSecondary }]}>
        {reaction.seconds.toFixed(1)}s
      </Text>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    height: 36,
    paddingLeft: 6,
    paddingRight: 12,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 10,
  },
  mascotBox: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  verdict: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
    letterSpacing: 0.2,
  },
  sep: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  elo: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  time: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
});
