import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

const RUG_TEXTURE = require('../../assets/rug-texture.png');

export function getFeedEdgeColor(isDark: boolean): string {
  return isDark ? '#09090B' : '#E5DDD5';
}

export function getFeedSurfaceColor(isDark: boolean): string {
  return isDark ? '#141418' : '#FAF8F4';
}

export function getFeedBorderColor(isDark: boolean): string {
  return isDark ? '#292930' : '#DFD7CE';
}

export function getFeedAccentColor(isDark: boolean): string {
  return isDark ? '#5BAE7E' : '#2E6B4C';
}

interface FeedBackdropProps {
  isDark: boolean;
}

/**
 * Matches Home's deep obsidian / warm parchment rug depth with just a faint
 * emerald-sage gradient whisper for the Practice Feed ecosystem.
 */
export const FeedBackdrop = React.memo(function FeedBackdrop({
  isDark,
}: FeedBackdropProps) {
  const bgCenter = isDark ? '#19201E' : '#F8FAF7';
  const bgMid = isDark ? '#121216' : '#EFEBE4';
  const bgEdge = getFeedEdgeColor(isDark);
  const mistTop = isDark ? '#2E6F52' : '#2E6B4C';
  const glowId = isDark ? 'feedHeroGlowDark' : 'feedHeroGlowLight';
  const washId = isDark ? 'feedHeroWashDark' : 'feedHeroWashLight';

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <RadialGradient
            id={glowId}
            cx="50%"
            cy="38%"
            rx="78%"
            ry="56%"
            fx="50%"
            fy="38%"
          >
            <Stop offset="0%" stopColor={bgCenter} stopOpacity="1" />
            <Stop offset="55%" stopColor={bgMid} stopOpacity="1" />
            <Stop offset="100%" stopColor={bgEdge} stopOpacity="1" />
          </RadialGradient>
          <LinearGradient id={washId} x1="0%" y1="0%" x2="0%" y2="36%">
            <Stop
              offset="0%"
              stopColor={mistTop}
              stopOpacity={isDark ? '0.05' : '0.04'}
            />
            <Stop
              offset="55%"
              stopColor={mistTop}
              stopOpacity={isDark ? '0.015' : '0.01'}
            />
            <Stop offset="100%" stopColor={mistTop} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${glowId})`} />
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${washId})`} />
      </Svg>

      <Image
        source={RUG_TEXTURE}
        style={[
          StyleSheet.absoluteFill,
          styles.rugTexture,
          { opacity: isDark ? 0.1 : 0.2 },
        ]}
        resizeMode="cover"
      />
    </View>
  );
});

const styles = StyleSheet.create({
  rugTexture: {
    width: '100%',
    height: '100%',
  },
});
