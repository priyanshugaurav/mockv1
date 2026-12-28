import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Modal,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import {
  ArrowRight,
  ChevronRight,
  Crown,
  Gift,
  Settings,
  Share2,
  X,
} from 'lucide-react-native';
import {
  CharacterMascot,
  getRankTierFromElo,
} from '../components/CharacterMascot';
import { LangCode } from '../components/LanguageSwitcher';
import {
  ProfileShareCard,
  ProfileShareData,
} from '../components/profile/ProfileShareCard';
import { ProfileSettingsModal } from '../components/profile/ProfileSettingsModal';
import { TopicHeatmapModal } from '../components/profile/TopicHeatmapModal';
import {
  getTierBadgeLabel,
  getWeeklyLeagueRank,
} from '../data/rankData';
import { ThemePalette } from '../theme/colors';
import { getBlitzLevelInfo, loadCalcBlitzStats } from '../utils/calcBlitzStore';
import { hapticLight, hapticMedium, hapticSelection } from '../utils/haptics';
import {
  computeMasterySummary,
  getEloSeries,
  incrementReferralShare,
  loadProfileState,
  loadSampleProfileData,
  resetAllLocalAppData,
  TOTAL_FORMULAS,
} from '../utils/profileStore';
import { getReviseSnapshot } from '../utils/reviseStore';

const RUG_TEXTURE = require('../../assets/rug-texture.png');

interface ProfileScreenProps {
  theme: ThemePalette;
  liveElo: number;
  selectedLang: LangCode;
  onSelectLang: (lang: LangCode) => void;
  onResetAllData: () => void;
}

const SPARK_W = 312;
const SPARK_H = 68;
const SPARK_PAD_X = 6;
const SPARK_PAD_Y = 8;

function formatScore50(val: number | null): string {
  if (val === null) return '—';
  return Number.isInteger(val) ? `${val}` : val.toFixed(1);
}

function buildSmoothPath(coords: { x: number; y: number }[]): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) {
    return `M${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  }
  let d = `M${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 1; i < coords.length; i += 1) {
    const prev = coords[i - 1];
    const cur = coords[i];
    const midX = (prev.x + cur.x) / 2;
    d += ` C${midX.toFixed(1)} ${prev.y.toFixed(1)}, ${midX.toFixed(1)} ${cur.y.toFixed(1)}, ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`;
  }
  return d;
}

/**
 * Non-scrolling single-viewport Profile tab matching RankScreen's layout rhythm:
 * 1. Header: Profile + Share + Settings
 * 2. Asymmetric Member Pass Hero Card (kept intact: Knight spotlight + recessed 3-rating band)
 * 3. Single hairline-divided Activity strip (Mocks | Fixed | Duels | Solved)
 * 4. Flexing two-zone Progress card (smooth Bezier Elo trend + recessed Mastery band)
 * 5. Compact single-row Account strip (Free Plan | Invite 2 · 3d Pro)
 * 6. Bottom-anchored tactile cream Share Stats on WhatsApp CTA (1080x1350 export)
 */
