import React, { useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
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
 * Subtle Home-native dotted arc motif echoing the hero DottedStatsRing.
 * Positioned strictly left of the circular arrow badge so it never overlaps it.
 */
const HomeDialMark = React.memo(function HomeDialMark({
  ink,
  accent,
}: {
  ink: string;
  accent: string;
}) {
  const cx = 42;
  const cy = 62;
  const radii = [24, 38];
  const dots = Array.from({ length: 9 }, (_, i) => {
    const angle = (-152 + i * 16) * (Math.PI / 180);
    return {
      x: cx + 38 * Math.cos(angle),
      y: cy + 38 * Math.sin(angle),
      isAccent: i === 6,
    };
  });

  return (
    <Svg
      width={78}
      height={68}
      viewBox="0 0 84 68"
      style={styles.launchMark}
      pointerEvents="none"
    >
      {radii.map((r) => (
        <Path
          key={r}
          d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke={ink}
          strokeOpacity={r === 24 ? 0.1 : 0.06}
          strokeWidth={1.2}
          strokeDasharray={r === 24 ? '2 4' : undefined}
        />
      ))}
      <Path
        d={`M${cx - 10} ${cy - 48} A50 50 0 0 1 ${cx + 28} ${cy - 34}`}
        fill="none"
        stroke={accent}
        strokeOpacity={0.28}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      {dots.map((d, idx) => (
        <Circle
          key={idx}
          cx={d.x}
          cy={d.y}
          r={d.isAccent ? 2.6 : 1.35}
          fill={d.isAccent ? accent : ink}
          fillOpacity={d.isAccent ? 0.72 : 0.18}
        />
      ))}
    </Svg>
  );
});

/**
 * Home primary 3D launch keycap matching Calc Blitz's tactile parchment depth,
 * paired with a Home-native dotted dial motif clear of the arrow button.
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
          <HomeDialMark ink={ctaInk} accent={accent} />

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
  // Circular arrow badge sits at right: 20..56, so right: 66 clears it cleanly.
  launchMark: {
    position: 'absolute',
    right: 66,
    bottom: 0,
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
