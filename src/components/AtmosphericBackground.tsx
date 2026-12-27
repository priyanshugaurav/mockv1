import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { ThemePalette } from '../theme/colors';

interface AtmosphericBackgroundProps {
  theme: ThemePalette;
}

const RUG_TEXTURE = require('../../assets/rug-texture.png');

/**
 * Full-screen atmospheric radial gradient layered with a soft woven old-rug texture.
 */
export const AtmosphericBackground = React.memo(function AtmosphericBackground({
  theme,
}: AtmosphericBackgroundProps) {
  const mistColor = theme.isDark ? '#2D7A52' : '#2E6B4C';
  const glowId = theme.isDark ? 'screenGlowDark' : 'screenGlowLight';
  const washId = theme.isDark ? 'screenWashDark' : 'screenWashLight';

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
            <Stop offset="0%" stopColor={theme.bgCenter} stopOpacity="1" />
            <Stop offset="55%" stopColor={theme.bgMid} stopOpacity="1" />
            <Stop offset="100%" stopColor={theme.bgEdge} stopOpacity="1" />
          </RadialGradient>
          <LinearGradient id={washId} x1="0%" y1="0%" x2="0%" y2="48%">
            <Stop
              offset="0%"
              stopColor={mistColor}
              stopOpacity={theme.isDark ? '0.10' : '0.065'}
            />
            <Stop
              offset="50%"
              stopColor={mistColor}
              stopOpacity={theme.isDark ? '0.03' : '0.02'}
            />
            <Stop offset="100%" stopColor={mistColor} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${glowId})`} />
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${washId})`} />
      </Svg>

      <Image
        source={RUG_TEXTURE}
        style={[
          StyleSheet.absoluteFill,
          styles.textureOverlay,
          { opacity: theme.isDark ? 0.1 : 0.2 },
        ]}
        resizeMode="cover"
      />
    </View>
  );
});

const styles = StyleSheet.create({
  textureOverlay: {
    width: '100%',
    height: '100%',
  },
});
