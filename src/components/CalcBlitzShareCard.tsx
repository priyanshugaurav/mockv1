import React, { useId } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Defs,
  Ellipse,
  LinearGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { Trophy } from 'lucide-react-native';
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

function getSpeedVerdict(
  qpm: number,
  isInfinite: boolean,
  solved: number
): string {
  if (isInfinite) {
    if (solved >= 40) return 'UNSTOPPABLE';
    if (solved >= 25) return 'RELENTLESS';
    if (solved >= 12) return 'LOCKED IN';
    return 'WARM-UP';
  }
  if (qpm >= 50) return 'LIGHTNING';
  if (qpm >= 38) return 'BLAZING';
  if (qpm >= 26) return 'SHARP';
  if (qpm >= 16) return 'STEADY';
  return 'WARM-UP';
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
 * Minimal, editorial Calc Blitz flex poster card designed for native PNG sharing.
 * Zero gridline clutter: generous matte obsidian/parchment air, one giant hero
 * figure beside the grounded Knight, a whisper PB line, and 3 borderless stats.
 */
export const CalcBlitzShareCard = React.memo(function CalcBlitzShareCard({
  theme,
  data,
}: CalcBlitzShareCardProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const bgGradId = `cbMinimal-${uid}`;
  const isDark = theme.isDark;
  const isInf = data.durationSec === 'infinite';

  const amber = isDark ? '#E8A530' : '#C97B0E';
  const emerald = isDark ? '#3CA368' : '#2E7D4F';
  const emeraldBg = isDark
    ? 'rgba(60, 163, 104, 0.16)'
    : 'rgba(46, 125, 79, 0.12)';
  const cardBorder = data.isNewPb
    ? isDark
      ? 'rgba(60, 163, 104, 0.42)'
      : 'rgba(46, 125, 79, 0.34)'
    : isDark
      ? 'rgba(255, 255, 255, 0.09)'
      : '#DDD5C9';
  const inkPrimary = theme.textPrimary;
  const inkSecondary = theme.textSecondary;
  const inkMuted = theme.textMuted;

  const verdict = getSpeedVerdict(data.qpm, isInf, data.solved);
  const modeTag = isInf
    ? `∞ ${data.focusLabel.toUpperCase()}`
    : `${data.durationSec}S ${data.focusLabel.toUpperCase()}`;

  const curMetric = isInf ? data.bestCombo : data.qpm;
  const delta = curMetric - data.prevPb;
  const pbLabel = isInf
    ? data.isNewPb
      ? data.prevPb > 0
        ? `Best streak ${data.activePb} · +${delta}`
        : `First streak ${data.activePb}`
      : `Best ${data.activePb} streak`
    : data.isNewPb
      ? data.prevPb > 0
        ? `New best · +${delta}/m`
        : `First PB set`
      : data.activePb > curMetric
        ? `Best ${data.activePb}/m · −${data.activePb - curMetric} shy`
        : `Matched best ${data.activePb}/m`;

  const triStats = isInf
    ? [
        { value: formatClock(data.elapsedSec), label: 'Time' },
        { value: `${data.qpm}/m`, label: 'Pace' },
        { value: `${data.accuracy}%`, label: 'Accuracy' },
      ]
    : [
        { value: `${data.solved}`, label: 'Solved' },
        { value: `${data.accuracy}%`, label: 'Accuracy' },
        { value: `${data.bestCombo}×`, label: 'Best combo' },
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
      {/* Rich matte obsidian / parchment gradient */}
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
              stopColor={isDark ? '#211D24' : '#FCFBF8'}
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
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${bgGradId})`} />
      </Svg>

      {/* Subtle woven rug grain texture matching Home */}
      <Image
        source={RUG_TEXTURE}
        resizeMode="cover"
        style={[
          StyleSheet.absoluteFill,
          { opacity: isDark ? 0.05 : 0.032 },
        ]}
        pointerEvents="none"
      />

      {/* Layer 1: Quiet Top Whisper */}
      <View style={styles.topRow}>
        <Text style={[styles.eyebrow, { color: inkMuted }]}>
          <Text style={{ color: amber }}>●</Text>
          {'  '}
          CALC BLITZ · {modeTag}
        </Text>

        {data.isNewPb ? (
          <View
            style={[
              styles.pbBadge,
              { backgroundColor: emeraldBg, borderColor: emerald },
            ]}
          >
            <Trophy size={10} color={emerald} strokeWidth={2.5} />
            <Text style={[styles.pbBadgeText, { color: emerald }]}>
              {isInf ? 'BEST' : 'NEW PB'}
            </Text>
          </View>
        ) : (
          <Text style={[styles.dateText, { color: inkMuted }]}>
            {shortDateStamp()}
          </Text>
        )}
      </View>

      {/* Layer 2: Dominant Hero Figure + Clean Open-Air Knight */}
      <View style={styles.heroRow}>
        <View style={styles.heroLeft}>
          <Text
            style={[
              styles.verdict,
              { color: data.isNewPb ? emerald : amber },
            ]}
          >
            {verdict}
          </Text>

          <View style={styles.metricLine}>
            <Text style={[styles.heroNumber, { color: inkPrimary }]}>
              {isInf ? data.solved : data.qpm}
            </Text>
            <Text style={[styles.heroUnit, { color: inkSecondary }]}>
              {isInf ? 'solved' : 'Q/min'}
            </Text>
          </View>

          <Text style={[styles.pbLine, { color: inkSecondary }]}>
            {pbLabel}
          </Text>
        </View>

        <View style={styles.knightWrap}>
          <Svg
            width={102}
            height={16}
            viewBox="0 0 102 16"
            style={styles.knightShadow}
            pointerEvents="none"
          >
            <Ellipse
              cx={51}
              cy={8}
              rx={38}
              ry={6}
              fill={isDark ? '#050407' : '#C7BCB0'}
              opacity={isDark ? 0.62 : 0.42}
            />
          </Svg>
          <CharacterMascot size={114} />
        </View>
      </View>

      {/* Layer 3: Airy 3-Metric Row (zero gridlines, pure breathing room) */}
      <View style={styles.statsRow}>
        {triStats.map((item) => (
          <View key={item.label} style={styles.statCol}>
            <Text style={[styles.statVal, { color: inkPrimary }]}>
              {item.value}
            </Text>
            <Text style={[styles.statLbl, { color: inkMuted }]}>
              {item.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  cardOuter: {
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 24,
    gap: 22,
    overflow: 'hidden',
    position: 'relative',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  eyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.25,
    fontVariant: ['tabular-nums'],
  },
  dateText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
    letterSpacing: 0.9,
    fontVariant: ['tabular-nums'],
  },
  pbBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  pbBadgeText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 9.5,
    letterSpacing: 0.7,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
    minHeight: 122,
  },
  heroLeft: {
    flex: 1,
    gap: 2,
  },
  verdict: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10.5,
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  metricLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 7,
  },
  heroNumber: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 74,
    lineHeight: 76,
    letterSpacing: -3.4,
    fontVariant: ['tabular-nums'],
  },
  heroUnit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 17,
    letterSpacing: -0.3,
  },
  pbLine: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  knightWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginRight: -10,
  },
  knightShadow: {
    position: 'absolute',
    bottom: 2,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
    zIndex: 2,
  },
  statCol: {
    flex: 1,
    gap: 2,
  },
  statVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
  },
});
