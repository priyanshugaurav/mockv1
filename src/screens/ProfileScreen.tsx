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
  LinearGradient,
  Path,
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

const SPARK_W = 296;
const SPARK_H = 74;
const SPARK_PAD = 8;

function formatScore50(val: number | null): string {
  if (val === null) return '—';
  return Number.isInteger(val) ? `${val}` : val.toFixed(1);
}

/**
 * Profile tab matching Rank & Mistakes visual DNA:
 * - Matte obsidian aesthetic over Home's rugged background
 * - Cream tactile WhatsApp share CTA exporting 1080x1350 PNG
 * - Terracotta (Solo Elo), Emerald (Arena RP / Mastery), Amber (Calc Blitz)
 * - Every metric pulled from local expo-sqlite/kv-store with clean zero states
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
  const sparkGradId = `pf-spark-${uid}`;

  const [profile, setProfile] = useState(() => loadProfileState());
  const [blitzStats, setBlitzStats] = useState(() => loadCalcBlitzStats());
  const [reviseSnap, setReviseSnap] = useState(() => getReviseSnapshot());
  const [trendRange, setTrendRange] = useState<14 | 30>(14);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [heatmapOpen, setHeatmapOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [ctaPress] = useState(() => new Animated.Value(0));

  const shareCardRef = useRef<React.ComponentRef<typeof ViewShot>>(null);

  const terracotta = isDark ? '#C86D63' : '#A8584F';
  const emerald = isDark ? '#4C9A7A' : '#2D6E52';
  const amber = isDark ? '#F0AD3A' : '#C97B0E';
  const surface = isDark
    ? 'rgba(20, 20, 24, 0.78)'
    : 'rgba(250, 248, 244, 0.9)';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(30,27,24,0.09)';
  const divider = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(30,27,24,0.07)';
  const ctaBg = isDark ? '#F4F0E8' : '#1E1B18';
  const ctaLedge = isDark ? '#ACA293' : '#090807';
  const ctaBorder = isDark ? '#E1D9CC' : '#312C29';
  const ctaBevel = isDark ? '#FFFFFF' : '#4E4743';
  const ctaInk = isDark ? '#141215' : '#FAF8F4';

  const rankTier = getRankTierFromElo(liveElo);
  const tierLabel = getTierBadgeLabel(liveElo);
  const leagueRank = getWeeklyLeagueRank(liveElo);
  const tierRingColor =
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

  // Derived real stats with clean zero-value fallbacks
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
      ? `~${formatScore50(profile.bestMockScore)}/50 Pace`
      : profile.totalSolved > 0
        ? `~${Math.round(overallAcc * 0.5)}/50 Pace`
        : 'No mocks yet';
  const winRatePct =
    profile.duelsPlayed > 0
      ? Math.round((profile.duelWins / profile.duelsPlayed) * 100)
      : 0;
  const winRateLabel =
    profile.duelsPlayed > 0 ? `${winRatePct}% W` : '0 duels';
  const combinedStreak = Math.max(profile.dailyStreak, blitzStats.dailyStreak);

  // Build SVG sparkline geometry
  const sparkGeom = useMemo(() => {
    const pts = eloSeries.points;
    if (pts.length < 2) return null;
    const vals = pts.map((p) => p.elo);
    const minVal = Math.min(...vals);
    const maxVal = Math.max(...vals);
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

    const linePath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const last = coords[coords.length - 1];
    const first = coords[0];
    const areaPath = `${linePath} L${last.x.toFixed(1)} ${SPARK_H} L${first.x.toFixed(1)} ${SPARK_H} Z`;
    return { linePath, areaPath, last };
  }, [eloSeries.points]);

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
      totalSolved: profile.totalSolved + blitzStats.totalSolved,
    }),
    [
      blitzLvInfo.level,
      blitzStats.bestQpmOverall,
      blitzStats.totalSolved,
      combinedStreak,
      eloPaceLabel,
      leagueRank,
      liveElo,
      mastery.masteredChapters,
      mastery.overallLevel,
      mastery.totalChapters,
      profile.displayName,
      profile.handle,
      profile.solvedToday,
      profile.totalSolved,
      rankTier,
      tierLabel,
      winRateLabel,
    ]
  );

  const handleShareStats = useCallback(async () => {
    if (isSharing) return;
    hapticMedium();
    setIsSharing(true);
    const caption = `${profile.displayName} (${tierLabel}) · Solo Elo ${liveElo} · Arena RP ${liveElo} (#${leagueRank}) · Calc Blitz PB ${blitzStats.bestQpmOverall}/m · ${combinedStreak}d streak`;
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
      message: `Practice SSC CGL Quant drills with me. Use my handle ${profile.handle} — invite 2 friends to unlock 3 days Pro free!`,
    }).catch(() => null);
    if (res && res.action === Share.sharedAction) {
      const updated = incrementReferralShare();
      setProfile(updated);
    }
  }, [profile.handle]);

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
    outputRange: [1, 0.988],
  });

  const deltaPositive = eloSeries.delta >= 0;
  const lifetimeSolved = profile.totalSolved + blitzStats.totalSolved;
  const referralLeft = Math.max(0, 2 - profile.referralsSent);

  return (
    <View style={styles.root}>
      {/* Off-screen 360x450 share poster captured at 1080x1350 */}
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
            paddingTop: Math.max(insets.top, 14) + 8,
            paddingBottom: 24,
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
              <Share2 size={16} color={theme.textPrimary} strokeWidth={2.1} />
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
              <Settings size={17} color={theme.textPrimary} strokeWidth={2.1} />
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Hero Identity Card */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: surface, borderColor: border },
          ]}
        >
          <View style={styles.identityRow}>
            <View
              style={[
                styles.avatarRing,
                {
                  borderColor: `${tierRingColor}66`,
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.03)'
                    : 'rgba(30,27,24,0.04)',
                },
              ]}
            >
              <CharacterMascot size={62} rankTier={rankTier} />
            </View>

            <View style={styles.identityText}>
              <Text
                style={[styles.displayName, { color: theme.textPrimary }]}
                numberOfLines={1}
              >
                {profile.displayName}
              </Text>
              <Text
                style={[styles.handleText, { color: theme.textMuted }]}
                numberOfLines={1}
              >
                {profile.handle}
              </Text>
              <View
                style={[
                  styles.tierBadge,
                  {
                    borderColor: `${tierRingColor}44`,
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.035)'
                      : 'rgba(30,27,24,0.04)',
                  },
                ]}
              >
                <View
                  style={[styles.tierDot, { backgroundColor: tierRingColor }]}
                />
                <Text style={[styles.tierBadgeText, { color: tierRingColor }]}>
                  {tierLabel}
                </Text>
              </View>
            </View>
          </View>

          <View
            style={[
              styles.todayStrip,
              {
                backgroundColor: isDark
                  ? 'rgba(255,255,255,0.03)'
                  : 'rgba(30,27,24,0.04)',
                borderColor: divider,
              },
            ]}
          >
            <Text style={[styles.todayStripText, { color: theme.textSecondary }]}>
              <Text style={[styles.todayStrong, { color: theme.textPrimary }]}>
                {profile.solvedToday}
              </Text>
              {' Qs solved today  ·  '}
              <Text style={[styles.todayStrong, { color: theme.textPrimary }]}>
                {`${combinedStreak}d`}
              </Text>
              {' streak'}
            </Text>
          </View>

          {/* Tactile Cream WhatsApp Share Button */}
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
                    <ArrowRight size={15} color={ctaInk} strokeWidth={2.5} />
                  </>
                )}
              </Pressable>
            </Animated.View>
          </View>
        </View>

        {/* 3. 3-Column Ratings Strip */}
        <View style={styles.ratingsRow}>
          <View
            style={[
              styles.ratingTile,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <Text style={[styles.ratingKicker, { color: terracotta }]}>
              SOLO ELO
            </Text>
            <Text style={[styles.ratingVal, { color: theme.textPrimary }]}>
              {liveElo.toLocaleString('en-US')}
            </Text>
            <Text
              style={[styles.ratingSub, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {eloPaceLabel}
            </Text>
          </View>

          <View
            style={[
              styles.ratingTile,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <Text style={[styles.ratingKicker, { color: emerald }]}>
              ARENA RP
            </Text>
            <Text style={[styles.ratingVal, { color: theme.textPrimary }]}>
              {liveElo.toLocaleString('en-US')}
            </Text>
            <Text
              style={[styles.ratingSub, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {`#${leagueRank} · ${winRateLabel}`}
            </Text>
          </View>

          <View
            style={[
              styles.ratingTile,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <Text style={[styles.ratingKicker, { color: amber }]}>
              CALC BLITZ
            </Text>
            <Text style={[styles.ratingVal, { color: theme.textPrimary }]}>
              {`${blitzStats.bestQpmOverall}/m`}
            </Text>
            <Text
              style={[styles.ratingSub, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {blitzStats.totalRuns > 0
                ? `PB · LV ${blitzLvInfo.level}`
                : `LV ${blitzLvInfo.level} · New`}
            </Text>
          </View>
        </View>

        {/* 4. Elo Trend Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: surface, borderColor: border },
          ]}
        >
          <View style={styles.trendHeader}>
            <View style={styles.trendLeft}>
              <Text style={[styles.kicker, { color: theme.textMuted }]}>
                ELO TREND
              </Text>
              <View style={styles.trendDeltaRow}>
                <Text
                  style={[
                    styles.trendDelta,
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
                <Text style={[styles.trendBest, { color: theme.textMuted }]}>
                  {`· Best Mock ${formatScore50(profile.bestMockScore)} / 50`}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.rangeSwitch,
                {
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.04)'
                    : 'rgba(30,27,24,0.05)',
                  borderColor: divider,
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
                        backgroundColor: isDark ? '#2A2832' : '#FFFFFF',
                      },
                    ]}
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
            <View style={styles.sparkWrap}>
              <Svg width="100%" height={SPARK_H} viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}>
                <Defs>
                  <LinearGradient id={sparkGradId} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor={terracotta} stopOpacity="0.28" />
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
                  strokeLinejoin="round"
                />
                <Circle
                  cx={sparkGeom.last.x}
                  cy={sparkGeom.last.y}
                  r={3.5}
                  fill={terracotta}
                />
              </Svg>
            </View>
          ) : (
            <View
              style={[
                styles.sparkEmpty,
                { borderTopColor: divider },
              ]}
            >
              <View style={[styles.sparkFlatLine, { backgroundColor: divider }]} />
              <Text style={[styles.sparkEmptyText, { color: theme.textMuted }]}>
                Finish a mock or rated run to plot your Elo curve.
              </Text>
            </View>
          )}
        </View>

        {/* 5. Mastery Progress Card (10-Level System -> 43 Topics Heatmap) */}
        <Pressable
          onPress={() => {
            hapticLight();
            setHeatmapOpen(true);
          }}
          style={({ pressed }) => [
            styles.card,
            { backgroundColor: surface, borderColor: border },
            pressed && { opacity: 0.84 },
          ]}
        >
          <View style={styles.masteryTop}>
            <View style={styles.masteryTitleBlock}>
              <Text style={[styles.kicker, { color: emerald }]}>
                MASTERY · 10-LEVEL SYSTEM
              </Text>
              <View style={styles.masteryScoreRow}>
                <Text style={[styles.masteryBig, { color: theme.textPrimary }]}>
                  {`LV ${mastery.overallLevel}`}
                </Text>
                <Text style={[styles.masteryOf, { color: theme.textMuted }]}>
                  / 10
                </Text>
              </View>
            </View>

            <View style={styles.masteryRight}>
              <Text style={[styles.chapterFrac, { color: theme.textSecondary }]}>
                {`${mastery.masteredChapters} / ${mastery.totalChapters} Chapters`}
              </Text>
              <ChevronRight size={15} color={theme.textMuted} strokeWidth={2.2} />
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
                    mastery.progressToNext > 0 ? 4 : 0,
                    Math.round(mastery.progressToNext * 100)
                  )}%`,
                  backgroundColor: emerald,
                },
              ]}
            />
          </View>

          <Text style={[styles.masteryHint, { color: theme.textMuted }]}>
            L10 requires 120+ Qs · ≥85% acc · ≤40s avg · Tap for 43 Topics heatmap
          </Text>
        </Pressable>

        {/* 6. Full App Summary (2x2 compact grid) */}
        <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
          FULL SUMMARY
        </Text>
        <View style={styles.summaryGrid}>
          <View style={styles.summaryRow}>
            {/* Mocks & Tests */}
            <View
              style={[
                styles.summaryTile,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.summaryKicker, { color: terracotta }]}>
                MOCKS & TESTS
              </Text>
              <Text style={[styles.summaryHero, { color: theme.textPrimary }]}>
                {profile.mocksCompleted}
              </Text>
              <Text style={[styles.summaryMeta, { color: theme.textSecondary }]}>
                {`Best ${formatScore50(profile.bestMockScore)}/50 · ${
                  mockAvgSec > 0 ? `${mockAvgSec}s/Q` : '— s/Q'
                }`}
              </Text>
            </View>

            {/* Revise & Leaks */}
            <View
              style={[
                styles.summaryTile,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.summaryKicker, { color: amber }]}>
                REVISE & LEAKS
              </Text>
              <Text style={[styles.summaryHero, { color: theme.textPrimary }]}>
                {`${reviseSnap.clearedTotal} fixed`}
              </Text>
              <Text style={[styles.summaryMeta, { color: theme.textSecondary }]}>
                {`${reviseSnap.dueItems.length} due · ${profile.formulasMastered}/${TOTAL_FORMULAS} formulas`}
              </Text>
            </View>
          </View>

          <View style={styles.summaryRow}>
            {/* Rank & Sprint */}
            <View
              style={[
                styles.summaryTile,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.summaryKicker, { color: emerald }]}>
                RANK & SPRINT
              </Text>
              <Text style={[styles.summaryHero, { color: theme.textPrimary }]}>
                {`${profile.duelsPlayed} duels`}
              </Text>
              <Text style={[styles.summaryMeta, { color: theme.textSecondary }]}>
                {`${profile.duelWinStreak}W streak · ${profile.sprintsPlayed} Sprints`}
              </Text>
            </View>

            {/* Total Grind */}
            <View
              style={[
                styles.summaryTile,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.summaryKicker, { color: theme.textMuted }]}>
                TOTAL GRIND
              </Text>
              <Text style={[styles.summaryHero, { color: theme.textPrimary }]}>
                {`${lifetimeSolved} Qs`}
              </Text>
              <Text style={[styles.summaryMeta, { color: theme.textSecondary }]}>
                {profile.totalSolved > 0
                  ? `${overallAcc}% accuracy`
                  : '0% accuracy'}
              </Text>
            </View>
          </View>
        </View>

        {/* 7. Compact Bottom Rows (Pass / Plan + Referral) */}
        <View
          style={[
            styles.bottomList,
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
              styles.bottomRow,
              { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: divider },
            ]}
          >
            <View style={styles.bottomLeft}>
              <Crown
                size={15}
                color={profile.isPro ? amber : theme.textSecondary}
                strokeWidth={2.1}
              />
              <View style={styles.bottomTextCol}>
                <Text style={[styles.bottomTitle, { color: theme.textPrimary }]}>
                  {profile.isPro ? 'Pro Pass' : 'Free Plan'}
                </Text>
                <Text style={[styles.bottomSub, { color: theme.textMuted }]}>
                  {profile.isPro
                    ? 'Active on this device'
                    : 'Upgrade for unlimited mocks & drills'}
                </Text>
              </View>
            </View>
            <View style={styles.bottomAction}>
              <Text style={[styles.bottomActionText, { color: theme.textPrimary }]}>
                View
              </Text>
              <ChevronRight size={14} color={theme.textMuted} strokeWidth={2.2} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleReferralShare}
            style={styles.bottomRow}
          >
            <View style={styles.bottomLeft}>
              <Gift size={15} color={emerald} strokeWidth={2.1} />
              <View style={styles.bottomTextCol}>
                <Text style={[styles.bottomTitle, { color: theme.textPrimary }]}>
                  Invite 2 friends → 3 days Pro free
                </Text>
                <Text style={[styles.bottomSub, { color: theme.textMuted }]}>
                  {profile.isPro
                    ? 'Unlocked via referrals'
                    : `${profile.referralsSent} invited · ${referralLeft} left`}
                </Text>
              </View>
            </View>
            <View style={styles.bottomAction}>
              <Text style={[styles.bottomActionText, { color: emerald }]}>
                Share
              </Text>
              <ChevronRight size={14} color={emerald} strokeWidth={2.2} />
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
        onResetAllData={handleResetAll}
        onClose={() => setSettingsOpen(false)}
      />

      <TopicHeatmapModal
        visible={heatmapOpen}
        theme={theme}
        topicStats={profile.topicStats}
        onClose={() => setHeatmapOpen(false)}
      />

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
            <View style={styles.planHeader}>
              <Text style={[styles.planTitle, { color: theme.textPrimary }]}>
                {profile.isPro ? 'Pro Pass Active' : 'Free vs Pro Pass'}
              </Text>
              <TouchableOpacity onPress={() => setPlanOpen(false)} hitSlop={8}>
                <X size={18} color={theme.textSecondary} strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.planBody, { color: theme.textSecondary }]}>
              Free includes daily PYQ practice, Calc Blitz, 9 PM Sprint, and the Mistake queue. Pro unlocks unlimited full-length mocks, deep 43-topic diagnostics, and priority duel rooms.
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
    paddingHorizontal: 18,
    gap: 12,
  },

  /* 1. Header */
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 28,
    letterSpacing: -0.7,
    lineHeight: 33,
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

  /* 2. Hero Identity Card */
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarRing: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityText: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  displayName: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 21,
    letterSpacing: -0.5,
  },
  handleText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
  },
  tierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 8.5,
    paddingVertical: 3.5,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 5,
  },
  tierDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  tierBadgeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.1,
  },
  todayStrip: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 9,
    alignItems: 'center',
  },
  todayStripText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  todayStrong: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontVariant: ['tabular-nums'],
  },
  ctaWell: {
    borderRadius: 16,
    paddingBottom: 4,
  },
  ctaBtn: {
    minHeight: 48,
    borderRadius: 15,
    borderWidth: 1,
    borderTopWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  ctaText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
    letterSpacing: -0.1,
  },

  /* 3. 3-Column Ratings Strip */
  ratingsRow: {
    flexDirection: 'row',
    gap: 9,
  },
  ratingTile: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 12,
    gap: 3,
  },
  ratingKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9,
    letterSpacing: 1.05,
  },
  ratingVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 20,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  ratingSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },

  /* Shared Card */
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    gap: 10,
  },
  kicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.2,
  },

  /* 4. Elo Trend */
  trendHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  trendLeft: {
    flex: 1,
    gap: 3,
  },
  trendDeltaRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    flexWrap: 'wrap',
  },
  trendDelta: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17,
    fontVariant: ['tabular-nums'],
  },
  trendBest: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  rangeSwitch: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 2,
    gap: 2,
  },
  rangeBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  rangeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  sparkWrap: {
    marginTop: 2,
  },
  sparkEmpty: {
    paddingTop: 14,
    paddingBottom: 6,
    alignItems: 'center',
    gap: 8,
  },
  sparkFlatLine: {
    width: '100%',
    height: 1.5,
    borderRadius: 1,
  },
  sparkEmptyText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
  },

  /* 5. Mastery Progress */
  masteryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  masteryTitleBlock: {
    gap: 2,
  },
  masteryScoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  masteryBig: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  masteryOf: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  masteryRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  chapterFrac: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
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
  masteryHint: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },

  /* 6. 2x2 Summary Grid */
  sectionLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.3,
    marginTop: 4,
    marginLeft: 2,
  },
  summaryGrid: {
    gap: 9,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 9,
  },
  summaryTile: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 13,
    gap: 3,
  },
  summaryKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9,
    letterSpacing: 1.1,
  },
  summaryHero: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 19,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  summaryMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },

  /* 7. Bottom Rows */
  bottomList: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 13,
    gap: 10,
  },
  bottomLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
    minWidth: 0,
  },
  bottomTextCol: {
    flex: 1,
    gap: 1,
  },
  bottomTitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  bottomSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  bottomAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  bottomActionText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },

  /* Plan Modal */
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
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  planTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 19,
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
