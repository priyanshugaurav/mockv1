import React from 'react';
import { AtmosphericBackground } from './AtmosphericBackground';
import { DARK_THEME, LIGHT_THEME } from '../theme/colors';

export function getFeedEdgeColor(isDark: boolean): string {
  return isDark ? DARK_THEME.bgEdge : LIGHT_THEME.bgEdge;
}

export function getFeedSurfaceColor(isDark: boolean): string {
  return isDark ? DARK_THEME.surface : LIGHT_THEME.surface;
}

export function getFeedBorderColor(isDark: boolean): string {
  return isDark ? DARK_THEME.border : LIGHT_THEME.border;
}

export function getFeedAccentColor(isDark: boolean): string {
  return isDark ? '#5BAE7E' : '#2E6B4C';
}

interface FeedBackdropProps {
  isDark: boolean;
}

/**
 * Reuses the exact original Home screen atmospheric rug background across the
 * entire Practice Feed flow (zero green gradient).
 */
export const FeedBackdrop = React.memo(function FeedBackdrop({
  isDark,
}: FeedBackdropProps) {
  return <AtmosphericBackground theme={isDark ? DARK_THEME : LIGHT_THEME} />;
});
