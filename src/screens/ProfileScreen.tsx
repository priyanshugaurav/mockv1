import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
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

interface ProfileScreenProps {
  theme: ThemePalette;
  liveElo: number;
  selectedLang: LangCode;
  onSelectLang: (lang: LangCode) => void;
  onResetAllData: () => void;
}

const SPARK_W = 316;
const SPARK_H = 84;
const SPARK_PAD_X = 6;
const SPARK_PAD_Y = 9;

function formatScore50(val: number | null): string {
  if (val === null) return '—';
  return Number.isInteger(val) ? `${val}` : val.toFixed(1);
}

/**
 * Clean, section-organized Profile tab matching the Rank & Mistakes visual DNA:
 * 1. Header: Profile + Share + Settings
 * 2. Unified Hero Player Card: Spotlight Knight, identity, 3 core ratings, compact cream share CTA
 * 3. ACTIVITY: Single horizontal row of 4 compact mini-cards (Mocks, Fixed, Duels, Solved)
 * 4. PROGRESS: Unified Elo trend chart (14d/30d) + Syllabus Mastery row (opens 43-topic heatmap)
 * 5. ACCOUNT: Free/Pro Plan + Invite Referral row
 */
export function ProfileScreen({
  theme,
  liveElo,
  selectedLang,
  onSelectLang,
  onResetAllData,
}: ProfileScreenProps) {
  const insets = useSafeAreaInsets();
  const isDark = theme.isDark;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const spotGradId = `pf-hero-spot-${uid}`;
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
  const surface = isDark
    ? 'rgba(20, 20, 24, 0.74)'
    : 'rgba(255, 253, 250, 0.9)';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(30,27,24,0.09)';
  const divider = isDark ? 'rgba(255,255,255,0.065)' : 'rgba(30,27,24,0.075)';
  const ctaBg = isDark ? '#F4F0E8' : '#1E1B18';
  const ctaLedge = isDark ? '#ACA293' : '#090807';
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
      ? `~${formatScore50(profile.bestMockScore)}/50`
      : profile.totalSolved > 0
        ? `~${Math.round(overallAcc * 0.5)}/50`
        : '—';
  const winRatePct =
    profile.duelsPlayed > 0
      ? Math.round((profile.duelWins / profile.duelsPlayed) * 100)
      : 0;
  const winRateLabel =
    profile.duelsPlayed > 0 ? `${winRatePct}% W` : '0 duels';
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

    const linePath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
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
  const deltaSummary =
    eloSeries.points.length < 2
      ? 'Finish a mock to plot your curve'
      : `${deltaPositive ? '+' : '−'}${Math.abs(eloSeries.delta)} Elo in ${trendRange}d`;

  const activityCards = [
    {
      key: 'mocks',
      value: `${profile.mocksCompleted}`,
      label: 'Mocks',
      sub:
        profile.bestMockScore !== null
          ? `${formatScore50(profile.bestMockScore)}/50`
          : '—',
      accent: terracotta,
      onPress: () => {
        hapticLight();
        setMocksOpen(true);
      },
    },
    {
      key: 'fixed',
      value: `${reviseSnap.clearedTotal}`,
      label: 'Fixed',
      sub: `${reviseSnap.dueItems.length} due`,
      accent: amber,
      onPress: () => {
        hapticLight();
        setActivityDetailOpen(true);
      },
    },
    {
      key: 'duels',
      value: `${profile.duelsPlayed}`,
      label: 'Duels',
      sub: `${profile.duelWinStreak}W strk`,
      accent: emerald,
      onPress: () => {
        hapticLight();
        setActivityDetailOpen(true);
      },
    },
    {
      key: 'solved',
      value: `${lifetimeSolved}`,
      label: 'Solved',
      sub: profile.totalSolved > 0 ? `${overallAcc}% acc` : '0%',
      accent: theme.textSecondary,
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

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 12) + 4,
            paddingBottom: 14,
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
              activeOpacity={0.75}
              style={[
                styles.iconBtn,
                { backgroundColor: surface, borderColor: border },
              ]}
              accessibilityLabel="Share profile stats"
            >
              <Share2 size={17} color={theme.textPrimary} strokeWidth={2.1} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                hapticLight();
                setSettingsOpen(true);
              }}
              activeOpacity={0.75}
              style={[
                styles.iconBtn,
                { backgroundColor: surface, borderColor: border },
              ]}
              accessibilityLabel="Open settings"
            >
              <Settings size={18} color={theme.textPrimary} strokeWidth={2.1} />
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Unified Centered Hero Player Card */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: surface, borderColor: border },
          ]}
        >
          {/* Soft radial spotlight behind the Knight */}
          <Svg
            width="100%"
            height={186}
            viewBox="0 0 340 186"
            style={styles.heroSpot}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id={spotGradId} cx="50%" cy="38%" rx="48%" ry="48%">
                <Stop
                  offset="0%"
                  stopColor={tierColor}
                  stopOpacity={isDark ? '0.14' : '0.09'}
                />
                <Stop offset="100%" stopColor={tierColor} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="340" height="186" fill={`url(#${spotGradId})`} />
            <Ellipse
              cx="170"
              cy="104"
              rx="40"
              ry="6"
              fill={isDark ? '#050507' : '#C8C1B8'}
              fillOpacity={isDark ? 0.62 : 0.38}
            />
          </Svg>

          {/* Centered Knight + Name + Handle + Streak */}
          <View style={styles.heroCenter}>
            <View style={styles.knightWrap}>
              <CharacterMascot size={94} rankTier={rankTier} />
            </View>
            <Text
              style={[styles.displayName, { color: theme.textPrimary }]}
              numberOfLines={1}
            >
              {profile.displayName}
            </Text>
            <Text style={[styles.identityMeta, { color: theme.textSecondary }]}>
              {profile.handle}
              {'  ·  '}
              <Text style={{ color: tierColor }}>{tierLabel}</Text>
            </Text>
            <Text style={[styles.identityToday, { color: theme.textMuted }]}>
              {`${profile.solvedToday} solved today  ·  ${combinedStreak}d streak`}
            </Text>
          </View>

          {/* Integrated 3-Column Ratings Strip */}
          <View
            style={[
              styles.ratingsStrip,
              { borderTopColor: divider, borderBottomColor: divider },
            ]}
          >
            <View style={styles.scoreCol}>
              <Text style={[styles.scoreVal, { color: theme.textPrimary }]}>
                {liveElo.toLocaleString('en-US')}
              </Text>
              <Text style={[styles.scoreName, { color: terracotta }]}>
                Solo Elo
              </Text>
              <Text style={[styles.scoreSub, { color: theme.textMuted }]}>
                {eloPaceLabel}
              </Text>
            </View>

            <View style={[styles.vertRule, { backgroundColor: divider }]} />

            <View style={styles.scoreCol}>
              <Text style={[styles.scoreVal, { color: theme.textPrimary }]}>
                {liveElo.toLocaleString('en-US')}
              </Text>
              <Text style={[styles.scoreName, { color: emerald }]}>
                Arena RP
              </Text>
              <Text style={[styles.scoreSub, { color: theme.textMuted }]}>
                {`#${leagueRank} · ${winRateLabel}`}
              </Text>
            </View>

            <View style={[styles.vertRule, { backgroundColor: divider }]} />

            <View style={styles.scoreCol}>
              <Text style={[styles.scoreVal, { color: theme.textPrimary }]}>
                {`${blitzStats.bestQpmOverall}/m`}
              </Text>
              <Text style={[styles.scoreName, { color: amber }]}>
                Blitz PB
              </Text>
              <Text style={[styles.scoreSub, { color: theme.textMuted }]}>
                {blitzStats.totalRuns > 0
                  ? `LV ${blitzLvInfo.level}`
                  : 'New'}
              </Text>
            </View>
          </View>

          {/* Compact Tactile Cream Share CTA */}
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
                  {
                    backgroundColor: ctaBg,
                    borderColor: ctaBorder,
                    borderTopColor: ctaBevel,
                  },
                ]}
              >
                {isSharing ? (
                  <ActivityIndicator size="small" color={ctaInk} />
                ) : (
                  <>
                    <Text style={[styles.ctaText, { color: ctaInk }]}>
                      Share Stats on WhatsApp
                    </Text>
                    <ArrowRight size={16} color={ctaInk} strokeWidth={2.5} />
                  </>
                )}
              </Pressable>
            </Animated.View>
          </View>
        </View>

        {/* 3. ACTIVITY — Compressed Single Row of 4 Mini-Cards */}
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={[styles.sectionKicker, { color: theme.textMuted }]}>
              ACTIVITY
            </Text>
            <TouchableOpacity
              onPress={() => {
                hapticLight();
                setActivityDetailOpen(true);
              }}
              hitSlop={8}
            >
              <Text style={[styles.sectionLink, { color: theme.textSecondary }]}>
                Details
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.activityRow}>
            {activityCards.map((tile) => (
              <Pressable
                key={tile.key}
                onPress={tile.onPress}
                style={({ pressed }) => [
                  styles.miniCard,
                  { backgroundColor: surface, borderColor: border },
                  pressed && { opacity: 0.78 },
                ]}
              >
                <Text
                  style={[styles.miniVal, { color: theme.textPrimary }]}
                  numberOfLines={1}
                >
                  {tile.value}
                </Text>
                <Text style={[styles.miniLabel, { color: tile.accent }]}>
                  {tile.label}
                </Text>
                <Text
                  style={[styles.miniSub, { color: theme.textMuted }]}
                  numberOfLines={1}
                >
                  {tile.sub}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* 4. PROGRESS — Unified Elo Trend + Syllabus Mastery Card */}
        <View style={styles.section}>
          <Text style={[styles.sectionKicker, { color: theme.textMuted }]}>
            PROGRESS
          </Text>
          <View
            style={[
              styles.progressCard,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            {/* Top half: Elo Chart */}
            <View style={styles.trendHeader}>
              <View style={styles.trendTitleBlock}>
                <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
                  Elo trend
                </Text>
                <Text
                  style={[
                    styles.trendSub,
                    {
                      color:
                        eloSeries.points.length < 2
                          ? theme.textMuted
                          : deltaPositive
                            ? emerald
                            : terracotta,
                    },
                  ]}
                >
                  {`${deltaSummary}  ·  Best ${formatScore50(profile.bestMockScore)}/50`}
                </Text>
              </View>

              <View style={styles.rangeSwitch}>
                {([14, 30] as const).map((days) => {
                  const active = trendRange === days;
                  return (
                    <Pressable
                      key={days}
                      onPress={() => {
                        hapticLight();
                        setTrendRange(days);
                      }}
                      hitSlop={6}
                    >
                      <Text
                        style={[
                          styles.rangeText,
                          {
                            color: active ? theme.textPrimary : theme.textMuted,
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

            {sparkGeom ? (
              <View style={styles.chartBlock}>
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
                    strokeLinejoin="round"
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
              </View>
            ) : (
              <View style={styles.chartEmpty}>
                <Text style={[styles.axisText, { color: theme.textMuted }]}>
                  No Elo history yet
                </Text>
              </View>
            )}

            {/* Bottom half: Syllabus Mastery row */}
            <Pressable
              onPress={() => {
                hapticLight();
                setHeatmapOpen(true);
              }}
              style={({ pressed }) => [
                styles.masteryBlock,
                { borderTopColor: divider },
                pressed && { opacity: 0.78 },
              ]}
            >
              <View style={styles.masteryTop}>
                <View style={styles.masteryLeft}>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
                    Syllabus mastery
                  </Text>
                  <Text style={[styles.masterySub, { color: theme.textMuted }]}>
                    {`Level ${mastery.overallLevel} of 10 · 43 topics heatmap`}
                  </Text>
                </View>
                <View style={styles.masteryRight}>
                  <Text style={[styles.masteryFrac, { color: emerald }]}>
                    {`${mastery.masteredChapters}/${mastery.totalChapters}`}
                  </Text>
                  <ChevronRight size={14} color={theme.textMuted} strokeWidth={2.2} />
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
        </View>

        {/* 5. ACCOUNT — Plan & Referral */}
        <View style={styles.section}>
          <Text style={[styles.sectionKicker, { color: theme.textMuted }]}>
            ACCOUNT
          </Text>
          <View
            style={[
              styles.listCard,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                hapticLight();
                setPlanOpen(true);
              }}
              style={[
                styles.listRow,
                { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: divider },
              ]}
            >
              <Text style={[styles.listTitle, { color: theme.textPrimary }]}>
                {profile.isPro ? 'Pro Pass' : 'Free Plan'}
              </Text>
              <View style={styles.listRight}>
                <Text style={[styles.listAction, { color: theme.textSecondary }]}>
                  View
                </Text>
                <ChevronRight size={14} color={theme.textMuted} strokeWidth={2} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={handleReferralShare}
              style={styles.listRow}
            >
              <View style={styles.listLeft}>
                <Text style={[styles.listTitle, { color: theme.textPrimary }]}>
                  Invite 2 friends · 3 days Pro free
                </Text>
                <Text style={[styles.listSub, { color: theme.textMuted }]}>
                  {profile.isPro
                    ? 'Unlocked via invites'
                    : `${profile.referralsSent} invited · ${referralLeft} left`}
                </Text>
              </View>
              <View style={styles.listRight}>
                <Text style={[styles.listAction, { color: emerald }]}>
                  Share
                </Text>
                <ChevronRight size={14} color={emerald} strokeWidth={2} />
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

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
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 14,
    gap: 10,
  },

  /* 1. Header */
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    marginBottom: 1,
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 30,
    letterSpacing: -0.8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* 2. Unified Centered Hero Player Card */
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 13,
    gap: 11,
    overflow: 'hidden',
    position: 'relative',
  },
  heroSpot: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  heroCenter: {
    alignItems: 'center',
    gap: 2,
    zIndex: 2,
  },
  knightWrap: {
    marginBottom: 2,
  },
  displayName: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 23,
    lineHeight: 26,
    letterSpacing: -0.5,
  },
  identityMeta: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  identityToday: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  ratingsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 11,
    zIndex: 2,
  },
  scoreCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 2,
  },
  vertRule: {
    width: StyleSheet.hairlineWidth,
    height: 38,
  },
  scoreVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  scoreName: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
  },
  scoreSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  ctaWell: {
    borderRadius: 15,
    paddingBottom: 3.5,
    zIndex: 2,
  },
  ctaBtn: {
    minHeight: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderTopWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  ctaText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14.5,
    letterSpacing: -0.1,
  },

  /* Sections */
  section: {
    gap: 6,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sectionKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.25,
    marginLeft: 4,
  },
  sectionLink: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
  },

  /* 3. Single-Row 4 Mini-Card Activity Strip */
  activityRow: {
    flexDirection: 'row',
    gap: 6,
  },
  miniCard: {
    flex: 1,
    borderRadius: 15,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 2,
  },
  miniVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 20,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  miniLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
  },
  miniSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },

  /* 4. Unified Progress Card */
  progressCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    gap: 9,
  },
  cardTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15.5,
    letterSpacing: -0.2,
  },
  trendHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  trendTitleBlock: {
    flex: 1,
    gap: 2,
  },
  trendSub: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  rangeSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  rangeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  chartBlock: {
    gap: 3,
  },
  axisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  axisText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  chartEmpty: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  masteryBlock: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 11,
    gap: 8,
  },
  masteryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  masteryLeft: {
    flex: 1,
    gap: 1.5,
  },
  masterySub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  masteryRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  masteryFrac: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 7,
    borderRadius: 3.5,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3.5,
  },

  /* 5. ACCOUNT List */
  listCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 12.5,
    gap: 12,
  },
  listLeft: {
    flex: 1,
    gap: 1.5,
    minWidth: 0,
  },
  listTitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14.5,
  },
  listSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  listRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  listAction: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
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
