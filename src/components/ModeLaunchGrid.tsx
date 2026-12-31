import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ChevronRight, Trophy, Users } from 'lucide-react-native';
import { ThemePalette } from '../theme/colors';
import { hapticLight, hapticMedium } from '../utils/haptics';

export type PracticeModeId =
  | 'ranked-drill'
  | 'practice'
  | 'mini-mock'
  | 'rapid-mock'
  | 'calc-blitz';

export interface PracticeModeCardMeta {
  id: PracticeModeId;
  title: string;
  eyebrow: string;
  ctaLabel: string;
  kicker: string;
  isPrimary?: boolean;
}

export const PRACTICE_MODES: PracticeModeCardMeta[] = [
  {
    id: 'ranked-drill',
    title: 'Ranked PYQ',
    eyebrow: '+ELO · RATED',
    ctaLabel: 'Climb',
    kicker: 'RATED PYQ · ELO ENABLED',
    isPrimary: true,
  },
  {
    id: 'practice',
    title: 'Free Practice',
    eyebrow: 'NO ELO · CHILL',
    ctaLabel: 'Open',
    kicker: 'SOLO & GROUP · NO ELO',
  },
  {
    id: 'mini-mock',
    title: '15m Mini Mock',
    eyebrow: 'TIER 1 · 25 Qs',
    ctaLabel: 'Start',
    kicker: 'TIER 1 TIMER · 15 MIN',
  },
  {
    id: 'rapid-mock',
    title: '5m Rapid Mock',
    eyebrow: 'QUICK · 10 Qs',
    ctaLabel: 'Start',
    kicker: 'RAPID MOCK · 5 MIN',
  },
  {
    id: 'calc-blitz',
    title: 'Calc Blitz',
    eyebrow: '60S NUMPAD · SPEED MATH',
    ctaLabel: 'Blitz',
    kicker: '60S NUMPAD · SPEED MATH',
  },
];

interface ModeRowVisual {
  subtitle: string;
  eloBadge: '+Elo' | 'No Elo';
  isRated: boolean;
  iconBg: string;
  iconBorder: string;
  renderIcon: () => React.ReactNode;
}

function getModeVisual(
  id: PracticeModeId,
  theme: ThemePalette,
  blitzLevel?: number,
  blitzBestQpm?: number
): ModeRowVisual {
  const isDark = theme.isDark;
  const subtleBg = isDark
    ? 'rgba(255, 255, 255, 0.05)'
    : 'rgba(30, 27, 24, 0.05)';
  const subtleBorder = isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(30, 27, 24, 0.09)';
  const amber = isDark ? '#E8A530' : '#C97B0E';

  if (id === 'ranked-drill') {
    return {
      subtitle: 'Official PYQs · affects your Elo rating',
      eloBadge: '+Elo',
      isRated: true,
      iconBg: theme.brandAccentSoft,
      iconBorder: theme.brandAccentBorder,
      renderIcon: () => (
        <Trophy size={18} color={theme.brandAccent} strokeWidth={2.1} />
      ),
    };
  }

  if (id === 'practice') {
    return {
      subtitle: 'Solo feed or Group Study Room #142',
      eloBadge: 'No Elo',
      isRated: false,
      iconBg: subtleBg,
      iconBorder: subtleBorder,
      renderIcon: () => (
        <Users size={18} color={theme.textPrimary} strokeWidth={2} />
      ),
    };
  }

  if (id === 'mini-mock') {
    return {
      subtitle: '25 Qs · Tier-1 scoring (+2 / −0.5)',
      eloBadge: '+Elo',
      isRated: true,
      iconBg: subtleBg,
      iconBorder: subtleBorder,
      renderIcon: () => (
        <Text style={[styles.glyphText, { color: theme.textPrimary }]}>
          15m
        </Text>
      ),
    };
  }

  if (id === 'rapid-mock') {
    return {
      subtitle: '10 Qs · quick timed warm-up (+2 / −0.5)',
      eloBadge: '+Elo',
      isRated: true,
      iconBg: subtleBg,
      iconBorder: subtleBorder,
      renderIcon: () => (
        <Text style={[styles.glyphText, { color: theme.textPrimary }]}>
          5m
        </Text>
      ),
    };
  }

  const blitzMeta =
    blitzBestQpm && blitzBestQpm > 0
      ? `Mental math numpad · PB ${blitzBestQpm}/m · LV ${blitzLevel ?? 1}`
      : 'Mental math numpad · auto-submit speed';

  return {
    subtitle: blitzMeta,
    eloBadge: 'No Elo',
    isRated: false,
    iconBg: isDark
      ? 'rgba(232, 165, 48, 0.12)'
      : 'rgba(201, 123, 14, 0.1)',
    iconBorder: isDark
      ? 'rgba(232, 165, 48, 0.28)'
      : 'rgba(201, 123, 14, 0.25)',
    renderIcon: () => (
      <Text style={[styles.glyphMath, { color: amber }]}>×÷</Text>
    ),
  };
}

interface ModeRowProps {
  mode: PracticeModeCardMeta;
  theme: ThemePalette;
  visual: ModeRowVisual;
  compact: boolean;
  showDivider: boolean;
  onPress: () => void;
}

