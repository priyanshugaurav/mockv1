import React, { useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { ArrowRight, Play } from 'lucide-react-native';
import { ThemePalette } from '../theme/colors';
import { hapticLight, hapticMedium } from '../utils/haptics';

interface SlideToPracticeProps {
  onStart: () => void;
  theme: ThemePalette;
  topicCount?: number;
  language?: string;
  isActive?: boolean;
}

/**
 * Clipped 3x3 key matrix mark matching Calc Blitz's iconic "Start Blitz" keycap,
 * colored dynamically by ACTIVE_ACCENT in src/theme/colors.ts.
 */
const KeycapMatrixMark = React.memo(function KeycapMatrixMark({
  ink,
  accent,
  isDark,
}: {
  ink: string;
  accent: string;
  isDark: boolean;
}) {
  return (
    <Svg
      width={94}
      height={94}
      viewBox="0 0 94 94"
      style={styles.launchMark}
      pointerEvents="none"
    >
      <G rotation={-11} origin="47, 47">
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => {
            const isCenter = r === 1 && c === 1;
            const x = 15 + c * 22;
            const y = 15 + r * 22;
            return (
              <G key={`hm-${r}-${c}`}>
                <Rect
                  x={x}
                  y={y + 2}
                  width={17}
                  height={17}
                  rx={4.5}
                  fill={isCenter ? accent : ink}
                  fillOpacity={isCenter ? 0.25 : 0.06}
                />
                <Rect
                  x={x}
                  y={y}
                  width={17}
                  height={17}
                  rx={4.5}
                  fill={isCenter ? accent : ink}
                  fillOpacity={isCenter ? (isDark ? 0.28 : 0.34) : 0.08}
                  stroke={isCenter ? accent : ink}
                  strokeOpacity={isCenter ? 0.55 : 0.14}
                  strokeWidth={1}
                />
                {isCenter ? (
                  <Path
                    d={`M${x + 5.2} ${y + 8.5} H${x + 11.8} M${x + 8.5} ${y + 5.2} V${y + 11.8}`}
                    stroke={accent}
                    strokeWidth={1.6}
                    strokeLinecap="round"
                  />
                ) : (
                  <Circle
                    cx={x + 8.5}
                    cy={y + 8.5}
                    r={1.7}
                    fill={ink}
                    fillOpacity={0.22}
                  />
                )}
              </G>
            );
          })
        )}
      </G>
    </Svg>
  );
});

/**
 * Home primary 3D launch keycap matching Calc Blitz's "Start Blitz" card.
 * Accent color pulls directly from ACTIVE_ACCENT in src/theme/colors.ts.
 */
export const SlideToPractice = React.memo(function SlideToPractice({
  onStart,
  theme,
  topicCount = 43,
  language = 'ENG',
}: SlideToPracticeProps) {
  const isDark = theme.isDark;
  const [ctaPress] = useState(() => new Animated.Value(0));

  const ctaTranslateY = ctaPress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });

  const ctaBg = isDark ? '#EFECE6' : '#1E1B18';
  const ctaLedge = isDark ? '#B7AEA0' : '#090807';
  const ctaBorder = isDark ? '#E2DBD0' : '#2D2926';
  const ctaInk = isDark ? '#141215' : '#FAF8F4';
  const ctaMuted = isDark ? '#6C655D' : '#A8A29E';
  const accent = isDark ? theme.brandAccentOnCream : theme.brandAccent;

  return (
    <Pressable
      style={styles.outer}
      onPressIn={() => {
        hapticLight();
        Animated.timing(ctaPress, {
          toValue: 1,
          duration: 45,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }).start();
      }}
      onPressOut={() => {
        Animated.spring(ctaPress, {
          toValue: 0,
          damping: 12,
          stiffness: 380,
          useNativeDriver: true,
        }).start();
      }}
      onPress={() => {
        hapticMedium();
        onStart();
      }}
      accessibilityRole="button"
      accessibilityLabel={`Start Practice. ${topicCount} Topics, ${language}`}
    >
      <View style={[styles.ctaWell, { backgroundColor: ctaLedge }]}>
        <Animated.View
          style={[
            styles.launchCardFace,
            {
              backgroundColor: ctaBg,
              borderColor: ctaBorder,
              transform: [{ translateY: ctaTranslateY }],
            },
          ]}
        >
          <KeycapMatrixMark ink={ctaInk} accent={accent} isDark={isDark} />

          <View style={styles.launchLeft}>
            <View style={styles.launchTitleRow}>
              <Play size={16} color={accent} fill={accent} strokeWidth={2.2} />
              <Text style={[styles.launchTitle, { color: ctaInk }]}>
                Start Practice
              </Text>
            </View>
            <Text style={[styles.launchSubtitle, { color: ctaMuted }]}>
              {`${topicCount} Topics · ${language}`}
            </Text>
          </View>

          <View
            style={[
              styles.launchArrowCircle,
              {
                backgroundColor: isDark
                  ? 'rgba(20, 18, 21, 0.1)'
                  : 'rgba(250, 248, 244, 0.14)',
              },
            ]}
          >
            <ArrowRight size={18} color={ctaInk} strokeWidth={2.5} />
          </View>
        </Animated.View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    maxWidth: 420,
  },
  ctaWell: {
    borderRadius: 21,
    paddingBottom: 5,
  },
  launchCardFace: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 68,
    borderRadius: 19,
    borderWidth: 1,
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  launchMark: {
    position: 'absolute',
    right: -24,
    top: -12,
  },
  launchLeft: {
    gap: 2,
    zIndex: 2,
  },
  launchTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  launchTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    letterSpacing: -0.4,
  },
  launchSubtitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    letterSpacing: 0.2,
    fontVariant: ['tabular-nums'],
  },
  launchArrowCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
});
