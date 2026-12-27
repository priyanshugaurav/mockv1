import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { CheckIcon, CloseIcon } from './icons/NavIcons';
import { MathText } from './MathText';
import { ThemePalette } from '../theme/colors';

interface OptionTileProps {
  letter: string;
  value: string;
  width: number;
  height: number;
  theme: ThemePalette;
  isAnswered: boolean;
  isChosen: boolean;
  isCorrect: boolean;
  practiceMode?: boolean;
  onPress: () => void;
}

/**
 * Zero-lag 2x2 option tile running 100% on the Reanimated UI thread:
 * - Instant frame-0 optimistic color flip on `onPress`
 * - Smooth diagonal sheen + micro bounce on right pick
 * - Fluid single-impulse damped spring rebound on wrong pick (no choppy zig-zag)
 */
export const OptionTile = React.memo(function OptionTile({
  letter,
  value,
  width,
  height,
  theme,
  isAnswered,
  isChosen,
  isCorrect,
  practiceMode = false,
  onPress,
}: OptionTileProps) {
  const isDark = theme.isDark;
  const [optimisticPicked, setOptimisticPicked] = useState(false);
  const [prevAnsweredProp, setPrevAnsweredProp] = useState(isAnswered);

  if (isAnswered !== prevAnsweredProp) {
    setPrevAnsweredProp(isAnswered);
    if (!isAnswered && optimisticPicked) {
      setOptimisticPicked(false);
    }
  }

  const effectiveAnswered = isAnswered || optimisticPicked;
  const effectiveChosen = isChosen || optimisticPicked;

  const tileScale = useSharedValue(1);
  const shakeX = useSharedValue(0);
  const shimmerP = useSharedValue(0);
  const prevEffectiveRef = useRef(false);

  useEffect(() => {
    const justAnswered = effectiveAnswered && !prevEffectiveRef.current;
    prevEffectiveRef.current = effectiveAnswered;

    if (!justAnswered) return;

    if (effectiveChosen && isCorrect) {
      shimmerP.value = 0;
      tileScale.value = withSequence(
        withTiming(1.03, { duration: 60, easing: Easing.out(Easing.cubic) }),
        withTiming(1, { duration: 110, easing: Easing.out(Easing.cubic) })
      );
      shimmerP.value = withTiming(1, {
        duration: 320,
        easing: Easing.out(Easing.cubic),
      });
    } else if (effectiveChosen && !isCorrect) {
      shimmerP.value = 0;
      tileScale.value = withSequence(
        withTiming(0.975, { duration: 65, easing: Easing.out(Easing.cubic) }),
        withTiming(1, { duration: 150, easing: Easing.out(Easing.cubic) })
      );
      // Single fluid damped spring rebound — completely UI-thread, zero choppy reversals
      shakeX.value = withSequence(
        withTiming(-7, { duration: 60, easing: Easing.out(Easing.quad) }),
        withSpring(0, { damping: 9, stiffness: 360, mass: 0.6 })
      );
      shimmerP.value = withTiming(1, {
        duration: 300,
        easing: Easing.out(Easing.cubic),
      });
    }
  }, [effectiveAnswered, effectiveChosen, isCorrect, shakeX, shimmerP, tileScale]);

  const cardAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }, { scale: tileScale.value }],
  }));

  const shimmerStyle = useAnimatedStyle(() => {
    const p = shimmerP.value;
    const opacity =
      p === 0 ? 0 : p < 0.16 ? p / 0.16 : Math.max(0, (1 - p) / 0.84);
    return {
      opacity,
      transform: [
        { translateX: -width * 0.9 + p * (width * 2.15) },
        { rotate: '22deg' },
      ],
    };
  });

  const handlePress = () => {
    if (effectiveAnswered) return;
    setOptimisticPicked(true);
    onPress();
  };

  let tileBg = isDark ? 'rgba(255, 255, 255, 0.042)' : '#FAF8F4';
  let tileBorder = isDark ? 'rgba(255, 255, 255, 0.095)' : '#D9D1C6';
  let valueColor = theme.textPrimary;
  let subColor = theme.textSecondary;
  let badgeBg = isDark ? 'rgba(255, 255, 255, 0.085)' : '#ECE6DC';
  let badgeColor = isDark ? '#DEDAD3' : '#3C3731';
  let tagLabel: string | null = null;
  let tileOpacity = 1;

  if (effectiveAnswered) {
    if (isCorrect && effectiveChosen) {
      tileBg = isDark ? 'rgba(60, 163, 104, 0.17)' : '#E5F4EC';
      tileBorder = isDark ? '#3CA368' : '#2E7D4F';
      badgeBg = isDark ? '#3CA368' : '#2E7D4F';
      badgeColor = '#FAF8F4';
      subColor = isDark ? '#6AD095' : '#1F633C';
      tagLabel = practiceMode ? 'RIGHT' : '+5 ELO';
    } else if (isCorrect) {
      tileBg = isDark ? 'rgba(60, 163, 104, 0.10)' : '#EEF6F1';
      tileBorder = isDark ? '#3CA368' : '#2E7D4F';
      badgeBg = isDark ? '#3CA368' : '#2E7D4F';
      badgeColor = '#FAF8F4';
      subColor = isDark ? '#6AD095' : '#1F633C';
      tagLabel = 'ANSWER';
    } else if (effectiveChosen) {
      tileBg = isDark ? 'rgba(201, 90, 82, 0.16)' : '#F8E9E7';
      tileBorder = isDark ? '#C95A52' : '#A93F39';
      badgeBg = isDark ? '#C95A52' : '#A93F39';
      badgeColor = '#FAF8F4';
      subColor = isDark ? '#E1847D' : '#8E322D';
      tagLabel = practiceMode ? 'WRONG' : '−2 ELO';
    } else {
      tileOpacity = 0.36;
    }
  }

  const activeHighlight = effectiveAnswered && (isCorrect || effectiveChosen);

  return (
    <Animated.View
      style={[
        { width, height, opacity: tileOpacity },
        cardAnimStyle,
      ]}
    >
      <Pressable
        onPress={handlePress}
        unstable_pressDelay={0}
        pressRetentionOffset={{ top: 12, bottom: 12, left: 12, right: 12 }}
        style={({ pressed }) => [
          styles.tile,
          {
            backgroundColor: tileBg,
            borderColor: tileBorder,
            borderWidth: activeHighlight ? 1.5 : 1,
            transform: [{ scale: pressed && !effectiveAnswered ? 0.975 : 1 }],
            opacity: pressed && !effectiveAnswered ? 0.78 : 1,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Option ${letter}: ${value}`}
      >
        {/* Clipped diagonal sheen sweeping smoothly across chosen tile */}
        {effectiveAnswered && effectiveChosen ? (
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.shimmerClip]}
          >
            <Animated.View
              style={[
                styles.shimmerBeam,
                {
                  backgroundColor: isCorrect
                    ? isDark
                      ? 'rgba(124, 232, 170, 0.22)'
                      : 'rgba(255, 255, 255, 0.65)'
                    : isDark
                      ? 'rgba(225, 110, 102, 0.16)'
                      : 'rgba(180, 68, 60, 0.12)',
                },
                shimmerStyle,
              ]}
            />
          </View>
        ) : null}

        <View style={styles.topRow}>
          <View style={[styles.letterBadge, { backgroundColor: badgeBg }]}>
            {effectiveAnswered && isCorrect ? (
              <CheckIcon size={15} color={badgeColor} strokeWidth={3} />
            ) : effectiveAnswered && effectiveChosen ? (
              <CloseIcon size={13.5} color={badgeColor} strokeWidth={2.7} />
            ) : (
              <Text style={[styles.letter, { color: badgeColor }]}>
                {letter}
              </Text>
            )}
          </View>

          {tagLabel ? (
            <Text style={[styles.tagLabel, { color: subColor }]}>
              {tagLabel}
            </Text>
          ) : null}
        </View>

        <View style={styles.valueWrap}>
          <MathText
            text={value}
            color={valueColor}
            fontSize={25}
            lineHeight={32}
            mathMode
            bold
          />
        </View>
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 15,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  shimmerClip: {
    overflow: 'hidden',
    borderRadius: 19,
  },
  shimmerBeam: {
    position: 'absolute',
    top: -40,
    bottom: -40,
    left: 0,
    width: 34,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  letterBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
  },
  tagLabel: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: 0.7,
    fontVariant: ['tabular-nums'],
  },
  valueWrap: {
    justifyContent: 'flex-end',
  },
});
