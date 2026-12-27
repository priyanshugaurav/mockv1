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
 * Tactile keycap 2x2 option tile with generous vertical proportions, physical
 * bottom lip depth, crisp press-down travel, burst ring on reveal, and shake on miss.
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
            duration: 85,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.spring(popAnim, {
            toValue: 1,
            damping: 12,
            stiffness: 340,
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
          duration: 42,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 6,
          duration: 48,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -3,
          duration: 38,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 38,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [burstAnim, isAnswered, isChosen, isCorrect, popAnim, shakeAnim]);

  let tileBg = isDark ? '#1A191E' : '#FAF8F4';
  let tileBorder = isDark ? '#2E2C35' : '#D9D1C6';
  let tileLip = isDark ? '#0D0C10' : '#C8BEB0';
  let valueColor = theme.textPrimary;
  let subColor = theme.textSecondary;
  let badgeBg = isDark ? '#27252E' : '#ECE6DC';
  let badgeBorder = isDark ? '#3A3743' : '#D6CCC0';
  let badgeColor = isDark ? '#D5D0C8' : '#3C3731';
  let tagLabel: string | null = null;
  let tileOpacity = 1;

  if (isAnswered) {
    if (isCorrect && isChosen) {
      tileBg = isDark ? '#12291E' : '#E5F4EC';
      tileBorder = isDark ? '#3CA368' : '#2E7D4F';
      tileLip = '#1E5B39';
      badgeBg = isDark ? '#3CA368' : '#2E7D4F';
      badgeBorder = badgeBg;
      badgeColor = '#FAF8F4';
      subColor = isDark ? '#6AD095' : '#1F633C';
      tagLabel = practiceMode ? 'YES!' : '+5 ELO';
    } else if (isCorrect) {
      tileBg = isDark ? '#112219' : '#EEF6F1';
      tileBorder = isDark ? '#3CA368' : '#2E7D4F';
      tileLip = isDark ? '#1E5B39' : '#2E7D4F';
      badgeBg = isDark ? '#3CA368' : '#2E7D4F';
      badgeBorder = badgeBg;
      badgeColor = '#FAF8F4';
      subColor = isDark ? '#6AD095' : '#1F633C';
      tagLabel = 'ANSWER';
    } else if (isChosen) {
      tileBg = isDark ? '#281616' : '#F8E9E7';
      tileBorder = isDark ? '#C95A52' : '#A93F39';
      tileLip = isDark ? '#7A2E29' : '#7F2B26';
      badgeBg = isDark ? '#C95A52' : '#A93F39';
      badgeBorder = badgeBg;
      badgeColor = '#FAF8F4';
      subColor = isDark ? '#E1847D' : '#8E322D';
      tagLabel = practiceMode ? 'MISS' : '−2 ELO';
    } else {
      tileOpacity = 0.34;
    }
  }

  const burstScale = burstAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.075],
  });
  const burstOpacity = burstAnim.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0, 0.9, 0],
  });

  const activeHighlight = isAnswered && (isCorrect || isChosen);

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
        onPress={onPress}
        unstable_pressDelay={0}
        style={({ pressed }) => [
          styles.tile,
          {
            backgroundColor: tileBg,
            borderColor: tileBorder,
            borderBottomColor: tileLip,
            borderWidth: activeHighlight ? 1.5 : 1,
            borderBottomWidth: pressed && !isAnswered ? 1 : 3.5,
            transform: [{ translateY: pressed && !isAnswered ? 2.5 : 0 }],
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Option ${letter}: ${value}`}
      >
        <View style={styles.topRow}>
          <View
            style={[
              styles.keycapBadge,
              {
                backgroundColor: badgeBg,
                borderColor: badgeBorder,
              },
            ]}
          >
            {isAnswered && isCorrect ? (
              <CheckIcon size={15} color={badgeColor} strokeWidth={3} />
            ) : isAnswered && isChosen ? (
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
            fontSize={27}
            lineHeight={34}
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
    paddingTop: 15,
    paddingBottom: 16,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  keycapBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
    letterSpacing: 0.2,
  },
  tagLabel: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10,
    letterSpacing: 0.9,
    fontVariant: ['tabular-nums'],
  },
  valueWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingTop: 6,
  },
});
