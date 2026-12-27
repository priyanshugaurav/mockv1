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
  return isDark ? '#121715' : '#F4F6F3';
}

export function getFeedBorderColor(isDark: boolean): string {
  return isDark ? 'rgba(82, 190, 128, 0.16)' : '#CDD6CE';
}

export function getFeedAccentColor(isDark: boolean): string {
  return isDark ? '#4ADE80' : '#1C6E45';
}

interface FeedBackdropProps {
  isDark: boolean;
}

/**
 * Matches Home's deep obsidian / warm parchment rug depth with a restrained
 * emerald-green gradient whisper for the Practice Feed ecosystem.
 */
export const FeedBackdrop = React.memo(function FeedBackdrop({
  isDark,
}: FeedBackdropProps) {
  const bgCenter = isDark ? '#16221D' : '#F6F9F5';
  const bgMid = isDark ? '#0E1211' : '#EBEDE8';
  const bgEdge = getFeedEdgeColor(isDark);
  const mistTop = isDark ? '#2E7D4F' : '#1C6E45';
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
          <LinearGradient id={washId} x1="0%" y1="0%" x2="0%" y2="44%">
            <Stop
              offset="0%"
              stopColor={mistTop}
              stopOpacity={isDark ? '0.11' : '0.075'}
            />
            <Stop
              offset="50%"
              stopColor={mistTop}
              stopOpacity={isDark ? '0.03' : '0.02'}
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
