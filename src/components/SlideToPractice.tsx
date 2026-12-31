import React, { useId, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { ArrowRight } from 'lucide-react-native';
import { ThemePalette } from '../theme/colors';
import { hapticLight, hapticMedium } from '../utils/haptics';

const RUG_TEXTURE = require('../../assets/rug-texture.png');

interface SlideToPracticeProps {
  onStart: () => void;
  theme: ThemePalette;
  topicCount?: number;
  language?: string;
  isActive?: boolean;
}

/**
 * Sleek dark matte Home keycap card matching ModeLaunchGrid & Calc Blitz craft:
 * - Matte obsidian gradient + woven rug grain (no white slab, no muddy brick, no background clipart)
 * - Soft radial light pool + crisp action badge tinted by ACTIVE_ACCENT in src/theme/colors.ts
 * - Tactile 4.5px extruded ledge and spring press feedback
 */
export const SlideToPractice = React.memo(function SlideToPractice({
  onStart,
  theme,
  topicCount = 43,
  language = 'ENG',
}: SlideToPracticeProps) {
  const isDark = theme.isDark;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const bgGradId = `stp-bg-${uid}`;
  const glowGradId = `stp-glow-${uid}`;
  const [ctaPress] = useState(() => new Animated.Value(0));

  const ctaTranslateY = ctaPress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });

  const wellBg = isDark ? '#09080C' : '#C9C0B3';
  const bevel = isDark ? '#403D4B' : '#FFFFFF';
  const border = theme.brandAccentBorder;
  const bgTop = isDark ? '#232129' : '#FCF9F4';
  const bgBottom = isDark ? '#16151B' : '#EFE9E0';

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
      <View style={[styles.ctaWell, { backgroundColor: wellBg }]}>
        <Animated.View
          style={[
            styles.cardFace,
            {
              borderColor: border,
              borderTopColor: bevel,
              transform: [{ translateY: ctaTranslateY }],
            },
          ]}
        >
          {/* Matte obsidian surface gradient */}
          <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
            <Defs>
              <LinearGradient id={bgGradId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={bgTop} />
                <Stop offset="100%" stopColor={bgBottom} />
              </LinearGradient>
              <RadialGradient id={glowGradId} cx="88%" cy="50%" rx="48%" ry="78%">
                <Stop
                  offset="0%"
                  stopColor={theme.brandAccent}
                  stopOpacity={isDark ? '0.18' : '0.11'}
                />
                <Stop offset="100%" stopColor={theme.brandAccent} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${bgGradId})`} />
            <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${glowGradId})`} />
          </Svg>

          {/* Subtle woven texture matching Home */}
          <Image
            source={RUG_TEXTURE}
            resizeMode="cover"
            style={[
              StyleSheet.absoluteFill,
              { opacity: isDark ? 0.035 : 0.02 },
            ]}
            pointerEvents="none"
          />

          <View style={styles.leftCol}>
            <View style={styles.kickerRow}>
              <View
                style={[styles.accentDot, { backgroundColor: theme.brandAccent }]}
              />
              <Text style={[styles.kickerText, { color: theme.brandAccent }]}>
                {`${topicCount} TOPICS · ${language}`}
              </Text>
            </View>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              Start Practice
            </Text>
          </View>

          <View
            style={[
              styles.arrowCircle,
              {
                backgroundColor: theme.brandAccentSoft,
                borderColor: theme.brandAccentBorder,
              },
            ]}
          >
            <ArrowRight size={18} color={theme.brandAccent} strokeWidth={2.4} />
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
    paddingBottom: 4.5,
  },
  cardFace: {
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
  leftCol: {
    gap: 3,
    zIndex: 2,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  accentDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 2.75,
  },
  kickerText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.15,
    fontVariant: ['tabular-nums'],
  },
  title: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 19,
    letterSpacing: -0.45,
  },
  arrowCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
});
