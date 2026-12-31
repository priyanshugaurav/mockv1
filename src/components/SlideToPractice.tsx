import React, { useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Polygon } from 'react-native-svg';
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
 * Subtle Home-native dotted dial arc echoing DottedStatsRing on the hero
 * and the diamond crest on FloatingBottomNav (no calculator/speed-blitz cues).
 */
const DialArcMark = React.memo(function DialArcMark({ ink }: { ink: string }) {
  return (
    <Svg
      width={118}
      height={118}
      viewBox="0 0 118 118"
      style={styles.arcMark}
      pointerEvents="none"
    >
      <Circle
        cx="64"
        cy="59"
        r="46"
        fill="none"
        stroke={ink}
        strokeOpacity={0.14}
        strokeWidth={1.2}
        strokeDasharray="2 7"
        strokeLinecap="round"
      />
      <Circle
        cx="64"
        cy="59"
        r="34"
        fill="none"
        stroke={ink}
        strokeOpacity={0.18}
        strokeWidth={1.2}
      />
      <Polygon
        points="64,21 67,25 64,29 61,25"
        fill={ink}
        fillOpacity={0.28}
      />
      <Polygon
        points="64,89 67,93 64,97 61,93"
        fill={ink}
        fillOpacity={0.18}
      />
    </Svg>
  );
});

/**
 * Home primary 3D launch card keeping Calc Blitz's crisp horizontal layout
 * and spring press feel, tinted richly by ACTIVE_ACCENT (no white slab).
 */
export const SlideToPractice = React.memo(function SlideToPractice({
  onStart,
  theme,
  topicCount = 43,
  language = 'ENG',
}: SlideToPracticeProps) {
  const [ctaPress] = useState(() => new Animated.Value(0));

  const ctaTranslateY = ctaPress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });

  const ink = '#F7F3EE';
  const mutedInk = 'rgba(247, 243, 238, 0.72)';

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
      <View style={[styles.ctaWell, { backgroundColor: theme.ctaLedge }]}>
        <Animated.View
          style={[
            styles.launchCardFace,
            {
              backgroundColor: theme.ctaFace,
              borderColor: theme.ctaBorder,
              borderTopColor: 'rgba(255, 255, 255, 0.16)',
              transform: [{ translateY: ctaTranslateY }],
            },
          ]}
        >
          <DialArcMark ink={ink} />

          <View style={styles.launchLeft}>
            <View style={styles.launchTitleRow}>
              <Play size={16} color={ink} fill={ink} strokeWidth={2.2} />
              <Text style={[styles.launchTitle, { color: ink }]}>
                Start Practice
              </Text>
            </View>
            <Text style={[styles.launchSubtitle, { color: mutedInk }]}>
              {`${topicCount} Topics · ${language}`}
            </Text>
          </View>

          <View style={styles.launchArrowCircle}>
            <ArrowRight size={18} color={ink} strokeWidth={2.5} />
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
    borderTopWidth: 1.5,
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  arcMark: {
    position: 'absolute',
    right: -26,
    top: -25,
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
    backgroundColor: 'rgba(247, 243, 238, 0.14)',
    zIndex: 2,
  },
});
