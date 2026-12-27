import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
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
 * Zero-lag 2x2 option tile: flips its own visual selection optimistically on the
 * exact frame `onPress` fires (never waiting on parent/App root re-renders),
 * while keeping `onPress` commit semantics so vertical scrolling never misfires.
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

  const [popAnim] = useState(() => new Animated.Value(1));
  const [shakeAnim] = useState(() => new Animated.Value(0));
  const [burstAnim] = useState(() => new Animated.Value(0));
  const prevEffectiveRef = useRef(false);

  useEffect(() => {
    const justAnswered = effectiveAnswered && !prevEffectiveRef.current;
    prevEffectiveRef.current = effectiveAnswered;

    if (!justAnswered) return;

    if (effectiveChosen && isCorrect) {
      burstAnim.setValue(0);
      Animated.parallel([
        Animated.sequence([
          Animated.timing(popAnim, {
            toValue: 1.035,
            duration: 60,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(popAnim, {
            toValue: 1,
            duration: 95,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(burstAnim, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    } else if (effectiveChosen && !isCorrect) {
      Animated.sequence([
        Animated.timing(shakeAnim, {
          toValue: -5,
          duration: 32,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 5,
          duration: 36,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -2,
          duration: 30,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 30,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [burstAnim, effectiveAnswered, effectiveChosen, isCorrect, popAnim, shakeAnim]);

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
      tagLabel = practiceMode ? 'NICE' : '+5 ELO';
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
      tagLabel = practiceMode ? 'MISS' : '−2 ELO';
    } else {
      tileOpacity = 0.36;
    }
  }

  const burstScale = burstAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.065],
  });
  const burstOpacity = burstAnim.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0, 0.85, 0],
  });

  const activeHighlight = effectiveAnswered && (isCorrect || effectiveChosen);

  return (
    <Animated.View
      style={{
        width,
        height,
        opacity: tileOpacity,
        transform: [{ translateX: shakeAnim }, { scale: popAnim }],
      }}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.burstRing,
          {
            borderColor: isDark ? '#3CA368' : '#2E7D4F',
            opacity: burstOpacity,
            transform: [{ scale: burstScale }],
          },
        ]}
      />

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
  burstRing: {
    borderRadius: 21,
    borderWidth: 2,
  },
  tile: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 15,
    justifyContent: 'space-between',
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
    fontSize: 10.5,
    letterSpacing: 0.9,
    fontVariant: ['tabular-nums'],
  },
  valueWrap: {
    justifyContent: 'flex-end',
  },
});
