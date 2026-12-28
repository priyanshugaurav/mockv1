import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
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
const SPARK_H = 82;
const SPARK_PAD_X = 6;
const SPARK_PAD_Y = 10;

function formatScore50(val: number | null): string {
  if (val === null) return '—';
  return Number.isInteger(val) ? `${val}` : val.toFixed(1);
}

function buildSmoothPath(coords: { x: number; y: number }[]): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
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
 * Tactile Profile tab crafted in the exact physical visual DNA of Rank,
 * Calc Blitz, and Home:
 * - Asymmetric Member Pass hero card (rug texture, radial spotlight, recessed 3-rating band)
 * - Standalone cream PBT tactile share CTA (1080x1350 WhatsApp card export)
 * - Single-row 4 sculpted mini-keycap Activity tiles (Mocks opens run history)
 * - Two-zone tonal Progress card (smooth Bezier Elo curve + recessed Mastery band)
 * - Clean minimal Account card (Plan + Referral)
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
  const surfaceRaised = isDark ? '#18171D' : '#FFFFFF';
  const surfaceBand = isDark ? 'rgba(0, 0, 0, 0.28)' : 'rgba(30, 27, 24, 0.04)';
  const wellBg = isDark ? '#070709' : '#CFC6B9';
  const border = isDark ? 'rgba(255,255,255,0.085)' : 'rgba(30,27,24,0.09)';
  const topBevel = isDark ? 'rgba(255,255,255,0.13)' : '#FFFFFF';
  const divider = isDark ? 'rgba(255,255,255,0.065)' : 'rgba(30,27,24,0.075)';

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
    outputRange: [0, 4],
  });
  const ctaScale = ctaPress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.99],
  });

  const deltaPositive = eloSeries.delta >= 0;

  const activityCards = [
    {
      key: 'mocks',
      value: `${profile.mocksCompleted}`,
      label: 'MOCKS',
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
      label: 'FIXED',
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
      label: 'DUELS',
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
      label: 'SOLVED',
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
            paddingBottom: 16,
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
              <Share2 size={17} color={theme.textPrimary} strokeWidth={2.1} />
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
              <Settings size={18} color={theme.textPrimary} strokeWidth={2.1} />
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Asymmetric Member Pass Hero Card (matches RankScreen & CalcBlitz craft) */}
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
            {/* Subtle matte surface gradient */}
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

            {/* Subtle woven rug grain */}
            <Image
              source={RUG_TEXTURE}
              resizeMode="cover"
              style={[
                StyleSheet.absoluteFill,
                { opacity: isDark ? 0.04 : 0.025 },
              ]}
              pointerEvents="none"
            />

            {/* Right spotlight glow under Knight */}
            <Svg
              width={180}
              height={156}
              viewBox="0 0 180 156"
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
              <Rect x="0" y="0" width="180" height="156" fill={`url(#${spotGradId})`} />
              <Ellipse
                cx="108"
                cy="126"
                rx="38"
                ry="6"
                fill={isDark ? '#050507' : '#C8C1B8'}
                fillOpacity={isDark ? 0.62 : 0.36}
              />
            </Svg>

            {/* Upper Asymmetric Identity Row */}
            <View style={styles.heroTopRow}>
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
                    style={[styles.displayName, { color: theme.textPrimary }]}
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
                <CharacterMascot size={106} rankTier={rankTier} />
              </View>
            </View>

            {/* Recessed Lower Ratings Band (3 Core Scores) */}
            <View
              style={[
                styles.ratingsBand,
                { backgroundColor: surfaceBand, borderTopColor: divider },
              ]}
            >
              <View style={styles.scoreCol}>
                <Text style={[styles.scoreVal, { color: theme.textPrimary }]}>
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
                <Text style={[styles.scoreVal, { color: theme.textPrimary }]}>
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
                <Text style={[styles.scoreVal, { color: theme.textPrimary }]}>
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

        {/* 3. Standalone Tactile Cream CTA */}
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
                  <ArrowRight size={16} color={ctaInk} strokeWidth={2.5} />
                </>
              )}
            </Pressable>
          </Animated.View>
        </View>

        {/* 4. ACTIVITY — 1 Row of 4 Sculpted Mini-Keycap Tiles */}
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
              style={styles.detailLinkRow}
            >
              <Text style={[styles.sectionLink, { color: theme.textSecondary }]}>
                Details
              </Text>
              <ChevronRight size={13} color={theme.textMuted} strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          <View style={styles.activityRow}>
            {activityCards.map((tile) => (
              <View
                key={tile.key}
                style={[styles.miniWell, { backgroundColor: wellBg }]}
              >
                <Pressable
                  onPress={tile.onPress}
                  style={({ pressed }) => [
                    styles.miniFace,
                    {
                      backgroundColor: surfaceRaised,
                      borderColor: border,
                      borderTopColor: topBevel,
                      transform: [{ translateY: pressed ? 2 : 0 }],
                    },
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
              </View>
            ))}
          </View>
        </View>

        {/* 5. PROGRESS — Two-Zone Tonal Card (Bezier Elo Trend + Recessed Mastery Band) */}
        <View style={styles.section}>
          <Text style={[styles.sectionKicker, { color: theme.textMuted }]}>
            PROGRESS
          </Text>
          <View
            style={[
              styles.progressCard,
              {
                backgroundColor: surface,
                borderColor: border,
                borderTopColor: topBevel,
              },
            ]}
          >
            {/* Upper Zone: Elo Curve */}
            <View style={styles.progressUpper}>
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

              {sparkGeom ? (
                <View style={styles.chartBlock}>
                  <Svg
                    width="100%"
                    height={SPARK_H}
                    viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
                  >
                    <Defs>
                      <LinearGradient id={sparkGradId} x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0%" stopColor={terracotta} stopOpacity="0.28" />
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
                      strokeWidth={2.4}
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
                </View>
              ) : (
                <View style={styles.chartEmpty}>
                  <Text style={[styles.axisText, { color: theme.textMuted }]}>
                    Finish a mock to plot your Elo curve.
                  </Text>
                </View>
              )}
            </View>

            {/* Lower Recessed Band: Syllabus Mastery */}
            <Pressable
              onPress={() => {
                hapticLight();
                setHeatmapOpen(true);
              }}
              style={({ pressed }) => [
                styles.masteryBand,
                { backgroundColor: surfaceBand, borderTopColor: divider },
                pressed && { opacity: 0.78 },
              ]}
            >
              <View style={styles.masteryTop}>
                <Text style={[styles.microKicker, { color: emerald }]}>
                  SYLLABUS MASTERY
                </Text>
                <View style={styles.masteryRight}>
                  <Text style={[styles.masteryFrac, { color: theme.textPrimary }]}>
                    {`${mastery.masteredChapters} / ${mastery.totalChapters}`}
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

              <Text style={[styles.masterySub, { color: theme.textMuted }]}>
                {`Level ${mastery.overallLevel} of 10 · Tap to open 43 topics heatmap`}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* 6. ACCOUNT — Minimal Two-Row Card */}
        <View
          style={[
            styles.listCard,
            {
              backgroundColor: surface,
              borderColor: border,
              borderTopColor: topBevel,
            },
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
            <View style={styles.listLeftIcon}>
              <Crown
                size={16}
                color={profile.isPro ? amber : theme.textSecondary}
                strokeWidth={2}
              />
              <Text style={[styles.listTitle, { color: theme.textPrimary }]}>
                {profile.isPro ? 'Pro Pass' : 'Free Plan'}
              </Text>
            </View>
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
            <View style={styles.listLeftIcon}>
              <Gift size={16} color={emerald} strokeWidth={2} />
              <View style={styles.listTextCol}>
                <Text style={[styles.listTitle, { color: theme.textPrimary }]}>
                  Invite 2 friends · 3 days Pro free
                </Text>
                <Text style={[styles.listSub, { color: theme.textMuted }]}>
                  {profile.isPro
                    ? 'Unlocked via invites'
                    : `${profile.referralsSent} invited · ${referralLeft} left`}
                </Text>
              </View>
            </View>
            <View style={styles.listRight}>
              <Text style={[styles.listAction, { color: emerald }]}>
                Share
              </Text>
              <ChevronRight size={14} color={emerald} strokeWidth={2} />
            </View>
          </TouchableOpacity>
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
    paddingHorizontal: 16,
    gap: 11,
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
    fontSize: 29,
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

  /* 2. Asymmetric Member Pass Hero Card */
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
    paddingLeft: 18,
    paddingRight: 10,
    paddingTop: 15,
    paddingBottom: 14,
    zIndex: 2,
  },
  heroLeft: {
    flex: 1,
    gap: 10,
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
    fontSize: 25,
    lineHeight: 28,
    letterSpacing: -0.7,
  },
  handleText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
  },
  streakLine: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  streakBold: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontVariant: ['tabular-nums'],
  },
  heroRight: {
    width: 112,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingsBand: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 12,
    zIndex: 2,
  },
  scoreCol: {
    flex: 1,
    alignItems: 'center',
    gap: 1.5,
    paddingHorizontal: 3,
  },
  vertRule: {
    width: StyleSheet.hairlineWidth,
    height: 36,
  },
  scoreVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 21,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  scoreKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9,
    letterSpacing: 1.1,
  },
  scoreSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },

  /* 3. Tactile Cream CTA */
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
    paddingHorizontal: 3,
  },
  sectionKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.3,
    marginLeft: 3,
  },
  detailLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  sectionLink: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
  },

  /* 4. Sculpted Mini-Keycap Activity Row */
  activityRow: {
    flexDirection: 'row',
    gap: 7,
  },
  miniWell: {
    flex: 1,
    borderRadius: 15,
    paddingBottom: 3,
  },
  miniFace: {
    borderRadius: 14,
    borderWidth: 1,
    borderTopWidth: 1.5,
    paddingVertical: 11,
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
    fontSize: 9,
    letterSpacing: 0.9,
  },
  miniSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },

  /* 5. Two-Zone Tonal Progress Card */
  progressCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderTopWidth: 1.5,
    overflow: 'hidden',
  },
  progressUpper: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 11,
    gap: 8,
  },
  microKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  trendHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  trendLeft: {
    flex: 1,
    gap: 2,
  },
  deltaRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    flexWrap: 'wrap',
  },
  deltaHero: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 19,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  bestMockInline: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  rangePill: {
    flexDirection: 'row',
    borderRadius: 9,
    padding: 2.5,
    gap: 2,
  },
  rangeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
  },
  rangeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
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
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  chartEmpty: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  masteryBand: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 7,
  },
  masteryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  masteryRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  masteryFrac: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14.5,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 6.5,
    borderRadius: 3.5,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3.5,
  },
  masterySub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },

  /* 6. ACCOUNT Card */
  listCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderTopWidth: 1.5,
    overflow: 'hidden',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 13,
    gap: 12,
  },
  listLeftIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
    minWidth: 0,
  },
  listTextCol: {
    flex: 1,
    gap: 1.5,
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
  listRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  listAction: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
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
