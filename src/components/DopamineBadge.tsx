import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { CharacterMascot } from './CharacterMascot';
import { ThemePalette } from '../theme/colors';
import { hapticSuccess, hapticWarning } from '../utils/haptics';

export interface CelebrationData {
  key: string;
  correct: boolean;
  eloDelta: number;
  seconds: number;
  percentileBeaten: number;
  avgSeconds: number;
}

interface DopamineBadgeProps {
  data: CelebrationData;
  theme: ThemePalette;
  targetOffset: { dx: number; dy: number };
  onCollapseStart: () => void;
  onLanded: () => void;
}

const BADGE_SIZE = 224;
const STROKE = 3.5;
const RADIUS = (BADGE_SIZE - STROKE - 4) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Minimal heraldic Knight crest medallion celebrating +ELO or signaling -ELO
 * cleanly within the obsidian/parchment theme before collapsing into question stats.
 */
export function DopamineBadge({
  data,
  theme,
  targetOffset,
  onCollapseStart,
  onLanded,
}: DopamineBadgeProps) {
  const [popAnim] = useState(() => new Animated.Value(0));
  const [windUpAnim] = useState(() => new Animated.Value(1));
  const [flyAnim] = useState(() => new Animated.Value(0));
  const [haloBurst] = useState(() => new Animated.Value(0));
  const [numPop] = useState(() => new Animated.Value(1));
  const [shakeAnim] = useState(() => new Animated.Value(0));
  const [ringSpin] = useState(() => new Animated.Value(0));
  const [displayElo, setDisplayElo] = useState(() =>
    data.correct ? 0 : data.eloDelta
  );

  useEffect(() => {
    let active = true;

    if (data.correct) hapticSuccess();
    else hapticWarning();

    Animated.parallel([
      Animated.spring(popAnim, {
        toValue: 1,
        damping: 14,
        stiffness: 195,
        useNativeDriver: true,
      }),
      Animated.timing(haloBurst, {
        toValue: 1,
        duration: 740,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: true,
      }),
      Animated.timing(ringSpin, {
        toValue: data.correct ? 1 : -0.4,
        duration: 1000,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: true,
      }),
    ]).start();

    if (!data.correct) {
      Animated.sequence([
        Animated.timing(shakeAnim, {
          toValue: -7,
          duration: 55,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 7,
          duration: 55,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -4,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 50,
          useNativeDriver: true,
        }),
      ]).start();
    }

    let countTimer: ReturnType<typeof setInterval> | null = null;
    if (data.correct && data.eloDelta > 0) {
      let step = 0;
      countTimer = setInterval(() => {
        if (!active) return;
        step += 1;
        setDisplayElo(step);
        numPop.setValue(1.14);
        Animated.spring(numPop, {
          toValue: 1,
          damping: 12,
          stiffness: 290,
          useNativeDriver: true,
        }).start();
        if (step >= data.eloDelta && countTimer) {
          clearInterval(countTimer);
          countTimer = null;
        }
      }, 95);
    }

    const holdTimer = setTimeout(() => {
      if (!active) return;
      onCollapseStart();

      Animated.sequence([
        Animated.timing(windUpAnim, {
          toValue: 1.06,
          duration: 95,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
          useNativeDriver: true,
        }),
        Animated.parallel([
          Animated.timing(windUpAnim, {
            toValue: 0.14,
            duration: 380,
            easing: Easing.bezier(0.4, 0, 0.2, 1),
            useNativeDriver: true,
          }),
          Animated.timing(flyAnim, {
            toValue: 1,
            duration: 380,
            easing: Easing.bezier(0.4, 0, 0.2, 1),
            useNativeDriver: true,
          }),
        ]),
      ]).start(({ finished }) => {
        if (active && finished) {
          onLanded();
        }
      });
    }, 1950);

    return () => {
      active = false;
      clearTimeout(holdTimer);
      if (countTimer) clearInterval(countTimer);
    };
  }, [
    data,
    flyAnim,
    haloBurst,
    numPop,
    onCollapseStart,
    onLanded,
    popAnim,
    ringSpin,
    shakeAnim,
    windUpAnim,
  ]);

  const accentColor = data.correct ? '#2E7D4F' : theme.accentCrimson;
  const arcFraction = data.correct
    ? Math.max(0.32, data.percentileBeaten / 100)
    : 0.22;

  const spinRotate = ringSpin.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-115deg', '-90deg', '45deg'],
  });

  const opacity = Animated.multiply(
    popAnim,
    flyAnim.interpolate({
      inputRange: [0, 0.78, 1],
      outputRange: [1, 0.92, 0],
    })
  );

  const entryScale = popAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.46, 1],
  });
  const combinedScale = Animated.multiply(entryScale, windUpAnim);

  const translateX = Animated.add(
    shakeAnim,
    flyAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0, targetOffset.dx],
    })
  );

  const translateY = Animated.add(
    popAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [26, 0],
    }),
    flyAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0, targetOffset.dy],
    })
  );

  const haloScale = haloBurst.interpolate({
    inputRange: [0, 1],
    outputRange: [0.86, 1.38],
  });
  const haloOpacity = haloBurst.interpolate({
    inputRange: [0, 0.22, 1],
    outputRange: [0, 0.42, 0],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrapper,
        {
          opacity,
          transform: [{ translateX }, { translateY }, { scale: combinedScale }],
        },
      ]}
    >
      {/* Subtle Concentric Burst Halo */}
      <Animated.View
        style={[
          styles.haloRing,
          {
            borderColor: accentColor,
            opacity: haloOpacity,
            transform: [{ scale: haloScale }],
          },
        ]}
      />

      <View
        style={[
          styles.circleCard,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
      >
        {/* Minimal Inner Hairline Crest Circle */}
        <View
          style={[
            styles.innerHairline,
            {
              borderColor: theme.isDark
                ? 'rgba(255, 255, 255, 0.06)'
                : 'rgba(30, 27, 24, 0.07)',
            },
          ]}
        />

        {/* Outer Ring Track + Directional Arc */}
        <Svg width={BADGE_SIZE} height={BADGE_SIZE} style={styles.ringSvg}>
          <Circle
            cx={BADGE_SIZE / 2}
            cy={BADGE_SIZE / 2}
            r={RADIUS}
            stroke={theme.track}
            strokeWidth={STROKE}
            fill="none"
          />
        </Svg>

        <Animated.View
          style={[styles.ringSvg, { transform: [{ rotate: spinRotate }] }]}
        >
          <Svg width={BADGE_SIZE} height={BADGE_SIZE}>
            <Circle
              cx={BADGE_SIZE / 2}
              cy={BADGE_SIZE / 2}
              r={RADIUS}
              stroke={accentColor}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={`${CIRCUMFERENCE * arcFraction} ${CIRCUMFERENCE * (1 - arcFraction)}`}
              fill="none"
            />
          </Svg>
        </Animated.View>

        {/* Clean Mascot + Dominant ELO Readout + Whisper Telemetry */}
        <View style={styles.innerContent}>
          <CharacterMascot size={76} />

          <Animated.View
            style={[styles.heroEloRow, { transform: [{ scale: numPop }] }]}
          >
            <Text style={[styles.heroEloNumber, { color: accentColor }]}>
              {data.correct ? `+${displayElo}` : `${displayElo}`}
            </Text>
            <Text style={[styles.eloTag, { color: theme.textSecondary }]}>
              ELO
            </Text>
          </Animated.View>

          <Text style={[styles.telemetryText, { color: theme.textSecondary }]}>
            {data.correct
              ? `Beat ${data.percentileBeaten}%  ·  ${data.seconds}s`
              : `Avg ${data.avgSeconds}s  ·  ${data.seconds}s`}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloRing: {
    position: 'absolute',
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: BADGE_SIZE / 2,
    borderWidth: 1.5,
  },
  circleCard: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: BADGE_SIZE / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
  },
  innerHairline: {
    position: 'absolute',
    width: BADGE_SIZE - 22,
    height: BADGE_SIZE - 22,
    borderRadius: (BADGE_SIZE - 22) / 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  ringSvg: {
    position: 'absolute',
    width: BADGE_SIZE,
    height: BADGE_SIZE,
  },
  innerContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroEloRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
    marginTop: 2,
  },
  heroEloNumber: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.4,
  },
  eloTag: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    letterSpacing: 1.4,
  },
  telemetryText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    marginTop: 3,
    letterSpacing: 0.1,
  },
});
