import { Easing, withSequence, withTiming } from 'react-native-reanimated';
import { ThemePalette } from '../../theme/colors';

export const SNAP_MS = 120;
export const SNAP_EASE = Easing.out(Easing.cubic);

export function getGamePalette(theme: ThemePalette) {
  const isDark = theme.isDark;
  return {
    cardBg: isDark ? 'rgba(255, 255, 255, 0.042)' : 'rgba(30, 27, 24, 0.035)',
    cardBorder: theme.border,
    activeBg: isDark
      ? 'rgba(168, 88, 79, 0.14)'
      : 'rgba(148, 76, 68, 0.09)',
    activeBorder: theme.accentCrimson,
    emerald: isDark ? '#3CA368' : '#2E7D4F',
    emeraldBg: isDark
      ? 'rgba(60, 163, 104, 0.18)'
      : 'rgba(46, 125, 79, 0.11)',
    error: isDark ? '#C95A52' : '#A93F39',
    errorBg: isDark
      ? 'rgba(201, 90, 82, 0.16)'
      : 'rgba(169, 63, 57, 0.10)',
    terracotta: theme.accentCrimson,
    terracottaText: '#FAF8F4',
    textPrimary: theme.textPrimary,
    textSecondary: theme.textSecondary,
    textMuted: theme.textMuted,
    divider: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(30, 27, 24, 0.09)',
  };
}

/** Deterministic string-seeded shuffle so pairs stay stable across re-renders. */
export function deterministicShuffle<T>(items: T[], seed: string): T[] {
  const out = [...items];
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let i = out.length - 1; i > 0; i -= 1) {
    h ^= h >>> 13;
    h = Math.imul(h, 1597334677);
    const j = Math.abs(h) % (i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  // Ensure order differs from original when length > 1
  if (out.length > 1 && out.every((el, idx) => el === items[idx])) {
    const first = out.shift();
    if (first !== undefined) out.push(first);
  }
  return out;
}

export function triggerShakeSequence() {
  return withSequence(
    withTiming(-6, { duration: 30, easing: SNAP_EASE }),
    withTiming(6, { duration: 40, easing: SNAP_EASE }),
    withTiming(-3, { duration: 25, easing: SNAP_EASE }),
    withTiming(0, { duration: 25, easing: SNAP_EASE })
  );
}

export function triggerSnapSequence() {
  return withSequence(
    withTiming(0.955, { duration: 45, easing: SNAP_EASE }),
    withTiming(1, { duration: 75, easing: SNAP_EASE })
  );
}
