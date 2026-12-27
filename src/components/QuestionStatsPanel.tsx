import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line } from 'react-native-svg';
import { CharacterMascot } from './CharacterMascot';
import { ArrowRightIcon } from './icons/NavIcons';
import { SolvedRecord } from './PracticeModals';
import { ScaleButton } from './ScaleButton';
import { PracticeQuestion } from '../data/practiceQuestions';
import { ThemePalette } from '../theme/colors';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const RADIAL_TICKS = 36;
const BAR_SLOTS = 7;

function getChapterTierInfo(elo: number) {
  if (elo >= 1800) {
    return { tier: 'GRANDMASTER', floor: 1600, nextTarget: 1800, nextName: 'Peak' };
  }
  if (elo >= 1600) {
    return { tier: 'PLATINUM', floor: 1600, nextTarget: 1800, nextName: 'Grandmaster' };
  }
  if (elo >= 1400) {
    return { tier: 'GOLD IV', floor: 1400, nextTarget: 1600, nextName: 'Platinum' };
  }
  return { tier: 'SILVER II', floor: 1200, nextTarget: 1400, nextName: 'Gold' };
}

interface QuestionStatsPanelProps {
  question: PracticeQuestion;
  record?: SolvedRecord;
  liveElo: number;
  solvedHistory: SolvedRecord[];
  theme: ThemePalette;
  width: number;
  onBackToQuestion: () => void;
}

/**
 * Editorial Minimalist Stats screen inspired by warm stone bento cards and
 * precision radial tick dials:
 * - Top: Minimal Back button only
 * - Hero: Radial tick ring + Knight Mascot + primary solve verdict
 * - Bento Row 1: Chapter Mastery ELO + 7-bar pace trace
 * - Bento Row 2: Overall Accuracy C-Arc card + Crowd Picks slim bar stack
 * - Bottom: High-contrast benchmark strip (You | Topper Avg | Cohort Avg)
 */
