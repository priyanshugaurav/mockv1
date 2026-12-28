import React, { useId } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { Infinity as InfinityIcon, Trophy } from 'lucide-react-native';
import { CharacterMascot } from './CharacterMascot';
import { ThemePalette } from '../theme/colors';
import { BlitzDuration } from '../utils/calcBlitzStore';

const RUG_TEXTURE = require('../../assets/rug-texture.png');

export interface CalcBlitzFlexData {
  focusLabel: string;
  durationSec: BlitzDuration;
  elapsedSec: number;
  solved: number;
  score: number;
  qpm: number;
  accuracy: number;
  bestCombo: number;
  isNewPb: boolean;
  prevPb: number;
  activePb: number;
  totalSolvedLifetime: number;
  dailyStreak: number;
  xpEarned: number;
  level: number;
  levelProgress: number;
  leveledUp: boolean;
}

interface CalcBlitzShareCardProps {
  theme: ThemePalette;
  data: CalcBlitzFlexData;
}

function getSpeedVerdict(qpm: number, isInfinite: boolean, solved: number): string {
  if (isInfinite) {
    if (solved >= 40) return 'UNSTOPPABLE';
    if (solved >= 25) return 'RELENTLESS';
    if (solved >= 12) return 'LOCKED IN';
    return 'WARM-UP FLOW';
  }
  if (qpm >= 50) return 'LIGHTNING · TOP 1%';
  if (qpm >= 38) return 'BLAZING · TOP 5%';
  if (qpm >= 26) return 'SHARP · TOP 15%';
  if (qpm >= 16) return 'STEADY · RISING';
  return 'WARM-UP RUN';
}

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function shortDateStamp(): string {
  const d = new Date();
  const months = [
    'JAN',
    'FEB',
    'MAR',
    'APR',
    'MAY',
    'JUN',
    'JUL',
    'AUG',
    'SEP',
    'OCT',
    'NOV',
    'DEC',
  ];
  return `${d.getDate()} ${months[d.getMonth()]}`;
}

/**
 * Collectible editorial Calc Blitz flex poster card.
 * Renders identically on screen AND inside react-native-view-shot PNG exports
 * with collapsable={false} and zero transparent bleed edges.
 */
