import React from 'react';
import { StyleProp, TouchableOpacity, ViewStyle } from 'react-native';

interface ScaleButtonProps {
  children: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  haptic?: 'none' | 'selection' | 'light' | 'medium';
  accessibilityLabel?: string;
}

/**
 * Lightweight, instant-response button with zero spring or haptic bridge delay.
 */
export function ScaleButton({
  children,
  onPress,
  disabled = false,
  style,
  accessibilityLabel,
}: ScaleButtonProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.65}
      delayPressIn={0}
      style={style}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
    >
      {children}
    </TouchableOpacity>
  );
}