export const QuestionStatsPanel = React.memo(function QuestionStatsPanel({
  question,
  record,
  liveElo,
  solvedHistory,
  theme,
  width,
  onBackToQuestion,
}: QuestionStatsPanelProps) {
  const insets = useSafeAreaInsets();

  const cardBg = theme.isDark
    ? 'rgba(255, 255, 255, 0.048)'
    : 'rgba(255, 255, 255, 0.72)';
  const cardBorder = theme.isDark
    ? 'rgba(255, 255, 255, 0.055)'
    : 'rgba(30, 27, 24, 0.05)';
  const coralAccent = theme.isDark ? '#E06B58' : '#C24D3C';
  const positiveColor = theme.isDark ? '#43A06A' : '#2E7D4F';

  // Most-chosen wrong distractor (Crowd Trap)
  let trapIndex = -1;
  let maxWrongShare = -1;
  question.optionShare.forEach((share, idx) => {
    if (idx !== question.correctIndex && share > maxWrongShare) {
      maxWrongShare = share;
      trapIndex = idx;
    }
  });

  // Hero verdict metrics
  const verdictEyebrow = record
    ? record.eloDelta === 0
      ? record.correct
        ? 'SOLVED · PRACTICE'
        : 'MISSED · PRACTICE'
      : record.correct
        ? `SOLVED · +${record.eloDelta} ELO`
        : `MISSED · ${record.eloDelta} ELO`
    : 'TARGET BENCHMARK';

  let verdictCallout = `${question.crowdAccuracy}% accuracy cohort`;
  let verdictCalloutColor = theme.textSecondary;

  if (record) {
    const topperDiff = (record.seconds - question.topperSeconds).toFixed(1);
    if (!record.correct) {
      verdictCallout = `${topperDiff}s off topper ↓`;
      verdictCalloutColor = coralAccent;
    } else if (record.seconds <= question.avgSeconds) {
      verdictCallout = `Beat ${record.percentileBeaten}% aspirants ↑`;
      verdictCalloutColor = positiveColor;
    } else {
      verdictCallout = `${topperDiff}s off topper par`;
      verdictCalloutColor = theme.accentWarm;
    }
  }

  // Chapter Mastery ELO computation
  const sessionNetElo = solvedHistory.reduce(
    (sum, item) => sum + item.eloDelta,
    0
  );
  const baselineElo = liveElo - sessionNetElo;
  const chapterRecords = solvedHistory.filter(
    (item) => item.question.chapterId === question.chapterId
  );
  const chapterNetDelta = chapterRecords.reduce(
    (sum, item) => sum + item.eloDelta,
    0
  );
  const chapterElo = baselineElo + chapterNetDelta;
  const chapterSolved = chapterRecords.length;
  const chapterCorrect = chapterRecords.filter((item) => item.correct).length;
  const tierInfo = getChapterTierInfo(chapterElo);
  const eloToNext = Math.max(0, tierInfo.nextTarget - chapterElo);

  // Recent 7-bar trace for the wide Chapter Bento card
  const recentSeven = solvedHistory.slice(0, BAR_SLOTS).reverse();
  const barSlots: (SolvedRecord | null)[] = Array.from(
    { length: BAR_SLOTS },
    (_, i) => recentSeven[i] ?? null
  );
  const maxPaceSec = Math.max(
    question.avgSeconds * 1.3,
    ...recentSeven.map((s) => s.seconds),
    20
  );

  // Overall Session Telemetry
  const overallSolved = solvedHistory.length;
  const overallCorrect = solvedHistory.filter((item) => item.correct).length;
  const overallAccuracy =
    overallSolved > 0 ? Math.round((overallCorrect / overallSolved) * 100) : 0;
  const overallAvgSec =
    overallSolved > 0
      ? `${(
        solvedHistory.reduce((sum, item) => sum + item.seconds, 0) /
        overallSolved
      ).toFixed(1)}s`
      : '—';

  let hotStreak = 0;
  for (const item of solvedHistory) {
    if (item.correct) hotStreak += 1;
    else break;
  }

  // Radial Tick Ring geometry (Reference 2 aesthetic framing the Knight)
  const dialSize = 136;
  const dialCenter = dialSize / 2;
  const outerR = 64;
  const ringProgress = record
    ? record.correct
      ? Math.max(0.15, record.percentileBeaten / 100)
      : 0.22
    : Math.max(0.25, question.crowdAccuracy / 100);
  const activeTickCount = Math.round(ringProgress * RADIAL_TICKS);

  // Open C-Arc SVG Gauge geometry (Reference 1 Calories card mirror)
  const arcSize = 90;
  const arcCenter = arcSize / 2;
  const arcRadius = 35;
  const arcCircumference = 2 * Math.PI * arcRadius;
  const arcSpanFraction = 0.72; // ~260 deg open C-arc
  const arcTrackLength = arcCircumference * arcSpanFraction;
  const arcFillFraction = overallSolved > 0 ? overallAccuracy / 100 : 0;
  const arcFillLength = arcTrackLength * arcFillFraction;

  // Contrast Benchmark Bar palette (Reference 2 bottom tray aesthetic)
  const contrastBg = theme.isDark ? '#EFECE6' : '#18171B';
  const contrastTitle = theme.isDark ? '#141215' : '#FAF8F4';
  const contrastSub = theme.isDark ? '#78716C' : '#A8A29E';
  const contrastDivider = theme.isDark
    ? 'rgba(20, 18, 21, 0.12)'
    : 'rgba(255, 255, 255, 0.14)';
  const contrastYouColor = !record
    ? contrastSub
    : record.correct
      ? theme.isDark
        ? '#1F6E43'
        : '#4ADE80'
      : theme.isDark
        ? '#C24D3C'
        : '#F07160';

  return (
    <View
      style={[
        styles.panelRoot,
        {
          width,
          paddingTop: Math.max(insets.top, 10) + 2,
          paddingBottom: Math.max(insets.bottom, 14) + 4,
        },
      ]}
    >
      {/* Top Bar: Minimal Back Button Only */}
      <View style={styles.topBar}>
        <ScaleButton
          style={[
            styles.backCircleBtn,
            { backgroundColor: cardBg, borderColor: cardBorder },
          ]}
          onPress={onBackToQuestion}
          haptic="light"
          accessibilityLabel="Back to question"
        >
          <ArrowRightIcon size={16} color={theme.textPrimary} />
        </ScaleButton>
      </View>

      <ScrollView
        nestedScrollEnabled
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Hero Zone: Radial Tick Dial + Knight Mascot & Primary Time Verdict */}
        <View style={styles.heroRow}>
          <View
            style={[styles.dialContainer, { width: dialSize, height: dialSize }]}
          >
            <Svg width={dialSize} height={dialSize} style={StyleSheet.absoluteFill}>
              {Array.from({ length: RADIAL_TICKS }, (_, idx) => {
                const angleRad = ((idx / RADIAL_TICKS) * 360 - 90) * (Math.PI / 180);
                const isActive = idx < activeTickCount;
                const isLeadingEdge = isActive && idx >= activeTickCount - 3;
                const innerR = isLeadingEdge ? 51 : isActive ? 54 : 56;
                const x1 = dialCenter + Math.cos(angleRad) * innerR;
                const y1 = dialCenter + Math.sin(angleRad) * innerR;
                const x2 = dialCenter + Math.cos(angleRad) * outerR;
                const y2 = dialCenter + Math.sin(angleRad) * outerR;

                const strokeColor = isLeadingEdge
                  ? coralAccent
                  : isActive
                    ? theme.textPrimary
                    : theme.track;

                return (
                  <Line
                    key={`tick-${idx}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={strokeColor}
                    strokeWidth={isLeadingEdge ? 2.4 : isActive ? 1.8 : 1.1}
                    strokeLinecap="round"
                  />
                );
              })}
            </Svg>

            <CharacterMascot size={88} align="trim" />
          </View>

          <View style={styles.heroRight}>
            <Text style={[styles.eyebrowText, { color: theme.textSecondary }]}>
              {verdictEyebrow}
            </Text>

            <View style={styles.heroNumberLine}>
              <Text style={[styles.heroBigNum, { color: theme.textPrimary }]}>
                {record
                  ? record.seconds.toFixed(1)
                  : question.topperSeconds.toFixed(1)}
              </Text>
              <Text style={[styles.heroUnit, { color: theme.textSecondary }]}>
                s
              </Text>
            </View>

            <Text
              style={[styles.heroCallout, { color: verdictCalloutColor }]}
              numberOfLines={1}
            >
              {verdictCallout}
            </Text>
          </View>
        </View>

        {/* 2. Wide Bento Card: Chapter Mastery ELO + 7 Vertical Capsule Bars */}
        <View
          style={[
            styles.bentoWideCard,
            { backgroundColor: cardBg, borderColor: cardBorder },
          ]}
        >
          <View style={styles.chapterLeft}>
            <Text style={[styles.cardEyebrow, { color: theme.textSecondary }]}>
              {question.topic} ELO
            </Text>

            <View style={styles.chapterValLine}>
              <Text style={[styles.chapterNum, { color: theme.textPrimary }]}>
                {chapterElo.toLocaleString('en-US')}
              </Text>
              <Text style={[styles.chapterUnit, { color: theme.textSecondary }]}>
                {tierInfo.tier}
              </Text>
            </View>

            <Text style={[styles.chapterMetaLine, { color: theme.textSecondary }]}>
              {eloToNext > 0
                ? `${eloToNext} to ${tierInfo.nextName} `
                : 'Peak tier '}
              <Text
                style={{
                  color:
                    chapterNetDelta < 0
                      ? coralAccent
                      : chapterNetDelta > 0
                        ? positiveColor
                        : coralAccent,
                  fontFamily: 'PlusJakartaSans_700Bold',
                }}
              >
                {chapterNetDelta > 0
                  ? `+${chapterNetDelta} ↑`
                  : chapterNetDelta < 0
                    ? `${chapterNetDelta} ↓`
                    : `${chapterCorrect}/${chapterSolved}`}
              </Text>
            </Text>
          </View>

          <View style={styles.sevenBarsWrap}>
            {barSlots.map((slot, idx) => {
              const isLatest =
                slot !== null && idx === recentSeven.length - 1;
              const fillPct = slot
                ? Math.max(22, Math.min(100, Math.round((slot.seconds / maxPaceSec) * 100)))
                : 0;
              const fillColor = isLatest
                ? coralAccent
                : slot?.correct
                  ? theme.textPrimary
                  : coralAccent;

              return (
                <View key={`pace-col-${idx}`} style={styles.paceBarCol}>
                  <View
                    style={[styles.paceBarTrack, { backgroundColor: theme.track }]}
                  >
                    {slot ? (
                      <View
                        style={[
                          styles.paceBarFill,
                          {
                            height: `${fillPct}%`,
                            backgroundColor: fillColor,
                            opacity: isLatest ? 1 : 0.65,
                          },
                        ]}
                      />
                    ) : null}
                  </View>
                  <Text
                    style={[
                      styles.paceBarTick,
                      {
                        color: isLatest ? theme.textPrimary : theme.textMuted,
                      },
                    ]}
                  >
                    {idx + 1}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* 3. Dual 50/50 Bento Grid: Overall C-Arc Gauge + Crowd Picks Bar Stack */}
        <View style={styles.dualRow}>
          {/* Left Card: Overall Accuracy & Session ELO */}
          <View
            style={[
              styles.dualCard,
              { backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <Text style={[styles.cardEyebrow, { color: theme.textSecondary }]}>
              OVERALL
            </Text>

            <View style={styles.arcStage}>
              <Svg width={arcSize} height={arcSize}>
                <Circle
                  cx={arcCenter}
                  cy={arcCenter}
                  r={arcRadius}
                  stroke={theme.track}
                  strokeWidth={10}
                  strokeLinecap="round"
                  strokeDasharray={`${arcTrackLength} ${arcCircumference}`}
                  rotation={140}
                  origin={`${arcCenter}, ${arcCenter}`}
                  fill="none"
                />
                {arcFillLength > 0 ? (
                  <Circle
                    cx={arcCenter}
                    cy={arcCenter}
                    r={arcRadius}
                    stroke={coralAccent}
                    strokeWidth={10}
                    strokeLinecap="round"
                    strokeDasharray={`${arcFillLength} ${arcCircumference}`}
                    rotation={140}
                    origin={`${arcCenter}, ${arcCenter}`}
                    fill="none"
                  />
                ) : null}
              </Svg>
              <Text style={[styles.arcCenterPct, { color: theme.textPrimary }]}>
                {overallSolved > 0 ? `${overallAccuracy}%` : '—'}
              </Text>
            </View>

            <View style={styles.overallBottomMeta}>
              <Text style={[styles.overallEloInline, { color: theme.textPrimary }]}>
                <Text style={{ color: coralAccent }}>
                  {liveElo.toLocaleString('en-US')}
                </Text>{' '}
                <Text style={{ color: theme.textMuted }}>/ ELO</Text>
              </Text>
              <Text style={[styles.overallSubMeta, { color: theme.textMuted }]}>
                {overallSolved} solved · {overallAvgSec} · {hotStreak} streak
              </Text>
            </View>
          </View>

          {/* Right Card: Slim Crowd Picks Bars */}
          <View
            style={[
              styles.dualCard,
              { backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <View style={styles.crowdHead}>
              <Text style={[styles.cardEyebrow, { color: theme.textSecondary }]}>
                CROWD
              </Text>
              <Text style={[styles.crowdHeadRight, { color: positiveColor }]}>
                {question.crowdAccuracy}%
              </Text>
            </View>

            <View style={styles.macroBarsList}>
              {question.optionShare.map((pct, idx) => {
                const isRight = idx === question.correctIndex;
                const isUserPick = record?.chosenIndex === idx;
                const isTrap = idx === trapIndex;

                const barColor = isRight
                  ? positiveColor
                  : isUserPick || isTrap
                    ? coralAccent
                    : theme.textMuted;

                const labelSuffix = isUserPick
                  ? ' · You'
                  : isRight
                    ? ' · ✓'
                    : isTrap
                      ? ' · Trap'
                      : '';

                return (
                  <View key={`${question.id}-macro-${idx}`} style={styles.macroRow}>
                    <View style={styles.macroLabelLine}>
                      <Text
                        style={[
                          styles.macroLeftLbl,
                          {
                            color:
                              isRight || isUserPick || isTrap
                                ? theme.textPrimary
                                : theme.textSecondary,
                          },
                        ]}
                      >
                        OPT {OPTION_LETTERS[idx]}
                        <Text style={{ color: barColor }}>{labelSuffix}</Text>
                      </Text>

                      <Text
                        style={[
                          styles.macroRightVal,
                          {
                            color:
                              isRight || isUserPick || isTrap
                                ? barColor
                                : theme.textMuted,
                          },
                        ]}
                      >
                        {pct}%
                      </Text>
                    </View>

                    <View
                      style={[styles.macroTrack, { backgroundColor: theme.track }]}
                    >
                      <View
                        style={[
                          styles.macroFill,
                          { width: `${pct}%`, backgroundColor: barColor },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        {/* 4. High-Contrast Bottom Benchmark Pill Card (You | Topper | Cohort) */}
        <View
          style={[styles.contrastFooterCard, { backgroundColor: contrastBg }]}
        >
          <View style={styles.contrastCol}>
            <View style={styles.contrastValLine}>
              <Text style={[styles.contrastVal, { color: contrastYouColor }]}>
                {record ? record.seconds.toFixed(1) : '—'}
              </Text>
              {record ? (
                <Text style={[styles.contrastUnit, { color: contrastSub }]}>
                  s
                </Text>
              ) : null}
            </View>
            <Text style={[styles.contrastLbl, { color: contrastSub }]}>
              You
            </Text>
          </View>

          <View
            style={[
              styles.contrastDivider,
              { backgroundColor: contrastDivider },
            ]}
          />

          <View style={styles.contrastCol}>
            <View style={styles.contrastValLine}>
              <Text style={[styles.contrastVal, { color: contrastTitle }]}>
                {question.topperSeconds.toFixed(1)}
              </Text>
              <Text style={[styles.contrastUnit, { color: contrastSub }]}>
                s
              </Text>
            </View>
            <Text style={[styles.contrastLbl, { color: contrastSub }]}>
              Topper Avg
            </Text>
          </View>

          <View
            style={[
              styles.contrastDivider,
              { backgroundColor: contrastDivider },
            ]}
          />

          <View style={styles.contrastCol}>
            <View style={styles.contrastValLine}>
              <Text style={[styles.contrastVal, { color: contrastTitle }]}>
                {question.avgSeconds.toFixed(1)}
              </Text>
              <Text style={[styles.contrastUnit, { color: contrastSub }]}>
                s
              </Text>
            </View>
            <Text style={[styles.contrastLbl, { color: contrastSub }]}>
              Cohort Avg
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  panelRoot: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 18,
    paddingBottom: 4,
  },
  backCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 2,
    paddingBottom: 6,
    gap: 11,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 2,
  },
  dialContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroRight: {
    flex: 1,
    gap: 3,
  },
  eyebrowText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.2,
  },
  heroNumberLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  heroBigNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 40,
    letterSpacing: -1.5,
    lineHeight: 44,
    fontVariant: ['tabular-nums'],
  },
  heroUnit: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 16,
  },
  heroCallout: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13.5,
  },
  bentoWideCard: {
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  chapterLeft: {
    flex: 1,
    gap: 4,
  },
  cardEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.1,
  },
  chapterValLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  chapterNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 30,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  chapterUnit: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    letterSpacing: 0.4,
  },
  chapterMetaLine: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
  },
  sevenBarsWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 7,
  },
  paceBarCol: {
    alignItems: 'center',
    gap: 5,
  },
  paceBarTrack: {
    width: 8.5,
    height: 52,
    borderRadius: 999,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  paceBarFill: {
    width: '100%',
    borderRadius: 999,
  },
  paceBarTick: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    fontVariant: ['tabular-nums'],
  },
  dualRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dualCard: {
    flex: 1,
    borderRadius: 24,
    borderWidth: 1,
    padding: 15,
    justifyContent: 'space-between',
    gap: 10,
  },
  arcStage: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  arcCenterPct: {
    position: 'absolute',
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 19,
    fontVariant: ['tabular-nums'],
  },
  overallBottomMeta: {
    alignItems: 'center',
    gap: 2,
  },
  overallEloInline: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  overallSubMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
    textAlign: 'center',
  },
  crowdHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  crowdHeadRight: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  macroBarsList: {
    gap: 10,
  },
  macroRow: {
    gap: 4.5,
  },
  macroLabelLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  macroLeftLbl: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
    letterSpacing: 0.3,
  },
  macroRightVal: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  macroTrack: {
    height: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  macroFill: {
    height: 4,
    borderRadius: 999,
  },
  contrastFooterCard: {
    borderRadius: 24,
    paddingVertical: 15,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  contrastCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  contrastDivider: {
    width: StyleSheet.hairlineWidth,
    marginVertical: 4,
  },
  contrastValLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  contrastVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 20,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.4,
  },
  contrastUnit: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
  },
  contrastLbl: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
  },
});
