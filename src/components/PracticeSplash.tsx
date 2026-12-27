import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { CharacterMascot } from './CharacterMascot';
import { CrownIcon } from './icons/NavIcons';
import { LangCode } from './LanguageSwitcher';
import { ThemePalette } from '../theme/colors';

interface PracticeSplashProps {
  theme: ThemePalette;
  topicCount: number;
  language: LangCode;
  modeTitle?: string;
  modeKicker?: string;
  slideX: Animated.AnimatedInterpolation<number>;
  passThroughTouches?: boolean;
  onReadyToHandoff: () => void;
}

const RING_SIZE = 188;
const STROKE_WIDTH = 3;
const RADIUS = (RING_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const BAR_WIDTH = 180;

/**
 * Branded Arena splash screen: displays the large Knight crest inside a crimson
 * sweeping ring for ~1.35s, then slides off-screen in lockstep with PracticeScreen.
 */
export function PracticeSplash({
  theme,
  topicCount,
  language,
  modeTitle = 'Entering Arena',
  modeKicker = 'DAILY DRILL · +25 ELO',
  slideX,
  passThroughTouches = false,
  onReadyToHandoff,
}: PracticeSplashProps) {
  const [enterAnim] = useState(() => new Animated.Value(0));
  const [ringSpin] = useState(() => new Animated.Value(0));
  const [barProgress] = useState(() => new Animated.Value(0));
  const [crestPulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let active = true;

    const spinAnim = Animated.loop(
      Animated.timing(ringSpin, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    spinAnim.start();

    Animated.parallel([
      Animated.timing(enterAnim, {
        toValue: 1,
        duration: 165,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(crestPulse, {
          toValue: 1,
          duration: 680,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(crestPulse, {
          toValue: 0,
          duration: 680,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(barProgress, {
        toValue: 1,
        duration: 1360,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (active && finished) {
        onReadyToHandoff();
      }
    });

    return () => {
      active = false;
      spinAnim.stop();
    };
  }, [barProgress, crestPulse, enterAnim, onReadyToHandoff, ringSpin]);

  const spinRotate = ringSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const barTranslateX = barProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [-BAR_WIDTH, 0],
  });

  const enterScale = enterAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1],
  });

  const medalScale = crestPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.05],
  });

  return (
    <Animated.View
      pointerEvents={passThroughTouches ? 'none' : 'auto'}
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        {
          opacity: enterAnim,
          transform: [{ translateX: slideX }, { scale: enterScale }],
        },
      ]}
    >
      <View style={styles.centerBlock}>
        {/* Crest Emblem + Sweeping Halo Ring */}
        <View style={styles.ringWrap}>
          <Svg width={RING_SIZE} height={RING_SIZE} style={styles.svgBase}>
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RADIUS}
              stroke={theme.track}
              strokeWidth={STROKE_WIDTH}
              fill="none"
            />
          </Svg>

          <Animated.View
            style={[
              styles.spinnerLayer,
              { transform: [{ rotate: spinRotate }] },
            ]}
          >
            <Svg width={RING_SIZE} height={RING_SIZE}>
              <Circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RADIUS}
                stroke={theme.accentCrimson}
                strokeWidth={STROKE_WIDTH + 0.5}
                strokeLinecap="round"
                strokeDasharray={`${CIRCUMFERENCE * 0.34} ${CIRCUMFERENCE * 0.66}`}
                fill="none"
              />
            </Svg>
          </Animated.View>

          <Animated.View
            style={[
              styles.medallion,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                transform: [{ scale: medalScale }],
              },
            ]}
          >
            <CharacterMascot size={128} />
          </Animated.View>
        </View>

        {/* Minimal Arena Title & Session Context */}
        <View style={styles.textBlock}>
          <View style={styles.kickerRow}>
            <CrownIcon size={14} color={theme.accentCrimson} />
            <Text style={[styles.kickerText, { color: theme.accentCrimson }]}>
              {modeKicker}
            </Text>
          </View>

          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {modeTitle}
          </Text>

          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {`${topicCount} Topics · ${language} · Unlimited PYQs`}
          </Text>
        </View>

        {/* Sleek Horizontal Sweep Bar */}
        <View style={[styles.barTrack, { backgroundColor: theme.track }]}>
          <Animated.View
            style={[
              styles.barFill,
              {
                backgroundColor: theme.accentCrimson,
                transform: [{ translateX: barTranslateX }],
              },
            ]}
          />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  centerBlock: {
    alignItems: 'center',
  },
  ringWrap: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  svgBase: {
    position: 'absolute',
  },
  spinnerLayer: {
    position: 'absolute',
    width: RING_SIZE,
    height: RING_SIZE,
  },
  medallion: {
    width: 154,
    height: 154,
    borderRadius: 77,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    alignItems: 'center',
    marginTop: 32,
    gap: 8,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  kickerText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    letterSpacing: 1.6,
  },
  title: {
    fontSize: 28,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_500Medium',
    letterSpacing: 0.1,
  },
  barTrack: {
    marginTop: 28,
    width: BAR_WIDTH,
    height: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  barFill: {
    width: BAR_WIDTH,
    height: 4,
    borderRadius: 999,
  },
});
