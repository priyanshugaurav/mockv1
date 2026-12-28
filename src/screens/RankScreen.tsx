import React, { useEffect, useId, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';
import { ArrowRight, ChevronRight, History } from 'lucide-react-native';
import { CharacterMascot } from '../components/CharacterMascot';
import {
  getSprintClockState,
  getSundayResetLabel,
  getTierBadgeLabel,
  getWeeklyLeagueRank,
  WEEKLY_LEADERBOARD_TOP,
} from '../data/rankData';
import {
  GroupFightModal,
  MatchHistoryModal,
  SprintResultsModal,
  WeeklyLeaderboardModal,
} from '../components/rank/RankModals';
import { RankLobbySheet } from '../components/rank/RankLobbySheet';
import { ThemePalette } from '../theme/colors';
import { hapticLight, hapticMedium, hapticSuccess } from '../utils/haptics';
import {
  loadSprintReminderEnabled,
  saveSprintReminderEnabled,
} from '../utils/sprintReminderStore';

const RUG_TEXTURE = require('../../assets/rug-texture.png');

const RANK_EMERALD_DARK = '#3DA67A';
const RANK_EMERALD_LIGHT = '#2A7A58';

interface RankScreenProps {
  theme: ThemePalette;
  liveRp: number;
  todayDelta: number;
  onStartDuel: () => void;
  onStartGroupFight: (roomCode?: string) => void;
  onEnterSprint: () => void;
  onEnterStudyRoom: () => void;
}

/**
 * Non-scrolling single-viewport Rank screen:
 * - Top bar: "Rank" + History trigger + "#rank Weekly · reset" pill
 * - Hero card: Tier, RP, delta, 9 PM Sprint countdown, and clean Knight mascot
 * - 3 minimal stat tiles
 * - Single sleek hairline leaderboard card
 * - Full-width bottom "Play Match →" primary CTA above the nav bar
 */
export function RankScreen({
  theme,
  liveRp,
  todayDelta,
  onStartDuel,
  onStartGroupFight,
  onEnterSprint,
  onEnterStudyRoom,
}: RankScreenProps) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const isCompact = screenHeight < 740;
  const isDark = theme.isDark;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const spotId = `rk-m-spot-${uid}`;

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [reminded, setReminded] = useState(() => loadSprintReminderEnabled());
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [lbOpen, setLbOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [mascotFloat] = useState(() => new Animated.Value(0));
  const [ctaPress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const fLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(mascotFloat, {
          toValue: -4,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(mascotFloat, {
          toValue: 0,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    fLoop.start();
    return () => {
      fLoop.stop();
    };
  }, [mascotFloat]);

  const ctaTranslateY = ctaPress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 3.5],
  });

  const sprintClock = getSprintClockState(nowMs);
  const resetLabel = getSundayResetLabel(nowMs);
  const tierLabel = getTierBadgeLabel(liveRp);
  const leagueRank = getWeeklyLeagueRank(liveRp);
  const onlineCount = 342 + (Math.floor(nowMs / 9000) % 11);
  const top3 = WEEKLY_LEADERBOARD_TOP.slice(0, 3);

  const accent = isDark ? RANK_EMERALD_DARK : RANK_EMERALD_LIGHT;
  const bg = isDark ? '#0B0B0D' : '#ECE8E2';
  const surface = isDark ? '#141417' : '#FAF8F4';
  const heroSurface = isDark ? '#131615' : '#FAF8F4';
  const border = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(30, 27, 24, 0.09)';
  const divider = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(30, 27, 24, 0.07)';
  const heroBorder = isDark
    ? 'rgba(61, 166, 122, 0.22)'
    : 'rgba(42, 122, 88, 0.2)';

  const deltaPos = todayDelta >= 0;
  const deltaStr = `${deltaPos ? '+' : '−'}${Math.abs(todayDelta)} today`;
  const promoProgress = Math.max(0.16, Math.min(1, (100 - leagueRank) / 90));
  const mascotSize = isCompact ? 112 : 126;

  const handleSprintAction = () => {
    if (sprintClock.windowState === 'live') {
      onEnterSprint();
      return;
    }
    if (sprintClock.windowState === 'results') {
      setResultsOpen(true);
      return;
    }
    const next = !reminded;
    setReminded(next);
    saveSprintReminderEnabled(next);
    hapticSuccess();
  };

  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      <Image
        source={RUG_TEXTURE}
        resizeMode="cover"
        style={[StyleSheet.absoluteFill, { opacity: isDark ? 0.028 : 0.018 }]}
        pointerEvents="none"
      />

      <View
        style={[
          styles.inner,
          {
            paddingTop: Math.max(insets.top, 14) + 6,
            paddingBottom: Math.max(insets.bottom, 12) + 84,
          },
        ]}
      >
        {/* Top Cluster */}
        <View style={styles.topCluster}>
          {/* 1. Header: Rank + History + Weekly Pill */}
          <View style={styles.headerRow}>
            <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
              Rank
            </Text>

            <View style={styles.headerRight}>
              <TouchableOpacity
                onPress={() => {
                  hapticLight();
                  setHistoryOpen(true);
                }}
                activeOpacity={0.75}
                style={[
                  styles.historyBtn,
                  { backgroundColor: surface, borderColor: border },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Match history"
              >
                <History size={14} color={theme.textPrimary} strokeWidth={2.2} />
                <Text style={[styles.historyText, { color: theme.textPrimary }]}>
                  History
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  hapticLight();
                  setLbOpen(true);
                }}
                activeOpacity={0.75}
                style={[
                  styles.weeklyPill,
                  { backgroundColor: surface, borderColor: border },
                ]}
              >
                <Text style={[styles.weeklyRank, { color: theme.textPrimary }]}>
                  {`#${leagueRank}`}
                </Text>
                <Text style={[styles.weeklyReset, { color: theme.textMuted }]}>
                  {resetLabel.replace('Reset ', '')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 2. Clean Hero Card (Gold/Tier + RP + Online + Sprint + Knight) */}
          <View
            style={[
              styles.heroCard,
              isCompact && styles.heroCardCompact,
              { backgroundColor: heroSurface, borderColor: heroBorder },
            ]}
          >
            <Svg
              width={176}
              height={176}
              viewBox="0 0 176 176"
              style={styles.heroSpot}
              pointerEvents="none"
            >
              <Defs>
                <RadialGradient id={spotId} cx="58%" cy="56%" rx="50%" ry="50%">
                  <Stop
                    offset="0%"
                    stopColor={accent}
                    stopOpacity={isDark ? '0.16' : '0.09'}
                  />
                  <Stop offset="100%" stopColor={accent} stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Rect x="0" y="0" width="176" height="176" fill={`url(#${spotId})`} />
              <Ellipse
                cx="104"
                cy="150"
                rx="38"
                ry="6"
                fill={isDark ? '#050606' : '#C8C1B8'}
                fillOpacity={isDark ? 0.58 : 0.36}
              />
            </Svg>

            <View style={styles.heroLeft}>
              <Text style={[styles.onlineText, { color: theme.textMuted }]}>
                {`${onlineCount} online`}
              </Text>

              <View style={styles.rpBlock}>
                <Text style={[styles.tierLabel, { color: accent }]}>
                  {`${tierLabel} · S04`}
                </Text>
                <View style={styles.rpLine}>
                  <Text
                    style={[
                      styles.rpNum,
                      isCompact && styles.rpNumCompact,
                      { color: theme.textPrimary },
                    ]}
                  >
                    {liveRp.toLocaleString('en-US')}
                  </Text>
                  <Text style={[styles.rpUnit, { color: theme.textMuted }]}>
                    RP
                  </Text>
                </View>
                <Text
                  style={[
                    styles.deltaText,
                    { color: deltaPos ? accent : '#C86D63' },
                  ]}
                >
                  {deltaStr}
                </Text>
              </View>

              <Text style={[styles.sprintMeta, { color: theme.textSecondary }]}>
                {sprintClock.windowState === 'live'
                  ? `9 PM Sprint live · ${sprintClock.countdown}`
                  : `9 PM Sprint · ${sprintClock.countdown}`}
              </Text>
            </View>

            <View style={styles.heroRight} pointerEvents="none">
              <Animated.View style={{ transform: [{ translateY: mascotFloat }] }}>
                <CharacterMascot size={mascotSize} />
              </Animated.View>
            </View>
          </View>

          {/* 3. Three Minimal Stat Tiles */}
          <View style={styles.statsRow}>
            <View
              style={[
                styles.statTile,
                isCompact && styles.statTileCompact,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                LEAGUE
              </Text>
              <Text
                style={[
                  styles.statValue,
                  isCompact && styles.statValueCompact,
                  { color: theme.textPrimary },
                ]}
              >
                {`#${leagueRank}`}
              </Text>
              <Text style={[styles.statSub, { color: theme.textSecondary }]}>
                Top 50 Gold
              </Text>
            </View>

            <View
              style={[
                styles.statTile,
                isCompact && styles.statTileCompact,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                STREAK
              </Text>
              <Text
                style={[
                  styles.statValue,
                  isCompact && styles.statValueCompact,
                  { color: theme.textPrimary },
                ]}
              >
                4W
              </Text>
              <Text style={[styles.statSub, { color: accent }]}>
                +18 RP bonus
              </Text>
            </View>

            <View
              style={[
                styles.statTile,
                isCompact && styles.statTileCompact,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                WIN RATE
              </Text>
              <Text
                style={[
                  styles.statValue,
                  isCompact && styles.statValueCompact,
                  { color: theme.textPrimary },
                ]}
              >
                68%
              </Text>
              <Text style={[styles.statSub, { color: theme.textSecondary }]}>
                19 duels
              </Text>
            </View>
          </View>

          {/* 4. Minimal Weekly Leaderboard Table Card */}
          <View style={styles.section}>
            <View style={styles.lbHeader}>
              <Text style={[styles.lbTitle, { color: theme.textMuted }]}>
                WEEKLY LEADERBOARD
              </Text>
              <TouchableOpacity
                onPress={() => {
                  hapticLight();
                  setLbOpen(true);
                }}
                hitSlop={8}
                style={styles.viewAllBtn}
              >
                <Text style={[styles.viewAllText, { color: accent }]}>
                  View all
                </Text>
                <ChevronRight size={13} color={accent} strokeWidth={2.4} />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.lbCard,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              {top3.map((row, idx) => (
                <TouchableOpacity
                  key={row.handle}
                  activeOpacity={0.72}
                  onPress={() => {
                    hapticLight();
                    setLbOpen(true);
                  }}
                  style={[
                    styles.lbRow,
                    isCompact && styles.lbRowCompact,
                    idx < top3.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: divider,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.lbRank,
                      styles.colRank,
                      { color: idx === 0 ? accent : theme.textMuted },
                    ]}
                    numberOfLines={1}
                  >
                    {String(row.rank).padStart(2, '0')}
                  </Text>
                  <Text
                    style={[
                      styles.lbName,
                      styles.colPlayer,
                      { color: theme.textPrimary },
                    ]}
                    numberOfLines={1}
                  >
                    {row.name}
                  </Text>
                  <Text
                    style={[
                      styles.lbRp,
                      styles.colRp,
                      { color: theme.textPrimary },
                    ]}
                  >
                    {row.rp.toLocaleString('en-US')}
                  </Text>
                </TouchableOpacity>
              ))}

              <View
                style={[
                  styles.lbYouWrap,
                  isCompact && styles.lbYouWrapCompact,
                  {
                    backgroundColor: isDark
                      ? 'rgba(61, 166, 122, 0.09)'
                      : 'rgba(42, 122, 88, 0.08)',
                    borderTopColor: isDark
                      ? 'rgba(61, 166, 122, 0.24)'
                      : 'rgba(42, 122, 88, 0.2)',
                  },
                ]}
              >
                <View style={styles.lbYouRow}>
                  <Text
                    style={[styles.lbRank, styles.colRank, { color: accent }]}
                    numberOfLines={1}
                  >
                    {leagueRank}
                  </Text>
                  <Text
                    style={[
                      styles.lbName,
                      styles.colPlayer,
                      { color: theme.textPrimary },
                    ]}
                    numberOfLines={1}
                  >
                    You
                  </Text>
                  <Text
                    style={[
                      styles.lbRp,
                      styles.colRp,
                      { color: theme.textPrimary },
                    ]}
                  >
                    {liveRp.toLocaleString('en-US')}
                  </Text>
                </View>

                <View style={styles.progressRow}>
                  <View
                    style={[
                      styles.progressTrack,
                      {
                        backgroundColor: isDark
                          ? 'rgba(255, 255, 255, 0.08)'
                          : 'rgba(42, 122, 88, 0.14)',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${Math.round(promoProgress * 100)}%`,
                          backgroundColor: accent,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.progressLabel, { color: theme.textMuted }]}>
                    {`${Math.max(1, leagueRank - 10)} to Platinum`}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* 5. Bottom Main Action Button: Play Match */}
        <View
          style={[
            styles.playWell,
            { backgroundColor: isDark ? '#1B523B' : '#194D38' },
          ]}
        >
          <Animated.View style={{ transform: [{ translateY: ctaTranslateY }] }}>
            <Pressable
              onPressIn={() => {
                hapticLight();
                Animated.timing(ctaPress, {
                  toValue: 1,
                  duration: 50,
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
              onPress={() => {
                hapticMedium();
                setLobbyOpen(true);
              }}
              style={[
                styles.playBtn,
                isCompact && styles.playBtnCompact,
                { backgroundColor: accent },
              ]}
            >
              <Text
                style={[
                  styles.playBtnText,
                  { color: isDark ? '#07140E' : '#FAF8F4' },
                ]}
              >
                Play Match
              </Text>
              <ArrowRight
                size={17}
                color={isDark ? '#07140E' : '#FAF8F4'}
                strokeWidth={2.6}
              />
            </Pressable>
          </Animated.View>
        </View>
      </View>

      <RankLobbySheet
        visible={lobbyOpen}
        theme={theme}
        liveRp={liveRp}
        leagueRank={leagueRank}
        sprintWindow={sprintClock.windowState}
        sprintCountdown={sprintClock.countdown}
        sprintReminded={reminded}
        onSprintAction={handleSprintAction}
        onStartDuel={onStartDuel}
        onOpenGroupFight={() => setGroupModalOpen(true)}
        onEnterStudyRoom={onEnterStudyRoom}
        onClose={() => setLobbyOpen(false)}
      />

      <WeeklyLeaderboardModal
        visible={lbOpen}
        theme={theme}
        userRank={leagueRank}
        userTier={tierLabel}
        userRp={liveRp}
        weeklyGain={Math.max(0, todayDelta)}
        resetLabel={resetLabel}
        onClose={() => setLbOpen(false)}
      />

      <MatchHistoryModal
        visible={historyOpen}
        theme={theme}
        onClose={() => setHistoryOpen(false)}
      />

      <SprintResultsModal
        visible={resultsOpen}
        theme={theme}
        onClose={() => setResultsOpen(false)}
      />

      <GroupFightModal
        visible={groupModalOpen}
        theme={theme}
        onJoinPublicRoom={() => onStartGroupFight(undefined)}
        onJoinWithCode={(code) => onStartGroupFight(code)}
        onClose={() => setGroupModalOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  inner: {
    flex: 1,
    paddingHorizontal: 18,
    justifyContent: 'space-between',
    gap: 12,
  },
  topCluster: {
    gap: 12,
  },

  /* Header */
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 27,
    letterSpacing: -0.7,
    lineHeight: 32,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  historyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  historyText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
  },
  weeklyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  weeklyRank: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  weeklyReset: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },

  /* Hero Card */
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
    minHeight: 166,
  },
  heroCardCompact: {
    paddingVertical: 13,
    minHeight: 146,
  },
  heroSpot: {
    position: 'absolute',
    top: -4,
    right: -10,
  },
  heroLeft: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 6,
    zIndex: 2,
  },
  onlineText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  rpBlock: {
    gap: 1,
  },
  tierLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.4,
  },
  rpLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  rpNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
  },
  rpNumCompact: {
    fontSize: 34,
    lineHeight: 38,
  },
  rpUnit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
    letterSpacing: 0.9,
  },
  deltaText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  sprintMeta: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  heroRight: {
    width: 122,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },

  /* 3 Stat Tiles */
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statTile: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 12,
    gap: 3,
  },
  statTileCompact: {
    paddingVertical: 9,
  },
  statLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  statValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 21,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  statValueCompact: {
    fontSize: 19,
  },
  statSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
  },

  /* Minimal Leaderboard Card */
  section: {
    gap: 8,
  },
  lbHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  lbTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.4,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewAllText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  lbCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  colRank: {
    width: 36,
  },
  colPlayer: {
    flex: 1,
    paddingRight: 8,
  },
  colRp: {
    width: 58,
    textAlign: 'right',
  },
  lbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  lbRowCompact: {
    paddingVertical: 9,
  },
  lbRank: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  lbName: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
  },
  lbRp: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  lbYouWrap: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 11,
    gap: 8,
  },
  lbYouWrapCompact: {
    paddingTop: 9,
    paddingBottom: 9,
    gap: 6,
  },
  lbYouRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  progressTrack: {
    flex: 1,
    height: 3.5,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },

  /* Bottom Full-Width Primary CTA */
  playWell: {
    width: '100%',
    borderRadius: 17,
    paddingBottom: 4,
  },
  playBtn: {
    width: '100%',
    height: 54,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  playBtnCompact: {
    height: 48,
  },
  playBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15,
    letterSpacing: 0.2,
  },
});