export function ProfileScreen({
  theme,
  liveElo,
  selectedLang,
  onSelectLang,
  onResetAllData,
}: ProfileScreenProps) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const isCompact = screenHeight < 760;
  const isDark = theme.isDark;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const spotGradId = `pf-hero-spot-${uid}`;
  const heroBgGradId = `pf-hero-bg-${uid}`;
  const ctaGradId = `pf-cta-g-${uid}`;
  const sparkGradId = `pf-spark-${uid}`;

  const [profile, setProfile] = useState(() => loadProfileState());
  const [blitzStats, setBlitzStats] = useState(() => loadCalcBlitzStats());
  const [reviseSnap, setReviseSnap] = useState(() => getReviseSnapshot());
  const [trendRange, setTrendRange] = useState<14 | 30>(14);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [heatmapOpen, setHeatmapOpen] = useState(false);
  const [mocksOpen, setMocksOpen] = useState(false);
  const [activityDetailOpen, setActivityDetailOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [ctaPress] = useState(() => new Animated.Value(0));

  const shareCardRef = useRef<React.ComponentRef<typeof ViewShot>>(null);

  const terracotta = isDark ? '#C86D63' : '#A8584F';
  const emerald = isDark ? '#4C9A7A' : '#2D6E52';
  const amber = isDark ? '#E8AE4C' : '#B87612';

  const surface = isDark ? '#151419' : '#FAF8F4';
  const surfaceBand = isDark ? 'rgba(0, 0, 0, 0.28)' : 'rgba(30, 27, 24, 0.04)';
  const wellBg = isDark ? '#070709' : '#CFC6B9';
  const border = isDark ? 'rgba(255,255,255,0.085)' : 'rgba(30,27,24,0.09)';
  const topBevel = isDark ? 'rgba(255,255,255,0.13)' : '#FFFFFF';
  const divider = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(30,27,24,0.08)';

  const ctaBg = isDark ? '#F4F0E8' : '#1E1B18';
  const ctaLedge = isDark ? '#A79D8E' : '#090807';
  const ctaBorder = isDark ? '#E1D9CC' : '#312C29';
  const ctaBevel = isDark ? '#FFFFFF' : '#4E4743';
  const ctaInk = isDark ? '#141215' : '#FAF8F4';

  const rankTier = getRankTierFromElo(liveElo);
  const tierLabel = getTierBadgeLabel(liveElo);
  const leagueRank = getWeeklyLeagueRank(liveElo);
  const tierColor =
    rankTier === 'inspector'
      ? amber
      : rankTier === 'gold'
        ? '#D9A14A'
        : '#9AA4B2';

  const blitzLvInfo = getBlitzLevelInfo(blitzStats.xp);
  const mastery = useMemo(
    () => computeMasterySummary(profile.topicStats),
    [profile.topicStats]
  );

  const eloSeries = useMemo(
    () => getEloSeries(profile.eloHistory, trendRange, liveElo),
    [liveElo, profile.eloHistory, trendRange]
  );

  const overallAcc =
    profile.totalSolved > 0
      ? Math.round((profile.totalCorrect / profile.totalSolved) * 100)
      : 0;
  const mockAvgSec =
    profile.mockTotalQuestions > 0
      ? Math.round(profile.mockTotalSec / profile.mockTotalQuestions)
      : 0;
  const eloPaceLabel =
    profile.bestMockScore !== null
      ? `~${formatScore50(profile.bestMockScore)}/50 pace`
      : profile.totalSolved > 0
        ? `~${Math.round(overallAcc * 0.5)}/50 pace`
        : '—';
  const winRatePct =
    profile.duelsPlayed > 0
      ? Math.round((profile.duelWins / profile.duelsPlayed) * 100)
      : 0;
  const winRateLabel =
    profile.duelsPlayed > 0 ? `${winRatePct}% wins` : '0 duels';
  const combinedStreak = Math.max(profile.dailyStreak, blitzStats.dailyStreak);
  const lifetimeSolved = profile.totalSolved + blitzStats.totalSolved;
  const referralLeft = Math.max(0, 2 - profile.referralsSent);

  const sparkGeom = useMemo(() => {
    const pts = eloSeries.points;
    if (pts.length < 2) return null;
    const minVal = eloSeries.minElo;
    const maxVal = eloSeries.maxElo;
    const span = Math.max(10, maxVal - minVal);

    const coords = pts.map((p, idx) => {
      const x =
        SPARK_PAD_X + (idx / (pts.length - 1)) * (SPARK_W - SPARK_PAD_X * 2);
      const y =
        SPARK_H -
        SPARK_PAD_Y -
        ((p.elo - minVal) / span) * (SPARK_H - SPARK_PAD_Y * 2);
      return { x, y };
    });

    const linePath = buildSmoothPath(coords);
    const last = coords[coords.length - 1];
    const first = coords[0];
    const areaPath = `${linePath} L${last.x.toFixed(1)} ${SPARK_H} L${first.x.toFixed(1)} ${SPARK_H} Z`;
    return { linePath, areaPath, last, minVal, maxVal };
  }, [eloSeries]);

  const shareData: ProfileShareData = useMemo(
    () => ({
      displayName: profile.displayName,
      handle: profile.handle,
      tierLabel,
      rankTier,
      solvedToday: profile.solvedToday,
      dailyStreak: combinedStreak,
      soloElo: liveElo,
      eloPaceLabel,
      arenaRp: liveElo,
      leagueRank,
      winRateLabel,
      blitzBestQpm: blitzStats.bestQpmOverall,
      blitzLevel: blitzLvInfo.level,
      masteryLevel: mastery.overallLevel,
      masteredChapters: mastery.masteredChapters,
      totalChapters: mastery.totalChapters,
      totalSolved: lifetimeSolved,
    }),
    [
      blitzLvInfo.level,
      blitzStats.bestQpmOverall,
      combinedStreak,
      eloPaceLabel,
      leagueRank,
      lifetimeSolved,
      liveElo,
      mastery.masteredChapters,
      mastery.overallLevel,
      mastery.totalChapters,
      profile.displayName,
      profile.handle,
      profile.solvedToday,
      rankTier,
      tierLabel,
      winRateLabel,
    ]
  );

  const handleShareStats = useCallback(async () => {
    if (isSharing) return;
    hapticMedium();
    setIsSharing(true);
    const caption = `${profile.displayName} (${tierLabel}) · Solo Elo ${liveElo} · Arena #${leagueRank} · Blitz ${blitzStats.bestQpmOverall}/m · ${combinedStreak}d streak`;
    try {
      const captureFn = shareCardRef.current?.capture;
      if (!captureFn) throw new Error('Capture unavailable');
      const uri = await captureFn();
      const canShareFile = await Sharing.isAvailableAsync();
      if (canShareFile) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: 'Share Stats on WhatsApp',
          UTI: 'public.png',
        });
        return;
      }
      throw new Error('File sharing unavailable');
    } catch {
      await Share.share({ message: caption }).catch(() => {});
    } finally {
      setIsSharing(false);
    }
  }, [
    blitzStats.bestQpmOverall,
    combinedStreak,
    isSharing,
    leagueRank,
    liveElo,
    profile.displayName,
    tierLabel,
  ]);

  const handleReferralShare = useCallback(async () => {
    hapticSelection();
    const res = await Share.share({
      message: `Practice SSC CGL Quant with me. Use my handle ${profile.handle} — invite 2 friends to unlock 3 days Pro free.`,
    }).catch(() => null);
    if (res && res.action === Share.sharedAction) {
      setProfile(incrementReferralShare());
    }
  }, [profile.handle]);

  const handleLoadSample = useCallback(() => {
    const sample = loadSampleProfileData();
    setProfile(sample);
    setBlitzStats(loadCalcBlitzStats());
    setReviseSnap(getReviseSnapshot());
  }, []);

  const handleResetAll = useCallback(() => {
    const clean = resetAllLocalAppData();
    setProfile(clean);
    setBlitzStats(loadCalcBlitzStats());
    setReviseSnap(getReviseSnapshot());
    onResetAllData();
  }, [onResetAllData]);

  const ctaTranslateY = ctaPress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 3.5],
  });
  const ctaScale = ctaPress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.99],
  });

  const deltaPositive = eloSeries.delta >= 0;
  const knightSize = isCompact ? 82 : 98;
  const chartHeight = isCompact ? 54 : 68;

  const activityCols = [
    {
      key: 'mocks',
      value: `${profile.mocksCompleted}`,
      label: 'MOCKS',
      sub:
        profile.bestMockScore !== null
          ? `${formatScore50(profile.bestMockScore)}/50`
          : '—',
      onPress: () => {
        hapticLight();
        setMocksOpen(true);
      },
    },
    {
      key: 'fixed',
      value: `${reviseSnap.clearedTotal}`,
      label: 'FIXED',
      sub: `${reviseSnap.dueItems.length} due`,
      onPress: () => {
        hapticLight();
        setActivityDetailOpen(true);
      },
    },
    {
      key: 'duels',
      value: `${profile.duelsPlayed}`,
      label: 'DUELS',
      sub: `${profile.duelWinStreak}W strk`,
      onPress: () => {
        hapticLight();
        setActivityDetailOpen(true);
      },
    },
    {
      key: 'solved',
      value: `${lifetimeSolved}`,
      label: 'SOLVED',
      sub: profile.totalSolved > 0 ? `${overallAcc}% acc` : '0%',
      onPress: () => {
        hapticLight();
        setActivityDetailOpen(true);
      },
    },
  ];

  return (
    <View style={styles.root}>
      {/* Off-screen 360x450 share poster exported at 1080x1350 */}
      <View style={styles.offscreenHost} pointerEvents="none">
        <ViewShot
          ref={shareCardRef}
          options={{
            format: 'png',
            quality: 1,
            width: 1080,
            height: 1350,
          }}
        >
          <ProfileShareCard data={shareData} />
        </ViewShot>
      </View>

      <View
        style={[
          styles.inner,
          isCompact && styles.innerCompact,
          {
            paddingTop: Math.max(insets.top, 12) + 4,
            paddingBottom: 12,
          },
        ]}
      >
        {/* 1. Header */}
        <View style={styles.headerRow}>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
            Profile
          </Text>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={handleShareStats}
              activeOpacity={0.78}
              style={[
                styles.iconBtn,
                { backgroundColor: surface, borderColor: border },
              ]}
              accessibilityLabel="Share profile stats"
            >
              <Share2 size={16} color={theme.textPrimary} strokeWidth={2.1} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                hapticLight();
                setSettingsOpen(true);
              }}
              activeOpacity={0.78}
              style={[
                styles.iconBtn,
                { backgroundColor: surface, borderColor: border },
              ]}
              accessibilityLabel="Open settings"
            >
              <Settings size={17} color={theme.textPrimary} strokeWidth={2.1} />
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Top Asymmetric Member Pass Hero Card (kept intact) */}
        <View style={[styles.heroWell, { backgroundColor: wellBg }]}>
          <View
            style={[
              styles.heroCard,
              {
                backgroundColor: surface,
                borderColor: border,
                borderTopColor: topBevel,
              },
            ]}
          >
            <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
              <Defs>
                <LinearGradient id={heroBgGradId} x1="0" y1="0" x2="0" y2="1">
                  <Stop
                    offset="0%"
                    stopColor={isDark ? '#1B1A22' : '#FCFBF8'}
                  />
                  <Stop
                    offset="100%"
                    stopColor={isDark ? '#121116' : '#F3EEE7'}
                  />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${heroBgGradId})`} />
            </Svg>

            <Image
              source={RUG_TEXTURE}
              resizeMode="cover"
              style={[
                StyleSheet.absoluteFill,
                { opacity: isDark ? 0.04 : 0.025 },
              ]}
              pointerEvents="none"
            />

            <Svg
              width={172}
              height={144}
              viewBox="0 0 172 144"
              style={styles.heroSpot}
              pointerEvents="none"
            >
              <Defs>
                <RadialGradient id={spotGradId} cx="58%" cy="52%" rx="50%" ry="50%">
                  <Stop
                    offset="0%"
                    stopColor={tierColor}
                    stopOpacity={isDark ? '0.16' : '0.1'}
                  />
                  <Stop offset="100%" stopColor={tierColor} stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Rect x="0" y="0" width="172" height="144" fill={`url(#${spotGradId})`} />
              <Ellipse
                cx="104"
                cy="116"
                rx="36"
                ry="5.5"
                fill={isDark ? '#050507' : '#C8C1B8'}
                fillOpacity={isDark ? 0.62 : 0.36}
              />
            </Svg>

            <View style={[styles.heroTopRow, isCompact && styles.heroTopCompact]}>
              <View style={styles.heroLeft}>
                <View style={styles.tierRow}>
                  <View
                    style={[styles.tierDot, { backgroundColor: tierColor }]}
                  />
                  <Text style={[styles.tierKicker, { color: tierColor }]}>
                    {`${tierLabel} · #${leagueRank}`}
                  </Text>
                </View>

                <View style={styles.nameBlock}>
                  <Text
                    style={[
                      styles.displayName,
                      isCompact && styles.displayNameCompact,
                      { color: theme.textPrimary },
                    ]}
                    numberOfLines={1}
                  >
                    {profile.displayName}
                  </Text>
                  <Text style={[styles.handleText, { color: theme.textMuted }]}>
                    {profile.handle}
                  </Text>
                </View>

                <Text style={[styles.streakLine, { color: theme.textSecondary }]}>
                  <Text style={[styles.streakBold, { color: theme.textPrimary }]}>
                    {`${combinedStreak}d`}
                  </Text>
                  {' streak  ·  '}
                  <Text style={[styles.streakBold, { color: theme.textPrimary }]}>
                    {profile.solvedToday}
                  </Text>
                  {' today'}
                </Text>
              </View>

              <View style={styles.heroRight} pointerEvents="none">
                <CharacterMascot size={knightSize} rankTier={rankTier} />
              </View>
            </View>

            <View
              style={[
                styles.ratingsBand,
                isCompact && styles.ratingsBandCompact,
                { backgroundColor: surfaceBand, borderTopColor: divider },
              ]}
            >
              <View style={styles.scoreCol}>
                <Text
                  style={[
                    styles.scoreVal,
                    isCompact && styles.scoreValCompact,
                    { color: theme.textPrimary },
                  ]}
                >
                  {liveElo.toLocaleString('en-US')}
                </Text>
                <Text style={[styles.scoreKicker, { color: terracotta }]}>
                  SOLO ELO
                </Text>
                <Text style={[styles.scoreSub, { color: theme.textMuted }]}>
                  {eloPaceLabel}
                </Text>
              </View>

              <View style={[styles.vertRule, { backgroundColor: divider }]} />

              <View style={styles.scoreCol}>
                <Text
                  style={[
                    styles.scoreVal,
                    isCompact && styles.scoreValCompact,
                    { color: theme.textPrimary },
                  ]}
                >
                  {liveElo.toLocaleString('en-US')}
                </Text>
                <Text style={[styles.scoreKicker, { color: emerald }]}>
                  ARENA RP
                </Text>
                <Text style={[styles.scoreSub, { color: theme.textMuted }]}>
                  {winRateLabel}
                </Text>
              </View>

              <View style={[styles.vertRule, { backgroundColor: divider }]} />

              <View style={styles.scoreCol}>
                <Text
                  style={[
                    styles.scoreVal,
                    isCompact && styles.scoreValCompact,
                    { color: theme.textPrimary },
                  ]}
                >
                  {`${blitzStats.bestQpmOverall}/m`}
                </Text>
                <Text style={[styles.scoreKicker, { color: amber }]}>
                  BLITZ PB
                </Text>
                <Text style={[styles.scoreSub, { color: theme.textMuted }]}>
                  {blitzStats.totalRuns > 0
                    ? `Level ${blitzLvInfo.level}`
                    : 'No runs'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* 3. Unified Hairline Activity Bar (4 crisp columns, zero boxy noise) */}
        <View
          style={[
            styles.activityBar,
            { backgroundColor: surface, borderColor: border },
          ]}
        >
          {activityCols.map((col, idx) => (
            <React.Fragment key={col.key}>
              {idx > 0 ? (
                <View style={[styles.actDivider, { backgroundColor: divider }]} />
              ) : null}
              <Pressable
                onPress={col.onPress}
                style={({ pressed }) => [
                  styles.actCol,
                  isCompact && styles.actColCompact,
                  pressed && {
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.04)'
                      : 'rgba(30,27,24,0.04)',
                  },
                ]}
              >
                <Text style={[styles.actVal, { color: theme.textPrimary }]}>
                  {col.value}
                </Text>
                <Text style={[styles.actLabel, { color: theme.textSecondary }]}>
                  {col.label}
                </Text>
                <Text
                  style={[styles.actSub, { color: theme.textMuted }]}
                  numberOfLines={1}
                >
                  {col.sub}
                </Text>
              </Pressable>
            </React.Fragment>
          ))}
        </View>

        {/* 4. Flexing Two-Zone Progress Card (fills remaining viewport cleanly) */}
        <View
          style={[
            styles.progressCard,
            { backgroundColor: surface, borderColor: border },
          ]}
        >
          <View
            style={[
              styles.progressUpper,
              isCompact && styles.progressUpperCompact,
            ]}
          >
            <View style={styles.trendHeader}>
              <View style={styles.trendLeft}>
                <Text style={[styles.microKicker, { color: theme.textMuted }]}>
                  ELO TREND
                </Text>
                <View style={styles.deltaRow}>
                  <Text
                    style={[
                      styles.deltaHero,
                      {
                        color:
                          eloSeries.points.length < 2
                            ? theme.textSecondary
                            : deltaPositive
                              ? emerald
                              : terracotta,
                      },
                    ]}
                  >
                    {eloSeries.points.length < 2
                      ? '0 Elo'
                      : `${deltaPositive ? '+' : '−'}${Math.abs(eloSeries.delta)} Elo`}
                  </Text>
                  <Text style={[styles.bestMockInline, { color: theme.textMuted }]}>
                    {`· Best ${formatScore50(profile.bestMockScore)}/50`}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.rangePill,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.05)'
                      : 'rgba(30,27,24,0.06)',
                  },
                ]}
              >
                {([14, 30] as const).map((days) => {
                  const active = trendRange === days;
                  return (
                    <Pressable
                      key={days}
                      onPress={() => {
                        hapticLight();
                        setTrendRange(days);
                      }}
                      style={[
                        styles.rangeBtn,
                        active && {
                          backgroundColor: isDark ? '#F4F0E8' : '#1E1B18',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.rangeText,
                          {
                            color: active
                              ? isDark
                                ? '#141215'
                                : '#FAF8F4'
                              : theme.textMuted,
                          },
                        ]}
                      >
                        {`${days}d`}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.chartFlex}>
              {sparkGeom ? (
                <>
                  <Svg
                    width="100%"
                    height={chartHeight}
                    viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
                  >
                    <Defs>
                      <LinearGradient id={sparkGradId} x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0%" stopColor={terracotta} stopOpacity="0.26" />
                        <Stop offset="100%" stopColor={terracotta} stopOpacity="0" />
                      </LinearGradient>
                    </Defs>
                    <Line
                      x1={0}
                      y1={SPARK_PAD_Y}
                      x2={SPARK_W}
                      y2={SPARK_PAD_Y}
                      stroke={divider}
                      strokeDasharray="3 4"
                      strokeWidth={1}
                    />
                    <Line
                      x1={0}
                      y1={SPARK_H - SPARK_PAD_Y}
                      x2={SPARK_W}
                      y2={SPARK_H - SPARK_PAD_Y}
                      stroke={divider}
                      strokeDasharray="3 4"
                      strokeWidth={1}
                    />
                    <Path d={sparkGeom.areaPath} fill={`url(#${sparkGradId})`} />
                    <Path
                      d={sparkGeom.linePath}
                      fill="none"
                      stroke={terracotta}
                      strokeWidth={2.3}
                      strokeLinecap="round"
                    />
                    <Circle
                      cx={sparkGeom.last.x}
                      cy={sparkGeom.last.y}
                      r={4}
                      fill={terracotta}
                    />
                  </Svg>
                  <View style={styles.axisRow}>
                    <Text style={[styles.axisText, { color: theme.textMuted }]}>
                      {sparkGeom.minVal.toLocaleString('en-US')}
                    </Text>
                    <Text style={[styles.axisText, { color: theme.textMuted }]}>
                      {sparkGeom.maxVal.toLocaleString('en-US')}
                    </Text>
                  </View>
                </>
              ) : (
                <Text style={[styles.axisText, { color: theme.textMuted }]}>
                  Finish a mock to plot your Elo curve.
                </Text>
              )}
            </View>
          </View>

          <Pressable
            onPress={() => {
              hapticLight();
              setHeatmapOpen(true);
            }}
            style={({ pressed }) => [
              styles.masteryBand,
              isCompact && styles.masteryBandCompact,
              { backgroundColor: surfaceBand, borderTopColor: divider },
              pressed && { opacity: 0.78 },
            ]}
          >
            <View style={styles.masteryTop}>
              <Text style={[styles.microKicker, { color: emerald }]}>
                {`SYLLABUS MASTERY · LV ${mastery.overallLevel}/10`}
              </Text>
              <View style={styles.masteryRight}>
                <Text style={[styles.masteryFrac, { color: theme.textPrimary }]}>
                  {`${mastery.masteredChapters}/${mastery.totalChapters}`}
                </Text>
                <ChevronRight size={13} color={theme.textMuted} strokeWidth={2.2} />
              </View>
            </View>

            <View
              style={[
                styles.progressTrack,
                {
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.08)'
                    : 'rgba(30,27,24,0.09)',
                },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.max(
                      mastery.masteredChapters > 0 || mastery.progressToNext > 0
                        ? 4
                        : 0,
                      Math.round(mastery.progressToNext * 100)
                    )}%`,
                    backgroundColor: emerald,
                  },
                ]}
              />
            </View>
          </Pressable>
        </View>

        {/* 5. Compact Single-Row Account Strip (Plan | Invite Referral) */}
        <View
          style={[
            styles.accountBar,
            { backgroundColor: surface, borderColor: border },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              hapticLight();
              setPlanOpen(true);
            }}
            style={styles.accountHalf}
          >
            <Crown
              size={14}
              color={profile.isPro ? amber : theme.textSecondary}
              strokeWidth={2}
            />
            <Text
              style={[styles.accountText, { color: theme.textPrimary }]}
              numberOfLines={1}
            >
              {profile.isPro ? 'Pro Pass' : 'Free Plan'}
            </Text>
            <ChevronRight size={13} color={theme.textMuted} strokeWidth={2} />
          </TouchableOpacity>

          <View style={[styles.accountRule, { backgroundColor: divider }]} />

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleReferralShare}
            style={styles.accountHalf}
          >
            <Gift size={14} color={emerald} strokeWidth={2} />
            <Text
              style={[styles.accountText, { color: emerald }]}
              numberOfLines={1}
            >
              {profile.isPro
                ? 'Pro unlocked'
                : `Invite ${referralLeft} · 3d Pro`}
            </Text>
            <ChevronRight size={13} color={emerald} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        {/* 6. Bottom-Anchored Tactile Cream CTA (matches RankScreen Play Match rhythm) */}
        <View style={[styles.ctaWell, { backgroundColor: ctaLedge }]}>
          <Animated.View
            style={{
              transform: [{ translateY: ctaTranslateY }, { scale: ctaScale }],
            }}
          >
            <Pressable
              disabled={isSharing}
              onPressIn={() => {
                hapticLight();
                Animated.timing(ctaPress, {
                  toValue: 1,
                  duration: 45,
                  easing: Easing.out(Easing.quad),
                  useNativeDriver: true,
                }).start();
              }}
              onPressOut={() => {
                Animated.spring(ctaPress, {
                  toValue: 0,
                  damping: 12,
                  stiffness: 380,
                  useNativeDriver: true,
                }).start();
              }}
              onPress={handleShareStats}
              style={[
                styles.ctaBtn,
                isCompact && styles.ctaBtnCompact,
                {
                  backgroundColor: ctaBg,
                  borderColor: ctaBorder,
                  borderTopColor: ctaBevel,
                },
              ]}
            >
              <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
                <Defs>
                  <LinearGradient id={ctaGradId} x1="0" y1="0" x2="0" y2="1">
                    <Stop
                      offset="0%"
                      stopColor={isDark ? '#F7F4ED' : '#292522'}
                    />
                    <Stop
                      offset="100%"
                      stopColor={isDark ? '#EAE3D6' : '#161412'}
                    />
                  </LinearGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${ctaGradId})`} />
              </Svg>
              {isSharing ? (
                <ActivityIndicator size="small" color={ctaInk} />
              ) : (
                <>
                  <Text style={[styles.ctaText, { color: ctaInk }]}>
                    Share Stats on WhatsApp
                  </Text>
                  <ArrowRight size={15} color={ctaInk} strokeWidth={2.5} />
                </>
              )}
            </Pressable>
          </Animated.View>
        </View>
      </View>

      {/* Modals */}
      <ProfileSettingsModal
        visible={settingsOpen}
        theme={theme}
        displayName={profile.displayName}
        handle={profile.handle}
        selectedLang={selectedLang}
        soundEnabled={profile.soundEnabled}
        onSelectLang={onSelectLang}
        onIdentityChange={(displayName, handle) =>
          setProfile((prev) => ({ ...prev, displayName, handle }))
        }
        onSoundChange={(soundEnabled) =>
          setProfile((prev) => ({ ...prev, soundEnabled }))
        }
        onLoadSampleData={handleLoadSample}
        onResetAllData={handleResetAll}
        onClose={() => setSettingsOpen(false)}
      />

      <TopicHeatmapModal
        visible={heatmapOpen}
        theme={theme}
        topicStats={profile.topicStats}
        onClose={() => setHeatmapOpen(false)}
      />

      {/* Completed Mocks History Sheet */}
      <Modal
        visible={mocksOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setMocksOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setMocksOpen(false)}
          />
          <View
            style={[
              styles.sheetCard,
              {
                backgroundColor: isDark ? '#121216' : '#F6F2EC',
                borderColor: border,
                paddingBottom: Math.max(insets.bottom, 16) + 12,
              },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.textPrimary }]}>
                Completed mocks
              </Text>
              <TouchableOpacity onPress={() => setMocksOpen(false)} hitSlop={8}>
                <X size={18} color={theme.textSecondary} strokeWidth={2.2} />
              </TouchableOpacity>
            </View>

            {profile.mockHistory.length === 0 ? (
              <Text style={[styles.sheetEmpty, { color: theme.textMuted }]}>
                No completed mocks yet.
              </Text>
            ) : (
              profile.mockHistory.map((m, idx) => (
                <View
                  key={m.id}
                  style={[
                    styles.mockRow,
                    idx < profile.mockHistory.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: divider,
                    },
                  ]}
                >
                  <View style={styles.mockLeft}>
                    <Text style={[styles.listTitle, { color: theme.textPrimary }]}>
                      {m.title}
                    </Text>
                    <Text style={[styles.listSub, { color: theme.textMuted }]}>
                      {`${m.dateLabel} · ${m.correctCount}✓ ${m.wrongCount}× ${m.skippedCount} skip · ${m.avgSecPerQ}s/Q`}
                    </Text>
                  </View>
                  <View style={styles.mockRight}>
                    <Text style={[styles.mockScore, { color: theme.textPrimary }]}>
                      {`${formatScore50(m.score50)}/50`}
                    </Text>
                    <Text
                      style={[
                        styles.mockDelta,
                        { color: m.eloDelta >= 0 ? emerald : terracotta },
                      ]}
                    >
                      {`${m.eloDelta >= 0 ? '+' : '−'}${Math.abs(m.eloDelta)} Elo`}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
        </View>
      </Modal>

      {/* Full Activity Breakdown Sheet */}
      <Modal
        visible={activityDetailOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setActivityDetailOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setActivityDetailOpen(false)}
          />
          <View
            style={[
              styles.sheetCard,
              {
                backgroundColor: isDark ? '#121216' : '#F6F2EC',
                borderColor: border,
                paddingBottom: Math.max(insets.bottom, 16) + 12,
              },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.textPrimary }]}>
                Activity summary
              </Text>
              <TouchableOpacity
                onPress={() => setActivityDetailOpen(false)}
                hitSlop={8}
              >
                <X size={18} color={theme.textSecondary} strokeWidth={2.2} />
              </TouchableOpacity>
            </View>

            {[
              {
                title: 'Mocks & Tests',
                sub: `Best ${formatScore50(profile.bestMockScore)}/50 · Avg ${mockAvgSec > 0 ? `${mockAvgSec}s/Q` : '—'}`,
                val: `${profile.mocksCompleted} mocks`,
              },
              {
                title: 'Revise & Leaks',
                sub: `${reviseSnap.dueItems.length} waiting · ${profile.formulasMastered}/${TOTAL_FORMULAS} formulas`,
                val: `${reviseSnap.clearedTotal} fixed`,
              },
              {
                title: 'Rank & Sprints',
                sub: `${profile.duelWinStreak}W streak · ${profile.sprintsPlayed} 9 PM Sprints`,
                val: `${profile.duelsPlayed} duels`,
              },
              {
                title: 'Total Grind',
                sub: `${overallAcc}% accuracy across practice & mocks`,
                val: `${lifetimeSolved} Qs`,
              },
            ].map((row, idx, arr) => (
              <View
                key={row.title}
                style={[
                  styles.mockRow,
                  idx < arr.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: divider,
                  },
                ]}
              >
                <View style={styles.mockLeft}>
                  <Text style={[styles.listTitle, { color: theme.textPrimary }]}>
                    {row.title}
                  </Text>
                  <Text style={[styles.listSub, { color: theme.textMuted }]}>
                    {row.sub}
                  </Text>
                </View>
                <Text style={[styles.detailVal, { color: theme.textPrimary }]}>
                  {row.val}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </Modal>

      {/* Plan Modal */}
      <Modal
        visible={planOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPlanOpen(false)}
      >
        <View style={styles.planBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setPlanOpen(false)}
          />
          <View
            style={[
              styles.planCard,
              {
                backgroundColor: isDark ? '#141418' : '#FAF8F4',
                borderColor: border,
              },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.textPrimary }]}>
                {profile.isPro ? 'Pro Pass Active' : 'Free vs Pro Pass'}
              </Text>
              <TouchableOpacity onPress={() => setPlanOpen(false)} hitSlop={8}>
                <X size={18} color={theme.textSecondary} strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.planBody, { color: theme.textSecondary }]}>
              Free covers daily practice, Calc Blitz, 9 PM Sprint, and your Mistakes queue. Pro unlocks unlimited full mocks and priority duel rooms.
            </Text>
            <TouchableOpacity
              onPress={() => {
                setPlanOpen(false);
                handleReferralShare();
              }}
              activeOpacity={0.85}
              style={[styles.planCta, { backgroundColor: ctaBg }]}
            >
              <Text style={[styles.planCtaText, { color: ctaInk }]}>
                Invite 2 friends for 3 days Pro free
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  offscreenHost: {
    position: 'absolute',
    left: -9999,
    top: 0,
    opacity: 0.99,
  },
  inner: {
    flex: 1,
    paddingHorizontal: 16,
    gap: 11,
  },
  innerCompact: {
    gap: 8,
  },

  /* 1. Header */
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 27,
    letterSpacing: -0.7,
    lineHeight: 32,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* 2. Top Asymmetric Member Pass Hero Card */
  heroWell: {
    borderRadius: 23,
    paddingBottom: 3.5,
  },
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    borderTopWidth: 1.5,
    overflow: 'hidden',
    position: 'relative',
  },
  heroSpot: {
    position: 'absolute',
    top: 0,
    right: -8,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 17,
    paddingRight: 10,
    paddingTop: 13,
    paddingBottom: 11,
    zIndex: 2,
  },
  heroTopCompact: {
    paddingTop: 10,
    paddingBottom: 8,
  },
  heroLeft: {
    flex: 1,
    gap: 8,
    paddingRight: 6,
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tierDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  tierKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.25,
    fontVariant: ['tabular-nums'],
  },
  nameBlock: {
    gap: 1,
  },
  displayName: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 24,
    lineHeight: 27,
    letterSpacing: -0.6,
  },
  displayNameCompact: {
    fontSize: 21,
    lineHeight: 24,
  },
  handleText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
  },
  streakLine: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  streakBold: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontVariant: ['tabular-nums'],
  },
  heroRight: {
    width: 106,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingsBand: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
    zIndex: 2,
  },
  ratingsBandCompact: {
    paddingVertical: 8,
  },
  scoreCol: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
    paddingHorizontal: 3,
  },
  vertRule: {
    width: StyleSheet.hairlineWidth,
    height: 34,
  },
  scoreVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 20,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  scoreValCompact: {
    fontSize: 18,
  },
  scoreKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9,
    letterSpacing: 1.1,
  },
  scoreSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },

  /* 3. Unified Hairline Activity Bar */
  activityBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  actDivider: {
    width: StyleSheet.hairlineWidth,
    height: 30,
  },
  actCol: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 2,
    gap: 1,
  },
  actColCompact: {
    paddingVertical: 7,
  },
  actVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  actLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 8.5,
    letterSpacing: 0.9,
  },
  actSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 9.5,
    fontVariant: ['tabular-nums'],
  },

  /* 4. Flexing Two-Zone Progress Card */
  progressCard: {
    flex: 1,
    minHeight: 150,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  progressUpper: {
    flex: 1,
    paddingHorizontal: 15,
    paddingTop: 12,
    paddingBottom: 6,
    gap: 4,
    justifyContent: 'space-between',
  },
  progressUpperCompact: {
    paddingTop: 10,
    paddingBottom: 4,
  },
  microKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.15,
  },
  trendHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  trendLeft: {
    flex: 1,
    gap: 1,
  },
  deltaRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  deltaHero: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  bestMockInline: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  rangePill: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 2,
    gap: 2,
  },
  rangeBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  rangeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  chartFlex: {
    flex: 1,
    justifyContent: 'center',
    gap: 2,
  },
  axisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  axisText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  masteryBand: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 15,
    paddingVertical: 11,
    gap: 6,
  },
  masteryBandCompact: {
    paddingVertical: 8,
  },
  masteryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  masteryRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  masteryFrac: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },

  /* 5. Single-Row Account Strip */
  accountBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    minHeight: 44,
    overflow: 'hidden',
  },
  accountHalf: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 11,
  },
  accountRule: {
    width: StyleSheet.hairlineWidth,
    height: 20,
  },
  accountText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
    flexShrink: 1,
  },

  /* 6. Bottom Tactile Cream CTA */
  ctaWell: {
    borderRadius: 17,
    paddingBottom: 4,
  },
  ctaBtn: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderTopWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    overflow: 'hidden',
  },
  ctaBtnCompact: {
    minHeight: 44,
  },
  ctaText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
    letterSpacing: -0.1,
  },

  /* Modals */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 4,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sheetTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 19,
  },
  sheetEmpty: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
    paddingVertical: 18,
  },
  mockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 12,
  },
  mockLeft: {
    flex: 1,
    gap: 2,
  },
  listTitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14,
  },
  listSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  mockRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  mockScore: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  mockDelta: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  detailVal: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  planBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  planCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  planBody: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13.5,
    lineHeight: 20,
  },
  planCta: {
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  planCtaText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
  },
});
