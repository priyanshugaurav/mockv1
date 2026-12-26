import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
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
 * Instant-response 2x2 option tile with crisp pop & burst ring on answer
 * reveal and zero scroll-hold delay. Supports a calmer, ELO-free practiceMode.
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
  const [popAnim] = useState(() => new Animated.Value(1));
  const [shakeAnim] = useState(() => new Animated.Value(0));
  const [burstAnim] = useState(() => new Animated.Value(0));
  const prevAnsweredRef = useRef(false);

  useEffect(() => {
    const justAnswered = isAnswered && !prevAnsweredRef.current;
    prevAnsweredRef.current = isAnswered;

    if (!justAnswered) return;

    if (isChosen && isCorrect) {
      burstAnim.setValue(0);
      Animated.parallel([
        Animated.sequence([
          Animated.timing(popAnim, {
            toValue: 1.045,
            duration: 90,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.spring(popAnim, {
            toValue: 1,
            damping: 14,
            stiffness: 320,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(burstAnim, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    } else if (isChosen && !isCorrect) {
      Animated.sequence([
        Animated.timing(shakeAnim, {
          toValue: -6,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 6,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 45,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [burstAnim, isAnswered, isChosen, isCorrect, popAnim, shakeAnim]);

  const surfaceTint = practiceMode
    ? theme.isDark
      ? 'rgba(255, 255, 255, 0.055)'
      : '#FFFFFF'
    : theme.isDark
      ? 'rgba(255, 255, 255, 0.045)'
      : 'rgba(30, 27, 24, 0.04)';

  let tileBg = surfaceTint;
  let tileBorder = practiceMode
    ? theme.isDark
      ? 'rgba(255, 255, 255, 0.10)'
      : '#E6DFD5'
    : theme.border;
  let valueColor = theme.textPrimary;
  let subColor = theme.textSecondary;
  let badgeBg = theme.isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(30, 27, 24, 0.07)';
  let badgeColor = theme.textPrimary;
  let cornerTag: string | null = null;
  let statusText: string | null = null;
  let tileOpacity = 1;

  if (isAnswered) {
    if (isCorrect && isChosen) {
      tileBg = theme.isDark
        ? 'rgba(46, 125, 79, 0.24)'
        : 'rgba(46, 125, 79, 0.12)';
      tileBorder = theme.isDark ? '#43A06A' : '#2E7D4F';
      badgeBg = theme.isDark ? '#43A06A' : '#2E7D4F';
      badgeColor = '#FAF8F4';
      subColor = theme.isDark ? '#6AD095' : '#2E7D4F';
      cornerTag = practiceMode ? null : '+5 ELO';
      statusText = practiceMode ? 'Nice!' : 'Correct';
    } else if (isCorrect) {
      tileBg = theme.isDark
        ? 'rgba(46, 125, 79, 0.15)'
        : 'rgba(46, 125, 79, 0.08)';
      tileBorder = theme.isDark ? '#43A06A' : '#2E7D4F';
      badgeBg = theme.isDark ? '#43A06A' : '#2E7D4F';
      badgeColor = '#FAF8F4';
      subColor = theme.isDark ? '#6AD095' : '#2E7D4F';
      statusText = practiceMode ? 'Answer' : 'Right answer';
    } else if (isChosen) {
      tileBg = theme.isDark
        ? 'rgba(168, 88, 79, 0.20)'
        : 'rgba(148, 76, 68, 0.10)';
      tileBorder = theme.isDark ? '#D47B70' : theme.accentCrimson;
      badgeBg = theme.isDark ? '#D47B70' : theme.accentCrimson;
      badgeColor = '#FAF8F4';
      subColor = theme.isDark ? '#E39A90' : theme.accentCrimson;
      cornerTag = practiceMode ? null : '−2 ELO';
      statusText = practiceMode ? 'Not quite' : 'Incorrect';
    } else {
      tileOpacity = 0.52;
    }
  }

  const burstScale = burstAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.06],
  });
  const burstOpacity = burstAnim.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0, 0.85, 0],
  });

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
            borderColor: '#2E7D4F',
            opacity: burstOpacity,
            transform: [{ scale: burstScale }],
          },
        ]}
      />

      <Pressable
        onPress={onPress}
        unstable_pressDelay={0}
        style={({ pressed }) => [
          styles.tile,
          {
            backgroundColor: tileBg,
            borderColor: tileBorder,
            borderWidth: isAnswered && (isCorrect || isChosen) ? 1.5 : 1,
            opacity: pressed && !isAnswered ? 0.72 : 1,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Option ${letter}: ${value}`}
      >
        <View style={styles.topRow}>
          <View style={[styles.badge, { backgroundColor: badgeBg }]}>
            {isAnswered && isCorrect ? (
              <CheckIcon size={16} color={badgeColor} strokeWidth={2.8} />
            ) : isAnswered && isChosen ? (
              <CloseIcon size={14} color={badgeColor} strokeWidth={2.5} />
            ) : (
              <Text style={[styles.letter, { color: badgeColor }]}>
                {letter}
              </Text>
            )}
          </View>

          {cornerTag ? (
            <View
              style={[
                styles.deltaChip,
                {
                  backgroundColor: isCorrect
                    ? 'rgba(46, 125, 79, 0.16)'
                    : 'rgba(168, 88, 79, 0.16)',
                },
              ]}
            >
              <Text style={[styles.deltaChipText, { color: subColor }]}>
                {cornerTag}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.textStack}>
          <MathText
            text={value}
            color={valueColor}
            fontSize={25}
            lineHeight={32}
            mathMode
            bold
          />
          {statusText ? (
            <Text
              style={[styles.caption, { color: subColor }]}
              numberOfLines={1}
            >
              {statusText}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  burstRing: {
    borderRadius: 23,
    borderWidth: 2,
  },
  tile: {
    flex: 1,
    borderRadius: 22,
    padding: 16,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
  },
  deltaChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  deltaChipText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    letterSpacing: 0.3,
  },
  textStack: {
    gap: 3,
  },
  caption: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
  },
});