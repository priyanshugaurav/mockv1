import React, { useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { ArrowRight, Play } from 'lucide-react-native';
import {
  ACTIVE_CTA_SURFACE,
  CTA_SURFACE_PRESETS,
  ThemePalette,
} from '../theme/colors';
import { hapticLight, hapticMedium } from '../utils/haptics';

interface SlideToPracticeProps {
  onStart: () => void;
  theme: ThemePalette;
  topicCount?: number;
  language?: string;
  isActive?: boolean;
}

/**
 * Meaningful fanned MCQ practice card deck (3 stacked quiz cards with a
 * terracotta checked option tile) — immediately communicates "Practice Deck"
 * unlike Calc Blitz's calculator keypad, positioned strictly clear of the arrow.
 */
const PracticeDeckMark = React.memo(function PracticeDeckMark({
  ink,
  accent,
  isLightFace,
}: {
  ink: string;
  accent: string;
  isLightFace: boolean;
}) {
  const frontFill = isLightFace ? '#FAF8F4' : 'rgba(255, 255, 255, 0.11)';
  const backFill = isLightFace ? '#E3DDD2' : 'rgba(255, 255, 255, 0.06)';
  const strokeCol = isLightFace
    ? 'rgba(20,18,21,0.18)'
    : 'rgba(250,248,244,0.22)';
  const checkCol = accent.toLowerCase() === '#f7f3ee' ? '#7A3C36' : '#FAF8F4';

  return (
    <Svg
      width={72}
      height={58}
      viewBox="0 0 72 58"
      style={styles.launchMark}
      pointerEvents="none"
    >
      {/* Back card peeking left */}
      <G rotation={-14} origin="36, 30">
        <Rect
          x={14}
          y={11}
          width={36}
          height={40}
          rx={6}
          fill={backFill}
          stroke={strokeCol}
          strokeWidth={1}
          fillOpacity={0.85}
        />
      </G>

      {/* Soft grounded shadow under front card */}
      <G rotation={7} origin="38, 30">
        <Rect
          x={22}
          y={11}
          width={36}
          height={40}
          rx={6}
          fill={isLightFace ? '#141215' : '#000000'}
          fillOpacity={isLightFace ? 0.14 : 0.35}
        />
      </G>

      {/* Front MCQ Practice Card */}
      <G rotation={7} origin="38, 28">
        <Rect
          x={22}
          y={9}
          width={36}
          height={40}
          rx={6}
          fill={frontFill}
          stroke={
            isLightFace ? 'rgba(20,18,21,0.2)' : 'rgba(250,248,244,0.26)'
          }
          strokeWidth={1}
        />

        {/* Top tiny question prompt bars */}
        <Rect
          x={27.5}
          y={15}
          width={20}
          height={2.6}
          rx={1.3}
          fill={ink}
          fillOpacity={0.55}
        />
        <Rect
          x={27.5}
          y={20}
          width={13}
          height={2.2}
          rx={1.1}
          fill={ink}
          fillOpacity={0.25}
        />

        {/* 2x2 Option tiles — top-right selected in terracotta with checkmark */}
        <Rect
          x={27.5}
          y={27}
          width={11.5}
          height={7.5}
          rx={2.2}
          fill={ink}
          fillOpacity={0.1}
        />
        <Rect
          x={41}
          y={27}
          width={11.5}
          height={7.5}
          rx={2.2}
          fill={accent}
        />
        <Path
          d="M44.3 30.8 L46 32.5 L49.4 29.1"
          stroke={checkCol}
          strokeWidth={1.35}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Rect
          x={27.5}
          y={36.5}
          width={11.5}
          height={7.5}
          rx={2.2}
          fill={ink}
          fillOpacity={0.1}
        />
        <Rect
          x={41}
          y={36.5}
          width={11.5}
          height={7.5}
          rx={2.2}
          fill={ink}
          fillOpacity={0.1}
        />
      </G>
    </Svg>
  );
});

/**
 * Home primary 3D launch keycap matching Calc Blitz's tactile parchment depth,
 * paired with a fanned MCQ Practice Deck mark clear of the arrow button.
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

  const surface = CTA_SURFACE_PRESETS[ACTIVE_CTA_SURFACE][isDark ? 'dark' : 'light'];
  const accent = surface.isLightFace
    ? theme.brandAccentOnCream
    : ACTIVE_CTA_SURFACE === 'terracotta'
      ? '#F7F3EE'
      : theme.brandAccent;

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
      <View style={[styles.ctaWell, { backgroundColor: surface.ledge }]}>
        <Animated.View
          style={[
            styles.launchCardFace,
            {
              backgroundColor: surface.bg,
              borderColor: surface.border,
              transform: [{ translateY: ctaTranslateY }],
            },
          ]}
        >
          <PracticeDeckMark
            ink={surface.ink}
            accent={accent}
            isLightFace={surface.isLightFace}
          />

          <View style={styles.launchLeft}>
            <View style={styles.launchTitleRow}>
              <Play size={16} color={accent} fill={accent} strokeWidth={2.2} />
              <Text style={[styles.launchTitle, { color: surface.ink }]}>
                Start Practice
              </Text>
            </View>
            <Text style={[styles.launchSubtitle, { color: surface.muted }]}>
              {`${topicCount} Topics · ${language}`}
            </Text>
          </View>

          <View
            style={[
              styles.launchArrowCircle,
              { backgroundColor: surface.arrowBg },
            ]}
          >
            <ArrowRight size={18} color={surface.ink} strokeWidth={2.5} />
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
  // Circular arrow badge sits at right: 20..56, so right: 68 clears it cleanly.
  launchMark: {
    position: 'absolute',
    right: 68,
    top: 5,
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
