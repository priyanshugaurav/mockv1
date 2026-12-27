import React, { useMemo } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { ThemePalette } from '../theme/colors';

interface DottedStatsRingProps {
  size?: number;
  progress?: number; // 0 to 1
  onProgressChange?: (nextProgress: number) => void;
  theme: ThemePalette;
  children?: React.ReactNode;
  bottomSlot?: React.ReactNode;
}

/**
 * Minimal radial-lit medallion framed by a crisp circular progress arc.
 */
export const DottedStatsRing = React.memo(function DottedStatsRing({
  size = 232,
  progress = 0.7,
  onProgressChange,
  theme,
  children,
  bottomSlot,
}: DottedStatsRingProps) {
  const center = size / 2;
  const strokeWidth = 5;
  const radius = center - strokeWidth - 6;
  const circumference = 2 * Math.PI * radius;
  const clampedProgress = Math.max(0.05, Math.min(1, progress));
  const strokeDashoffset = circumference * (1 - clampedProgress);

  const panResponder = useMemo(() => {
    const updateAngle = (locX: number, locY: number) => {
      const dx = locX - center;
      const dy = locY - center;
      let angle = Math.atan2(dy, dx) + Math.PI / 2;
      if (angle < 0) angle += 2 * Math.PI;
      const frac = Math.max(0.05, Math.min(1, angle / (2 * Math.PI)));
      onProgressChange?.(frac);
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: (evt) => {
        if (!onProgressChange) return false;
        const { locationX, locationY } = evt.nativeEvent;
        const dist = Math.hypot(locationX - center, locationY - center);
        return dist >= radius * 0.72;
      },
      onMoveShouldSetPanResponder: (evt) => {
        if (!onProgressChange) return false;
        const { locationX, locationY } = evt.nativeEvent;
        const dist = Math.hypot(locationX - center, locationY - center);
        return dist >= radius * 0.65;
      },
      onPanResponderGrant: (evt) => {
        updateAngle(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
      },
      onPanResponderMove: (evt) => {
        updateAngle(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
      },
    });
  }, [center, radius, onProgressChange]);

  const tipAngle = clampedProgress * 2 * Math.PI - Math.PI / 2;
  const tipX = center + radius * Math.cos(tipAngle);
  const tipY = center + radius * Math.sin(tipAngle);

  const medallionRadius = radius - 8;

  return (
    <View style={styles.wrapper}>
      <View
        style={[styles.circleContainer, { width: size, height: size }]}
        {...panResponder.panHandlers}
      >
        <Svg
          width={size}
          height={size}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <Defs>
            <RadialGradient id="medallionGlow" cx="50%" cy="46%" r="55%">
              <Stop
                offset="0%"
                stopColor={theme.medallionCenter}
                stopOpacity="1"
              />
              <Stop
                offset="100%"
                stopColor={theme.medallionEdge}
                stopOpacity="1"
              />
            </RadialGradient>
          </Defs>

          {/* Soft atmospheric medallion stage */}
          <Circle
            cx={center}
            cy={center}
            r={medallionRadius}
            fill="url(#medallionGlow)"
            stroke={theme.border}
            strokeWidth={1}
          />

          {/* Thin progress track */}
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={theme.track}
            strokeWidth={strokeWidth}
            fill="none"
          />

          {/* Crisp rounded progress arc */}
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={theme.accent}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            rotation={-90}
            origin={`${center}, ${center}`}
            fill="none"
          />

          {/* Subtle knight-crimson accent tip dot */}
          <Circle
            cx={tipX}
            cy={tipY}
            r={4.8}
            fill={theme.accentCrimson}
            stroke={theme.medallionCenter}
            strokeWidth={2}
          />

          {/* Soft pedestal shadow beneath knight */}
          <Ellipse
            cx={center}
            cy={center + medallionRadius * 0.72}
            rx={52}
            ry={6}
            fill="#000000"
            fillOpacity={theme.isDark ? 0.5 : 0.1}
          />
        </Svg>

        <View style={styles.centerContent} pointerEvents="none">
          {children}
        </View>
      </View>

      {bottomSlot ? <View style={styles.bottomSlot}>{bottomSlot}</View> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
  },
  circleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomSlot: {
    alignItems: 'center',
    marginTop: 12,
  },
});
