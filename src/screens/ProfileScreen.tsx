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

const SPARK_W = 132;
const SPARK_H = 38;
const SPARK_PAD = 4;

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
 * Balanced, non-scrolling single-viewport Profile screen:
 * 1. Header: Profile + Share + Settings
 * 2. Asymmetric Member Pass Hero Card (Knight spotlight + recessed 3-rating band)
 * 3. Side-by-side Bento Insights: Syllabus Mastery Ring | Compact Elo Trend
 * 4. Unified 2x2 Crosshair Stats Card (full-width legible metrics, zero box soup)
 * 5. Single-row Account bar (Free Plan | Invite · 3d Pro)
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
  const trackColor = isDark
    ? 'rgba(255,255,255,0.08)'
    : 'rgba(30,27,24,0.09)';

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
        SPARK_PAD + (idx / (pts.length - 1)) * (SPARK_W - SPARK_PAD * 2);
      const y =
        SPARK_H -
        SPARK_PAD -
        ((p.elo - minVal) / span) * (SPARK_H - SPARK_PAD * 2);
      return { x, y };
    });

    const linePath = buildSmoothPath(coords);
    const last = coords[coords.length - 1];
    const first = coords[0];
    const areaPath = `${linePath} L${last.x.toFixed(1)} ${SPARK_H} L${first.x.toFixed(1)} ${SPARK_H} Z`;
    return { linePath, areaPath, last };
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
  const knightSize = isCompact ? 80 : 94;

  // Circular Syllabus Mastery ring math
  const ringSize = isCompact ? 54 : 62;
  const ringStroke = 5;
  const ringRadius = (ringSize - ringStroke) / 2;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringProgress = Math.max(
    0,
    Math.min(1, mastery.overallLevel / 10 + mastery.progressToNext * 0.1)
  );
  const ringOffset = ringCirc * (1 - ringProgress);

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

        {/* 3. Balanced 2-Column Insights Bento: Mastery Ring | Compact Elo Trend */}
        <View style={[styles.insightsRow, isCompact && styles.insightsRowCompact]}>
          {/* Left: Syllabus Mastery Circular Ring */}
          <Pressable
            onPress={() => {
              hapticLight();
              setHeatmapOpen(true);
            }}
            style={({ pressed }) => [
              styles.insightCard,
              {
                backgroundColor: surface,
                borderColor: border,
                borderTopColor: topBevel,
              },
              pressed && { opacity: 0.8 },
            ]}
          >
            <View style={styles.insightHead}>
              <Text style={[styles.microKicker, { color: emerald }]}>
                SYLLABUS
              </Text>
              <ChevronRight size={13} color={theme.textMuted} strokeWidth={2.2} />
            </View>

            <View style={styles.ringCenter}>
              <View style={{ width: ringSize, height: ringSize }}>
                <Svg width={ringSize} height={ringSize}>
                  <Circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={ringRadius}
                    stroke={trackColor}
                    strokeWidth={ringStroke}
                    fill="none"
                  />
                  <Circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={ringRadius}
                    stroke={emerald}
                    strokeWidth={ringStroke}
                    strokeDasharray={`${ringCirc} ${ringCirc}`}
                    strokeDashoffset={ringOffset}
                    strokeLinecap="round"
                    fill="none"
                    transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
                  />
                </Svg>
                <View style={[StyleSheet.absoluteFill, styles.ringLabelOverlay]}>
                  <Text style={[styles.ringVal, { color: theme.textPrimary }]}>
                    {`L${mastery.overallLevel}`}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.insightFoot}>
              <Text style={[styles.insightMainText, { color: theme.textPrimary }]}>
                {`${mastery.masteredChapters} / ${mastery.totalChapters}`}
              </Text>
              <Text style={[styles.insightSubText, { color: theme.textMuted }]}>
                topics mastered
              </Text>
            </View>
          </Pressable>

          {/* Right: Compact Elo Sparkline (small & quiet) */}
          <View
            style={[
              styles.insightCard,
              {
                backgroundColor: surface,
                borderColor: border,
                borderTopColor: topBevel,
              },
            ]}
          >
            <View style={styles.insightHead}>
              <Text style={[styles.microKicker, { color: terracotta }]}>
                ELO TREND
              </Text>
              <TouchableOpacity
                onPress={() => {
                  hapticLight();
                  setTrendRange((r) => (r === 14 ? 30 : 14));
                }}
                hitSlop={8}
              >
                <Text style={[styles.rangeChipText, { color: theme.textSecondary }]}>
                  {`${trendRange}d`}
                </Text>
              </TouchableOpacity>
            </View>

            <Text
              style={[
                styles.eloDeltaBig,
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
                : `${deltaPositive ? '+' : '−'}${Math.abs(eloSeries.delta)}`}
            </Text>

            <View style={styles.compactSparkWrap}>
              {sparkGeom ? (
                <Svg
                  width="100%"
                  height={SPARK_H}
                  viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
                >
                  <Defs>
                    <LinearGradient id={sparkGradId} x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0%" stopColor={terracotta} stopOpacity="0.24" />
                      <Stop offset="100%" stopColor={terracotta} stopOpacity="0" />
                    </LinearGradient>
                  </Defs>
                  <Path d={sparkGeom.areaPath} fill={`url(#${sparkGradId})`} />
                  <Path
                    d={sparkGeom.linePath}
                    fill="none"
                    stroke={terracotta}
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                  <Circle
                    cx={sparkGeom.last.x}
                    cy={sparkGeom.last.y}
                    r={3}
                    fill={terracotta}
                  />
                </Svg>
              ) : (
                <View style={[styles.sparkEmptyLine, { backgroundColor: divider }]} />
              )}
            </View>

            <Text style={[styles.insightSubText, { color: theme.textMuted }]}>
              {`Best mock ${formatScore50(profile.bestMockScore)}/50`}
            </Text>
          </View>
        </View>

        {/* 4. Unified 2x2 Crosshair Stats Card (fills viewport cleanly with readable text) */}
        <View
          style={[
            styles.bentoCard,
            {
              backgroundColor: surface,
              borderColor: border,
              borderTopColor: topBevel,
            },
          ]}
        >
          <View style={styles.bentoRow}>
            <Pressable
              onPress={() => {
                hapticLight();
                setMocksOpen(true);
              }}
              style={({ pressed }) => [
                styles.bentoCell,
                pressed && { backgroundColor: surfaceBand },
              ]}
            >
              <View style={styles.bentoHead}>
                <Text style={[styles.microKicker, { color: terracotta }]}>
                  MOCKS
                </Text>
                <ChevronRight size={13} color={theme.textMuted} strokeWidth={2.2} />
              </View>
              <Text
                style={[
                  styles.bentoVal,
                  isCompact && styles.bentoValCompact,
                  { color: theme.textPrimary },
                ]}
              >
                {profile.mocksCompleted}
              </Text>
              <Text style={[styles.bentoSub, { color: theme.textMuted }]} numberOfLines={1}>
                {profile.mocksCompleted > 0
                  ? `Best ${formatScore50(profile.bestMockScore)}/50 · ${mockAvgSec}s/Q`
                  : 'No mocks yet'}
              </Text>
            </Pressable>

            <View style={[styles.bentoVert, { backgroundColor: divider }]} />

            <View style={styles.bentoCell}>
              <Text style={[styles.microKicker, { color: amber }]}>
                FIXED
              </Text>
              <Text
                style={[
                  styles.bentoVal,
                  isCompact && styles.bentoValCompact,
                  { color: theme.textPrimary },
                ]}
              >
                {reviseSnap.clearedTotal}
              </Text>
              <Text style={[styles.bentoSub, { color: theme.textMuted }]} numberOfLines={1}>
                {`${reviseSnap.dueItems.length} due · ${profile.formulasMastered}/${TOTAL_FORMULAS} formulas`}
              </Text>
            </View>
          </View>

          <View style={[styles.bentoHoriz, { backgroundColor: divider }]} />

          <View style={styles.bentoRow}>
            <View style={styles.bentoCell}>
              <Text style={[styles.microKicker, { color: emerald }]}>
                RANK & SPRINT
              </Text>
              <Text
                style={[
                  styles.bentoVal,
                  isCompact && styles.bentoValCompact,
                  { color: theme.textPrimary },
                ]}
              >
                {`${profile.duelsPlayed} duels`}
              </Text>
              <Text style={[styles.bentoSub, { color: theme.textMuted }]} numberOfLines={1}>
                {`${profile.duelWinStreak}W streak · ${profile.sprintsPlayed} Sprints`}
              </Text>
            </View>

            <View style={[styles.bentoVert, { backgroundColor: divider }]} />

            <View style={styles.bentoCell}>
              <Text style={[styles.microKicker, { color: theme.textSecondary }]}>
                SOLVED
              </Text>
              <Text
                style={[
                  styles.bentoVal,
                  isCompact && styles.bentoValCompact,
                  { color: theme.textPrimary },
                ]}
              >
                {`${lifetimeSolved} Qs`}
              </Text>
              <Text style={[styles.bentoSub, { color: theme.textMuted }]} numberOfLines={1}>
                {profile.totalSolved > 0
                  ? `${overallAcc}% accuracy overall`
                  : '0% accuracy'}
              </Text>
            </View>
          </View>
        </View>

        {/* 5. Compact Single-Row Account Strip */}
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

        {/* 6. Bottom Tactile Cream CTA */}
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
    gap: 10,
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
    lineHeight: 31,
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
    paddingTop: 12,
    paddingBottom: 10,
    zIndex: 2,
  },
  heroTopCompact: {
    paddingTop: 9,
    paddingBottom: 7,
  },
  heroLeft: {
    flex: 1,
    gap: 7,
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
    width: 104,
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

  /* 3. Balanced 2-Column Insights Bento */
  insightsRow: {
    flexDirection: 'row',
    gap: 10,
    height: 142,
  },
  insightsRowCompact: {
    height: 124,
    gap: 8,
  },
  insightCard: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    borderTopWidth: 1.5,
    paddingHorizontal: 13,
    paddingVertical: 11,
    justifyContent: 'space-between',
  },
  insightHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  microKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.15,
  },
  ringCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringLabelOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  insightFoot: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 4,
  },
  insightMainText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  insightSubText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  rangeChipText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  eloDeltaBig: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  compactSparkWrap: {
    justifyContent: 'center',
    height: SPARK_H,
  },
  sparkEmptyLine: {
    width: '100%',
    height: 1.5,
    borderRadius: 1,
  },

  /* 4. Unified 2x2 Crosshair Stats Card */
  bentoCard: {
    flex: 1,
    minHeight: 132,
    borderRadius: 18,
    borderWidth: 1,
    borderTopWidth: 1.5,
    overflow: 'hidden',
  },
  bentoRow: {
    flex: 1,
    flexDirection: 'row',
  },
  bentoVert: {
    width: StyleSheet.hairlineWidth,
  },
  bentoHoriz: {
    height: StyleSheet.hairlineWidth,
  },
  bentoCell: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    justifyContent: 'center',
    gap: 2,
  },
  bentoHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bentoVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 21,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  bentoValCompact: {
    fontSize: 18.5,
  },
  bentoSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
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
    paddingVertical: 10,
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
    minHeight: 46,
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
    minHeight: 42,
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
