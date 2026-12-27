import React from 'react';
import { DARK_THEME, LIGHT_THEME } from '../theme/colors';
import { AtmosphericBackground } from './AtmosphericBackground';

export function getFeedEdgeColor(isDark: boolean): string {
  return isDark ? DARK_THEME.bgEdge : LIGHT_THEME.bgEdge;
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
 * Reuses the original Home screen AtmosphericBackground so Home, Feed, and
 * Arena all share the exact same dark green gradient rug texture.
 */
export const FeedBackdrop = React.memo(function FeedBackdrop({
  isDark,
}: FeedBackdropProps) {
  return <AtmosphericBackground theme={isDark ? DARK_THEME : LIGHT_THEME} />;
});
