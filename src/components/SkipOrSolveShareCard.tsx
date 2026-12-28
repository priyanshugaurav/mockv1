import React, { useId } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Defs,
  Ellipse,
  LinearGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { ShieldCheck, Target, Trophy } from 'lucide-react-native';
import { CharacterMascot } from './CharacterMascot';
import { ThemePalette } from '../theme/colors';

const RUG_TEXTURE = require('../../assets/rug-texture.png');

export interface SkipFlexData {
  setSize: number;
  timerSec: number;
  judgmentPct: number;
  timeSavedSec: number;
  trapsDodged: number;
  totalTraps: number;
  missedEasy: number;
  isNewPb: boolean;
  bestJudgmentPct: number;
  totalRuns: number;
}

interface SkipOrSolveShareCardProps {
  theme: ThemePalette;
  data: SkipFlexData;
}

export function formatSavedTime(sec: number): string {
  const safe = Math.max(0, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  if (m === 0) return `+${s}s`;
  return `+${m}m ${String(s).padStart(2, '0')}s`;
}

export function getJudgmentBadge(pct: number): {
  label: string;
  tier: 'high' | 'mid' | 'low';
} {
  if (pct >= 85) return { label: 'TIER-1 READY', tier: 'high' };
  if (pct >= 65) return { label: 'SHARP EYE', tier: 'mid' };
  return { label: 'WARM UP', tier: 'low' };
}

/**
 * Thick physical collectible Skip-or-Solve result card matching Calc Blitz's
 * neutral cardWell body, subtle woven rug grain, Knight hero, 3 mini keycaps,
 * and integrated PB footer. Exports cleanly as PNG via react-native-view-shot.
 */
export const SkipOrSolveShareCard = React.memo(function SkipOrSolveShareCard({
  theme,
  data,
}: SkipOrSolveShareCardProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const bgId = `sosCard-${uid}`;
  const isDark = theme.isDark;

  const badge = getJudgmentBadge(data.judgmentPct);
  const emerald = isDark ? '#3EB370' : '#2E7D4F';
  const warmAccent = theme.accentCrimson;
  const neutralAccent = theme.textSecondary;

  const badgeColor =
    badge.tier === 'high'
      ? emerald
      : badge.tier === 'mid'
        ? isDark
          ? '#E8A530'
          : '#C97B0E'
        : neutralAccent;
  const badgeBg =
    badge.tier === 'high'
      ? isDark
        ? 'rgba(62, 179, 112, 0.14)'
        : 'rgba(46, 125, 79, 0.1)'
      : badge.tier === 'mid'
        ? isDark
          ? 'rgba(232, 165, 48, 0.13)'
          : 'rgba(201, 123, 14, 0.09)'
        : isDark
          ? 'rgba(255, 255, 255, 0.055)'
          : 'rgba(30, 27, 24, 0.055)';
  const badgeBorder =
    badge.tier === 'high'
      ? emerald
      : badge.tier === 'mid'
        ? isDark
          ? '#E8A530'
          : '#C97B0E'
        : theme.border;

  const cardLedge = isDark ? '#070609' : '#C9BFB2';
  const cardBorder = isDark ? '#2B2932' : '#DDD5C9';
  const keyWellBg = isDark ? '#0A090D' : '#CFC6B9';
  const keyFaceBg = isDark ? '#1B1920' : '#FCFBF8';
  const keyBorder = isDark
    ? 'rgba(255, 255, 255, 0.09)'
    : 'rgba(30, 27, 24, 0.1)';

  const pbLine = data.isNewPb
    ? `New best · ${data.bestJudgmentPct}%`
    : `Best ${data.bestJudgmentPct}%`;

  const miniKeys = [
    { value: formatSavedTime(data.timeSavedSec), label: 'TIME SAVED' },
    { value: `${data.trapsDodged}/${data.totalTraps}`, label: 'TRAPS' },
    { value: `${data.missedEasy}`, label: 'MISSED EASY' },
  ];

  return (
    <View
      collapsable={false}
      style={[styles.cardWell, { backgroundColor: cardLedge }]}
    >
      <View
        style={[
          styles.cardOuter,
          {
            backgroundColor: isDark ? '#131217' : '#F4EFE8',
            borderColor: cardBorder,
          },
        ]}
      >
        <Svg
          width="100%"
          height="100%"
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop
                offset="0%"
                stopColor={isDark ? '#201C23' : '#FCFBF8'}
                stopOpacity="1"
              />
              <Stop
                offset="58%"
                stopColor={isDark ? '#141318' : '#F3EEE7'}
                stopOpacity="1"
              />
              <Stop
                offset="100%"
                stopColor={isDark ? '#0D0C10' : '#EAE3D9'}
                stopOpacity="1"
              />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${bgId})`} />
        </Svg>

        <Image
          source={RUG_TEXTURE}
          resizeMode="cover"
          style={[
            StyleSheet.absoluteFill,
            { opacity: isDark ? 0.05 : 0.032 },
          ]}
          pointerEvents="none"
        />

        {/* Quiet top pill */}
        <View
          style={[
            styles.modeBadge,
            {
              backgroundColor: isDark ? '#18161E' : '#FBF8F3',
              borderColor: isDark
                ? 'rgba(255, 255, 255, 0.1)'
                : 'rgba(30, 27, 24, 0.1)',
            },
          ]}
        >
          <View
            style={[
              styles.modeDot,
              { backgroundColor: warmAccent },
            ]}
          />
          <Text style={[styles.modeBadgeText, { color: theme.textSecondary }]}>
            SKIP-OR-SOLVE · {data.setSize} QS · {data.timerSec}S
          </Text>
        </View>

        {/* Centered Knight */}
        <View style={styles.knightStage}>
          <Svg
            width={106}
            height={16}
            viewBox="0 0 106 16"
            style={styles.knightShadow}
            pointerEvents="none"
          >
            <Ellipse
              cx={53}
              cy={8}
              rx={38}
              ry={6}
              fill={isDark ? '#050407' : '#C2B6A7'}
              opacity={isDark ? 0.65 : 0.44}
            />
          </Svg>
          <CharacterMascot size={102} />
        </View>

        {/* Hero Judgment % + Honest Dynamic Status Pill */}
        <View style={styles.heroCenter}>
          <Text style={[styles.heroPct, { color: theme.textPrimary }]}>
            {data.judgmentPct}%
          </Text>
          <Text style={[styles.heroSub, { color: theme.textMuted }]}>
            JUDGMENT
          </Text>

          <View
            style={[
              styles.statusPill,
              { backgroundColor: badgeBg, borderColor: badgeBorder },
            ]}
          >
            {badge.tier === 'high' ? (
              <ShieldCheck size={12} color={badgeColor} strokeWidth={2.4} />
            ) : badge.tier === 'mid' ? (
              <Trophy size={11.5} color={badgeColor} strokeWidth={2.4} />
            ) : (
              <Target size={11.5} color={badgeColor} strokeWidth={2.2} />
            )}
            <Text style={[styles.statusPillText, { color: badgeColor }]}>
              {badge.label}
            </Text>
          </View>
        </View>

        {/* 3 Physical Mini Keycaps */}
        <View style={styles.miniKeysRow}>
          {miniKeys.map((k) => (
            <View
              key={k.label}
              style={[styles.miniKeyWell, { backgroundColor: keyWellBg }]}
            >
              <View
                style={[
                  styles.miniKeyFace,
                  { backgroundColor: keyFaceBg, borderColor: keyBorder },
                ]}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                  style={[styles.miniKeyVal, { color: theme.textPrimary }]}
                >
                  {k.value}
                </Text>
                <Text style={[styles.miniKeyLbl, { color: theme.textMuted }]}>
                  {k.label}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Integrated PB footer */}
        <View
          style={[
            styles.cardFooter,
            {
              borderTopColor: isDark
                ? 'rgba(255, 255, 255, 0.07)'
                : 'rgba(30, 27, 24, 0.08)',
            },
          ]}
        >
          <Text
            style={[
              styles.pbText,
              { color: data.isNewPb ? emerald : theme.textSecondary },
            ]}
          >
            {pbLine}
          </Text>
          <Text style={[styles.runsText, { color: theme.textMuted }]}>
            {data.totalRuns} {data.totalRuns === 1 ? 'drill' : 'drills'}
          </Text>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  cardWell: {
    borderRadius: 28,
    paddingBottom: 5,
  },
  cardOuter: {
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    zIndex: 2,
  },
  modeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  modeBadgeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.15,
    fontVariant: ['tabular-nums'],
  },
  knightStage: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 8,
    marginBottom: -4,
    zIndex: 2,
  },
  knightShadow: {
    position: 'absolute',
    bottom: 2,
  },
  heroCenter: {
    alignItems: 'center',
    marginBottom: 16,
    zIndex: 2,
  },
  heroPct: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 68,
    lineHeight: 72,
    letterSpacing: -3,
    fontVariant: ['tabular-nums'],
  },
  heroSub: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.6,
    marginTop: -2,
    marginBottom: 10,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusPillText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10.5,
    letterSpacing: 1.2,
  },
  miniKeysRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 8,
    zIndex: 2,
  },
  miniKeyWell: {
    flex: 1,
    borderRadius: 15,
    paddingBottom: 3,
  },
  miniKeyFace: {
    borderRadius: 13.5,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  miniKeyVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  miniKeyLbl: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 8.5,
    letterSpacing: 0.9,
  },
  cardFooter: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    paddingHorizontal: 2,
    marginTop: 14,
    zIndex: 2,
  },
  pbText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  runsText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
});