const ModeRow = React.memo(function ModeRow({
  mode,
  theme,
  visual,
  compact,
  showDivider,
  onPress,
}: ModeRowProps) {
  const isDark = theme.isDark;
  const dividerColor = isDark
    ? 'rgba(255, 255, 255, 0.065)'
    : 'rgba(30, 27, 24, 0.075)';
  const pressBg = isDark
    ? 'rgba(255, 255, 255, 0.045)'
    : 'rgba(30, 27, 24, 0.04)';

  return (
    <Pressable
      onPressIn={hapticLight}
      onPress={() => {
        hapticMedium();
        onPress();
      }}
      style={({ pressed }) => [
        styles.modeRow,
        compact && styles.modeRowCompact,
        showDivider && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: dividerColor,
        },
        pressed && { backgroundColor: pressBg },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${mode.title}. ${visual.eloBadge}. ${visual.subtitle}`}
    >
      {/* Clean personality emblem */}
      <View
        style={[
          styles.iconBox,
          compact && styles.iconBoxCompact,
          {
            backgroundColor: visual.iconBg,
            borderColor: visual.iconBorder,
          },
        ]}
      >
        {visual.renderIcon()}
      </View>

      {/* Plain-English title + rules subtitle */}
      <View style={styles.textCol}>
        <Text
          style={[
            styles.modeTitle,
            compact && styles.modeTitleCompact,
            { color: theme.textPrimary },
          ]}
          numberOfLines={1}
        >
          {mode.title}
        </Text>
        <Text
          style={[styles.modeSub, { color: theme.textMuted }]}
          numberOfLines={1}
        >
          {visual.subtitle}
        </Text>
      </View>

      {/* Unmistakable quiet Elo / No Elo indicator */}
      <View style={styles.rightCol}>
        <Text
          style={[
            styles.eloTag,
            visual.isRated
              ? {
                  color: theme.brandAccent,
                  backgroundColor: theme.brandAccentSoft,
                  borderColor: theme.brandAccentBorder,
                  borderWidth: 1,
                }
              : {
                  color: theme.textMuted,
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.04)'
                    : 'rgba(30, 27, 24, 0.05)',
                },
          ]}
        >
          {visual.eloBadge}
        </Text>
        <ChevronRight size={15} color={theme.textMuted} strokeWidth={2.2} />
      </View>
    </Pressable>
  );
});

interface ModeLaunchGridProps {
  onSelectMode: (mode: PracticeModeCardMeta) => void;
  theme: ThemePalette;
  cardMinHeight?: number;
  compact?: boolean;
  showEyebrow?: boolean;
  liveElo?: number;
  blitzLevel?: number;
  blitzBestQpm?: number;
}

/**
 * Calm, human-crafted categorized Mode list inside the Pick a Mode sheet.
 * Zero heavy SVG gradients, zero duplicated textures, zero neon boxes:
 * instantly readable +Elo vs No Elo badges with distinct per-mode emblems.
 */
export function ModeLaunchGrid({
  onSelectMode,
  theme,
  compact = false,
  liveElo,
  blitzLevel,
  blitzBestQpm,
}: ModeLaunchGridProps) {
  const isDark = theme.isDark;
  const surface = isDark ? '#16151B' : '#FAF8F4';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(30,27,24,0.09)';

  const sections: {
    key: string;
    label: string;
    rightHint?: string;
    modes: PracticeModeCardMeta[];
  }[] = [
    {
      key: 'practice',
      label: 'PRACTICE',
      rightHint:
        typeof liveElo === 'number'
          ? `${liveElo.toLocaleString('en-US')} Elo`
          : undefined,
      modes: [PRACTICE_MODES[0], PRACTICE_MODES[1]],
    },
    {
      key: 'mocks',
      label: 'MOCK TESTS',
      rightHint: '+2 / −0.5',
      modes: [PRACTICE_MODES[2], PRACTICE_MODES[3]],
    },
    {
      key: 'speed',
      label: 'SPEED MATH',
      modes: [PRACTICE_MODES[4]],
    },
  ];

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      {sections.map((section) => (
        <View key={section.key} style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
              {section.label}
            </Text>
            {section.rightHint ? (
              <Text style={[styles.sectionHint, { color: theme.textMuted }]}>
                {section.rightHint}
              </Text>
            ) : null}
          </View>

          <View
            style={[
              styles.groupCard,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            {section.modes.map((mode, idx) => (
              <ModeRow
                key={mode.id}
                mode={mode}
                theme={theme}
                visual={getModeVisual(mode.id, theme, blitzLevel, blitzBestQpm)}
                compact={compact}
                showDivider={idx < section.modes.length - 1}
                onPress={() => onSelectMode(mode)}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    maxWidth: 420,
    gap: 16,
  },
  wrapCompact: {
    gap: 12,
  },
  section: {
    gap: 7,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sectionLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.35,
  },
  sectionHint: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  groupCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 13,
  },
  modeRowCompact: {
    paddingVertical: 11,
    paddingHorizontal: 12,
    gap: 11,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxCompact: {
    width: 38,
    height: 38,
    borderRadius: 11,
  },
  glyphText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.3,
  },
  glyphMath: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15,
    letterSpacing: -0.5,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  modeTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
    letterSpacing: -0.25,
  },
  modeTitleCompact: {
    fontSize: 14,
  },
  modeSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  eloTag: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 999,
    overflow: 'hidden',
    fontVariant: ['tabular-nums'],
  },
});
