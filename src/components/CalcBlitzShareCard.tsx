import React, { useId } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Defs,
  Ellipse,
  G,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { Flame, Trophy, Zap } from 'lucide-react-native';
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
  /** Optional animated display override for the rolling hero number. */
  displayedHeroValue?: number;
  /** Optional animated style hooks passed by the live Victory screen. */
  knightWrap?: React.ReactNode;
  heroSlot?: React.ReactNode;
  stampSlot?: React.ReactNode;
}

export function getBlitzVerdict(
  qpm: number,
  isInfinite: boolean,
  solved: number,
  isNewPb: boolean
): string {
  if (isNewPb) return isInfinite ? 'BEST STREAK' : 'NEW RECORD';
  if (isInfinite) {
    if (solved >= 40) return 'UNSTOPPABLE';
    if (solved >= 25) return 'RELENTLESS';
    if (solved >= 12) return 'LOCKED IN';
    return 'FLOW STATE';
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

/**
 * Dramatic, symmetrical Calc Blitz Victory Poster Card uniting the Knight
 * spotlight, Braun 3×3 calculator motif, giant hero score, and 3 physical
 * mini-keycap stats. Renders cleanly both live (with animated slots) and
 * inside react-native-view-shot PNG exports.
 */
export const CalcBlitzShareCard = React.memo(function CalcBlitzShareCard({
  theme,
  data,
  displayedHeroValue,
  knightWrap,
  heroSlot,
  stampSlot,
}: CalcBlitzShareCardProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const spotGradId = `cbSpot-${uid}`;
  const isDark = theme.isDark;
  const isInf = data.durationSec === 'infinite';

  const amber = isDark ? '#F0AD3A' : '#C97B0E';
  const emerald = isDark ? '#3EB370' : '#2E7D4F';
  const accent = data.isNewPb ? emerald : amber;
  const inkPrimary = theme.textPrimary;
  const inkSecondary = theme.textSecondary;
  const inkMuted = theme.textMuted;

  const spotCore = data.isNewPb
    ? isDark
      ? '#162C20'
      : '#DCF0E4'
    : isDark
      ? '#302312'
      : '#F8E8CC';
  const spotMid = isDark ? '#151318' : '#F3EDE5';
  const spotEdge = isDark ? '#0D0C10' : '#E8E0D4';

  const cardLedge = isDark ? '#070609' : '#C9BFB2';
  const cardBorder = isDark ? '#2B2932' : '#DDD5C9';

  const keyWellBg = isDark ? '#0A090D' : '#CFC6B9';
  const keyFaceBg = isDark ? '#1B1920' : '#FCFBF8';
  const keyBorder = isDark
    ? 'rgba(255, 255, 255, 0.09)'
    : 'rgba(30, 27, 24, 0.1)';

  const modeTag = isInf
    ? `∞ · ${data.focusLabel.toUpperCase()}`
    : `${data.durationSec}S · ${data.focusLabel.toUpperCase()}`;

  const curMetric = isInf ? data.bestCombo : data.qpm;
  const delta = curMetric - data.prevPb;
  const pbSummary = isInf
    ? data.isNewPb
      ? data.prevPb > 0
        ? `Best streak ${data.activePb} · +${delta}`
        : `First streak ${data.activePb}`
      : `Best ${data.activePb} streak`
    : data.isNewPb
      ? data.prevPb > 0
        ? `PB ${data.activePb}/m · +${delta} new`
        : `First PB locked`
      : data.activePb > curMetric
        ? `PB ${data.activePb}/m · ${data.activePb - curMetric} shy`
        : `Matched PB ${data.activePb}/m`;

  const verdict = getBlitzVerdict(data.qpm, isInf, data.solved, data.isNewPb);
  const shownNumber =
    displayedHeroValue !== undefined
      ? displayedHeroValue
      : isInf
        ? data.solved
        : data.qpm;

  const miniKeys = isInf
    ? [
        { value: formatClock(data.elapsedSec), label: 'TIME' },
        { value: `${data.qpm}/m`, label: 'PACE' },
        { value: `${data.accuracy}%`, label: 'ACC' },
      ]
    : [
        { value: `${data.solved}`, label: 'SOLVED' },
        { value: `${data.accuracy}%`, label: 'ACC' },
        { value: `${data.bestCombo}×`, label: 'COMBO' },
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
            backgroundColor: spotEdge,
            borderColor: cardBorder,
          },
        ]}
      >
      {/* Dramatic warm brass/emerald radial spotlight behind the Knight */}
      <Svg
        width="100%"
        height="100%"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={spotGradId} cx="50%" cy="24%" r="72%">
            <Stop offset="0%" stopColor={spotCore} stopOpacity="1" />
            <Stop offset="52%" stopColor={spotMid} stopOpacity="1" />
            <Stop offset="100%" stopColor={spotEdge} stopOpacity="1" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${spotGradId})`} />
      </Svg>

      {/* Subtle woven rug grain */}
      <Image
        source={RUG_TEXTURE}
        resizeMode="cover"
        style={[
          StyleSheet.absoluteFill,
          { opacity: isDark ? 0.05 : 0.03 },
        ]}
        pointerEvents="none"
      />

      {/* Symmetrical flanking Braun key matrix accents (clear of pills & Knight) */}
      <Svg
        width={90}
        height={90}
        viewBox="0 0 90 90"
        style={styles.calcAccentLeft}
        pointerEvents="none"
      >
        <G rotation={12} origin="45, 45">
          {[0, 1].map((r) =>
            [0, 1].map((c) => {
              const isDot = r === 0 && c === 1;
              const x = 14 + c * 28;
              const y = 14 + r * 28;
              return (
                <Rect
                  key={`l-${r}-${c}`}
                  x={x}
                  y={y}
                  width={21}
                  height={21}
                  rx={5.5}
                  fill={isDot ? accent : inkPrimary}
                  fillOpacity={isDot ? 0.14 : 0.03}
                  stroke={isDot ? accent : inkPrimary}
                  strokeOpacity={isDot ? 0.28 : 0.075}
                  strokeWidth={1}
                />
              );
            })
          )}
        </G>
      </Svg>

      <Svg
        width={90}
        height={90}
        viewBox="0 0 90 90"
        style={styles.calcAccentRight}
        pointerEvents="none"
      >
        <G rotation={-12} origin="45, 45">
          {[0, 1].map((r) =>
            [0, 1].map((c) => {
              const isPlus = r === 1 && c === 0;
              const x = 16 + c * 28;
              const y = 14 + r * 28;
              return (
                <G key={`r-${r}-${c}`}>
                  <Rect
                    x={x}
                    y={y}
                    width={21}
                    height={21}
                    rx={5.5}
                    fill={isPlus ? accent : inkPrimary}
                    fillOpacity={isPlus ? 0.16 : 0.03}
                    stroke={isPlus ? accent : inkPrimary}
                    strokeOpacity={isPlus ? 0.34 : 0.075}
                    strokeWidth={1}
                  />
                  {isPlus ? (
                    <Path
                      d={`M${x + 7} ${y + 10.5} H${x + 14} M${x + 10.5} ${y + 7} V${y + 14}`}
                      stroke={accent}
                      strokeOpacity={0.62}
                      strokeWidth={1.6}
                      strokeLinecap="round"
                    />
                  ) : null}
                </G>
              );
            })
          )}
        </G>
      </Svg>

      {/* Top Centered Brand Tag (clean opaque mini-pill, zero overlap) */}
      <View style={styles.topPillWrap}>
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
          <View style={[styles.modeDot, { backgroundColor: accent }]} />
          <Text style={[styles.modeBadgeText, { color: inkSecondary }]}>
            CALC BLITZ · {modeTag}
          </Text>
        </View>
      </View>

      {/* Centered Spotlight Knight */}
      <View style={styles.knightStage}>
        {knightWrap ?? (
          <View style={styles.knightInner}>
            <Svg
              width={118}
              height={18}
              viewBox="0 0 118 18"
              style={styles.knightFloorShadow}
              pointerEvents="none"
            >
              <Ellipse
                cx={59}
                cy={9}
                rx={42}
                ry={6.5}
                fill={isDark ? '#050407' : '#C2B6A7'}
                opacity={isDark ? 0.68 : 0.45}
              />
            </Svg>
            <CharacterMascot size={118} />
          </View>
        )}
      </View>

      {/* Giant Centered Hero Score */}
      <View style={styles.heroCenter}>
        {heroSlot ?? (
          <View style={styles.heroNumRow}>
            <Text style={[styles.heroBigNum, { color: inkPrimary }]}>
              {shownNumber}
            </Text>
            <Text style={[styles.heroBigUnit, { color: inkSecondary }]}>
              {isInf ? 'solved' : 'Q/min'}
            </Text>
          </View>
        )}

        {/* Bold Verdict Stamp */}
        {stampSlot ?? (
          <View
            style={[
              styles.verdictStamp,
              {
                backgroundColor: data.isNewPb
                  ? isDark
                    ? 'rgba(62, 179, 112, 0.16)'
                    : 'rgba(46, 125, 79, 0.12)'
                  : isDark
                    ? 'rgba(240, 173, 58, 0.14)'
                    : 'rgba(201, 123, 14, 0.1)',
                borderColor: accent,
              },
            ]}
          >
            {data.isNewPb ? (
              <Trophy size={12} color={accent} strokeWidth={2.5} />
            ) : data.qpm >= 38 ? (
              <Flame size={12} color={accent} strokeWidth={2.5} />
            ) : (
              <Zap size={11.5} color={accent} fill={accent} strokeWidth={2} />
            )}
            <Text style={[styles.verdictStampText, { color: accent }]}>
              {verdict}
            </Text>
          </View>
        )}
      </View>

      {/* 3 Physical Miniature Braun Calculator Keys */}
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
              <Text style={[styles.miniKeyVal, { color: inkPrimary }]}>
                {k.value}
              </Text>
              <Text style={[styles.miniKeyLbl, { color: inkMuted }]}>
                {k.label}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Subtle integrated card footer: PB + quiet XP badge (no dangling strip outside) */}
      <View
        style={[
          styles.posterFooter,
          {
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.07)'
              : 'rgba(30, 27, 24, 0.08)',
          },
        ]}
      >
        <Text style={[styles.pbFooterText, { color: inkSecondary }]}>
          {pbSummary}
        </Text>
        <View
          style={[
            styles.xpChip,
            {
              backgroundColor: isDark
                ? 'rgba(255, 255, 255, 0.055)'
                : 'rgba(30, 27, 24, 0.055)',
            },
          ]}
        >
          <Text
            style={[
              styles.xpChipText,
              { color: data.leveledUp ? emerald : inkPrimary },
            ]}
          >
            +{data.xpEarned} XP
          </Text>
          <Text style={[styles.xpChipDot, { color: inkMuted }]}>·</Text>
          <Text style={[styles.xpChipLv, { color: inkMuted }]}>
            LV {data.level}
          </Text>
        </View>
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
    paddingTop: 20,
    paddingBottom: 16,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  calcAccentLeft: {
    position: 'absolute',
    left: -18,
    top: 46,
  },
  calcAccentRight: {
    position: 'absolute',
    right: -18,
    top: 46,
  },
  topPillWrap: {
    zIndex: 3,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  modeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  modeBadgeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.2,
    fontVariant: ['tabular-nums'],
  },
  knightStage: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: -4,
    zIndex: 2,
  },
  knightInner: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  knightFloorShadow: {
    position: 'absolute',
    bottom: 2,
  },
  heroCenter: {
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
    marginBottom: 18,
    zIndex: 3,
  },
  heroNumRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 8,
  },
  heroBigNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 78,
    lineHeight: 80,
    letterSpacing: -3.6,
    fontVariant: ['tabular-nums'],
  },
  heroBigUnit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 19,
    letterSpacing: -0.4,
  },
  verdictStamp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 5.5,
    borderRadius: 999,
    borderWidth: 1.25,
  },
  verdictStampText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: 1.35,
  },
  miniKeysRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 9,
    zIndex: 3,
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
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  miniKeyVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 19,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  miniKeyLbl: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.05,
  },
  posterFooter: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 13,
    paddingHorizontal: 2,
    marginTop: 16,
    zIndex: 3,
  },
  pbFooterText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  xpChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  xpChipText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  xpChipDot: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
  },
  xpChipLv: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
});