export const CalcBlitzShareCard = React.memo(function CalcBlitzShareCard({
  theme,
  data,
}: CalcBlitzShareCardProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const bgGradId = `cbCardBg-${uid}`;
  const isDark = theme.isDark;
  const isInf = data.durationSec === 'infinite';

  const amber = isDark ? '#E8A530' : '#C97B0E';
  const emerald = isDark ? '#3CA368' : '#2E7D4F';
  const hairline = isDark
    ? 'rgba(255, 255, 255, 0.085)'
    : 'rgba(30, 27, 24, 0.1)';
  const cardBorder = data.isNewPb
    ? isDark
      ? 'rgba(60, 163, 104, 0.42)'
      : 'rgba(46, 125, 79, 0.34)'
    : isDark
      ? '#2E2C36'
      : '#D9D1C6';
  const inkPrimary = theme.textPrimary;
  const inkSecondary = theme.textSecondary;
  const inkMuted = theme.textMuted;

  const verdict = getSpeedVerdict(data.qpm, isInf, data.solved);
  const modeTag = isInf
    ? `∞ · ${data.focusLabel.toUpperCase()}`
    : `${data.durationSec}S · ${data.focusLabel.toUpperCase()}`;

  const curMetric = isInf ? data.bestCombo : data.qpm;
  const delta = curMetric - data.prevPb;
  const pbUnit = isInf ? 'streak' : 'Q/min';
  const pbRatio =
    data.activePb > 0
      ? Math.min(1, Math.max(0.06, curMetric / data.activePb))
      : 0.06;

  const isTied = !data.isNewPb && data.activePb > 0 && curMetric === data.activePb;
  const pbDeltaText = data.isNewPb
    ? data.prevPb > 0
      ? `+${delta} NEW`
      : 'FIRST PB'
    : isTied
      ? 'TIED PB'
      : data.activePb > curMetric
        ? `−${data.activePb - curMetric} to beat`
        : '—';

  const topPillLabel = data.isNewPb
    ? isInf
      ? 'BEST STREAK'
      : 'NEW PB'
    : isTied
      ? 'TIED PB'
      : data.activePb > 0
        ? `PB ${data.activePb}${isInf ? '' : '/m'}`
        : `LV ${data.level}`;

  const topPillColor = data.isNewPb ? emerald : amber;
  const topPillBg = isDark ? '#1A1820' : '#F6F1EA';
  const topPillBorder = data.isNewPb
    ? emerald
    : isDark
      ? 'rgba(232, 165, 48, 0.42)'
      : 'rgba(201, 123, 14, 0.36)';

  const stats = isInf
    ? [
        { label: 'TIME', value: formatClock(data.elapsedSec) },
        { label: 'PACE', value: `${data.qpm}/m` },
        { label: 'ACC', value: `${data.accuracy}%` },
        { label: 'COMBO', value: `${data.bestCombo}` },
      ]
    : [
        { label: 'SOLVED', value: `${data.solved}` },
        { label: 'ACC', value: `${data.accuracy}%` },
        { label: 'COMBO', value: `${data.bestCombo}` },
        { label: 'SCORE', value: `${data.score}` },
      ];

  return (
    <View
      collapsable={false}
      style={[
        styles.cardOuter,
        {
          backgroundColor: isDark ? '#141318' : '#FAF8F4',
          borderColor: cardBorder,
        },
      ]}
    >
      {/* Solid gradient backing so exported PNG has rich depth */}
      <Svg
        width="100%"
        height="100%"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id={bgGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop
              offset="0%"
              stopColor={isDark ? '#201C22' : '#FCFBF8'}
              stopOpacity="1"
            />
            <Stop
              offset="55%"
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
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${bgGradId})`} />
      </Svg>

      {/* Subtle woven rug grain texture matching the app's signature surface */}
      <Image
        source={RUG_TEXTURE}
        resizeMode="cover"
        style={[
          StyleSheet.absoluteFill,
          { opacity: isDark ? 0.055 : 0.035 },
        ]}
        pointerEvents="none"
      />

      {/* Signature tilted Braun 3×3 key matrix positioned cleanly behind mid-right (zero pill collision) */}
      <Svg
        width={118}
        height={118}
        viewBox="0 0 96 96"
        style={styles.braunCornerMark}
        pointerEvents="none"
      >
        <G rotation={-11} origin="48, 48">
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => {
              const isCenter = r === 1 && c === 1;
              const x = 14 + c * 23;
              const y = 14 + r * 23;
              return (
                <G key={`sc-${r}-${c}`}>
                  <Rect
                    x={x}
                    y={y}
                    width={17.5}
                    height={17.5}
                    rx={4.5}
                    fill={isCenter ? amber : inkPrimary}
                    fillOpacity={isCenter ? (isDark ? 0.14 : 0.12) : 0.035}
                    stroke={isCenter ? amber : inkPrimary}
                    strokeOpacity={isCenter ? 0.28 : 0.065}
                    strokeWidth={1}
                  />
                  {isCenter ? (
                    <Path
                      d={`M${x + 5.5} ${y + 8.75} H${x + 12} M${x + 8.75} ${y + 5.5} V${y + 12}`}
                      stroke={amber}
                      strokeOpacity={0.5}
                      strokeWidth={1.4}
                      strokeLinecap="round"
                    />
                  ) : (
                    <Circle
                      cx={x + 8.75}
                      cy={y + 8.75}
                      r={1.5}
                      fill={inkPrimary}
                      fillOpacity={0.1}
                    />
                  )}
                </G>
              );
            })
          )}
        </G>
      </Svg>

      {/* Header Row: Mode tag + solid opaque PB pill (no overlap with watermark) */}
      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <View style={[styles.brandDot, { backgroundColor: amber }]} />
          <Text style={[styles.brandTitle, { color: inkPrimary }]}>
            CALC BLITZ
          </Text>
          <Text style={[styles.brandSep, { color: inkMuted }]}>·</Text>
          <Text style={[styles.brandMeta, { color: inkSecondary }]}>
            {modeTag}
          </Text>
        </View>

        <View
          style={[
            styles.badgePill,
            { backgroundColor: topPillBg, borderColor: topPillBorder },
          ]}
        >
          {data.isNewPb || data.activePb > 0 ? (
            <Trophy size={10.5} color={topPillColor} strokeWidth={2.5} />
          ) : isInf ? (
            <InfinityIcon size={11} color={topPillColor} strokeWidth={2.4} />
          ) : null}
          <Text style={[styles.badgeText, { color: topPillColor }]}>
            {topPillLabel}
          </Text>
        </View>
      </View>

      {/* Hero Centerpiece: Giant Flex Stat + Grounded Knight Mascot */}
      <View style={styles.heroRow}>
        <View style={styles.heroTextCol}>
          <View style={styles.heroMetricRow}>
            <Text style={[styles.heroNumber, { color: inkPrimary }]}>
              {isInf ? data.solved : data.qpm}
            </Text>
            <Text style={[styles.heroUnit, { color: inkSecondary }]}>
              {isInf ? 'solved' : 'Q/min'}
            </Text>
          </View>

          <Text
            style={[
              styles.verdictText,
              { color: data.isNewPb ? emerald : amber },
            ]}
          >
            {verdict}
          </Text>
        </View>

        <View style={styles.mascotCol}>
          <Svg
            width={88}
            height={16}
            viewBox="0 0 88 16"
            style={styles.mascotShadow}
            pointerEvents="none"
          >
            <Ellipse
              cx={44}
              cy={8}
              rx={32}
              ry={6}
              fill={isDark ? '#050407' : '#C7BCB0'}
              opacity={isDark ? 0.6 : 0.42}
            />
          </Svg>
          <CharacterMascot size={92} />
        </View>
      </View>

      {/* Crisp 4-Column Horizontal Flex Stat Strip */}
      <View style={[styles.statsStrip, { borderTopColor: hairline }]}>
        {stats.map((s, idx) => (
          <View
            key={s.label}
            style={[
              styles.statItem,
              idx > 0 && {
                borderLeftWidth: StyleSheet.hairlineWidth,
                borderLeftColor: hairline,
              },
            ]}
          >
            <Text style={[styles.statLabel, { color: inkMuted }]}>
              {s.label}
            </Text>
            <Text style={[styles.statVal, { color: inkPrimary }]}>
              {s.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Integrated Personal Best Chase Band (inside the single flex card) */}
      <View style={[styles.pbBand, { borderTopColor: hairline }]}>
        <View style={styles.pbBandTop}>
          <View style={styles.pbBandLeft}>
            <Trophy
              size={13}
              color={data.isNewPb ? emerald : amber}
              strokeWidth={2.3}
            />
            <Text style={[styles.pbEyebrow, { color: inkMuted }]}>
              {isInf ? 'ENDLESS BEST' : `${data.durationSec}S BEST`}
            </Text>
            <Text style={[styles.pbValueInline, { color: inkPrimary }]}>
              {data.activePb > 0 ? data.activePb : '—'}
            </Text>
            <Text style={[styles.pbUnitInline, { color: inkSecondary }]}>
              {pbUnit}
            </Text>
          </View>

          <Text
            style={[
              styles.pbDelta,
              {
                color: data.isNewPb ? emerald : isTied ? amber : inkMuted,
              },
            ]}
          >
            {pbDeltaText}
          </Text>
        </View>

        <View style={[styles.pbBarTrack, { backgroundColor: theme.track }]}>
          <View
            style={[
              styles.pbBarFill,
              {
                width: `${Math.round(pbRatio * 100)}%`,
                backgroundColor: data.isNewPb ? emerald : amber,
              },
            ]}
          />
        </View>
      </View>

      {/* Authentic Footer Stamp: XP progress + lifetime stats + date */}
      <View style={[styles.footerStrip, { borderTopColor: hairline }]}>
        <View style={styles.xpFooterLeft}>
          <Text style={[styles.xpText, { color: amber }]}>
            +{data.xpEarned} XP
          </Text>
          <View style={[styles.xpTrack, { backgroundColor: theme.track }]}>
            <View
              style={[
                styles.xpFill,
                {
                  width: `${Math.max(5, Math.round(data.levelProgress * 100))}%`,
                  backgroundColor: data.leveledUp ? emerald : amber,
                },
              ]}
            />
          </View>
          <Text
            style={[
              styles.lvFooterText,
              { color: data.leveledUp ? emerald : inkSecondary },
            ]}
          >
            {data.leveledUp ? `LV ${data.level} UP!` : `LV ${data.level}`}
          </Text>
        </View>

        <Text style={[styles.dateStamp, { color: inkMuted }]}>
          {data.totalSolvedLifetime} solved · {shortDateStamp()}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  cardOuter: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  braunCornerMark: {
    position: 'absolute',
    right: -20,
    top: 52,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    zIndex: 2,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  brandTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10.5,
    letterSpacing: 1.4,
  },
  brandSep: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
  },
  brandMeta: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
    letterSpacing: 0.7,
    fontVariant: ['tabular-nums'],
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10,
    letterSpacing: 0.7,
    fontVariant: ['tabular-nums'],
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 14,
    paddingTop: 22,
    paddingBottom: 20,
    zIndex: 2,
  },
  heroTextCol: {
    flex: 1,
    paddingBottom: 6,
    gap: 4,
  },
  heroMetricRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 7,
  },
  heroNumber: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 66,
    lineHeight: 70,
    letterSpacing: -3,
    fontVariant: ['tabular-nums'],
  },
  heroUnit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 17,
    letterSpacing: -0.3,
  },
  verdictText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: 1.35,
  },
  mascotCol: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginBottom: -4,
  },
  mascotShadow: {
    position: 'absolute',
    bottom: 2,
  },
  statsStrip: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    zIndex: 2,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 4,
  },
  statLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.1,
  },
  statVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 19,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  pbBand: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    gap: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
    zIndex: 2,
  },
  pbBandTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pbBandLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  pbEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.15,
    marginRight: 2,
  },
  pbValueInline: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  pbUnitInline: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
  },
  pbDelta: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10.5,
    letterSpacing: 0.4,
    fontVariant: ['tabular-nums'],
  },
  pbBarTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    width: '100%',
  },
  pbBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  footerStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    zIndex: 2,
  },
  xpFooterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  xpText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: 0.2,
    fontVariant: ['tabular-nums'],
  },
  xpTrack: {
    width: 68,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    borderRadius: 2,
  },
  lvFooterText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.4,
    fontVariant: ['tabular-nums'],
  },
  dateStamp: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10,
    letterSpacing: 0.9,
    fontVariant: ['tabular-nums'],
  },
});
