import React, { useEffect, useId, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';
import { ArrowRight, ChevronRight } from 'lucide-react-native';
import { CharacterMascot } from '../components/CharacterMascot';
import {
  getSprintClockState,
  getSundayResetLabel,
  getTierBadgeLabel,
  getWeeklyLeagueRank,
  LIVE_ARENA_FEED,
  WEEKLY_LEADERBOARD_TOP,
} from '../data/rankData';
import {
  GroupFightModal,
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

// Single restrained Rank mode accent (matte sage-emerald, never neon)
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
 * Minimal Rank Hub keeping the exact content placements while removing visual
 * noise: matte obsidian canvas, one restrained sage-emerald theme color,
 * tier & RP moved cleanly inside the hero card, and a single sleek
 * hairline-divided leaderboard card (zero candy gems, zero wrapping ranks).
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
  const isDark = theme.isDark;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const spotId = `rk-m-spot-${uid}`;

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [reminded, setReminded] = useState(() => loadSprintReminderEnabled());
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [lbOpen, setLbOpen] = useState(false);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [mascotFloat] = useState(() => new Animated.Value(0));
  const [pulseAnim] = useState(() => new Animated.Value(0));
  const [ctaPress] = useState(() => new Animated.Value(0));
  const [feedFade] = useState(() => new Animated.Value(1));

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
    const pLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    fLoop.start();
    pLoop.start();
    return () => {
      fLoop.stop();
      pLoop.stop();
    };
  }, [mascotFloat, pulseAnim]);

  const feedIdx = Math.floor(nowMs / 4000) % LIVE_ARENA_FEED.length;
  useEffect(() => {
    feedFade.setValue(0.45);
    Animated.timing(feedFade, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [feedFade, feedIdx]);

  const pulseOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 1],
  });
  const ctaTranslateY = ctaPress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 3],
  });

  const sprintClock = getSprintClockState(nowMs);
  const resetLabel = getSundayResetLabel(nowMs);
  const tierLabel = getTierBadgeLabel(liveRp);
  const leagueRank = getWeeklyLeagueRank(liveRp);
  const onlineCount = 342 + (Math.floor(nowMs / 9000) % 11);
  const liveFeedItem = LIVE_ARENA_FEED[feedIdx];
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

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 14) + 10,
            paddingBottom: Math.max(insets.bottom, 12) + 114,
          },
        ]}
      >
        {/* 1. Clean Minimal Header */}
        <View style={styles.headerRow}>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
            Rank
          </Text>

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
              {`#${leagueRank} Weekly`}
            </Text>
            <Text style={[styles.weeklySep, { color: theme.textMuted }]}>·</Text>
            <Text style={[styles.weeklyReset, { color: theme.textMuted }]}>
              {resetLabel.replace('Reset ', '')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 2. Hero Card (Gold/Tier + RP + Online + Sprint + Play + Knight all inside) */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: heroSurface, borderColor: heroBorder },
          ]}
        >
          {/* Single subtle spotlight behind Knight — zero shards, grids, or rings */}
          <Svg
            width={190}
            height={220}
            viewBox="0 0 190 220"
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
            <Rect x="0" y="0" width="190" height="220" fill={`url(#${spotId})`} />
            <Ellipse
              cx="112"
              cy="184"
              rx="42"
              ry="7"
              fill={isDark ? '#050606' : '#C8C1B8'}
              fillOpacity={isDark ? 0.6 : 0.38}
            />
          </Svg>

          {/* Left Column: Online + Tier + Giant RP + Sprint + Play */}
          <View style={styles.heroLeft}>
            <View style={styles.onlineRow}>
              <Animated.View
                style={[
                  styles.onlineDot,
                  { backgroundColor: accent, opacity: pulseOpacity },
                ]}
              />
              <Text style={[styles.onlineText, { color: theme.textSecondary }]}>
                {`${onlineCount} online`}
              </Text>
            </View>

            <View style={styles.rpBlock}>
              <Text style={[styles.tierLabel, { color: accent }]}>
                {`${tierLabel} · S04`}
              </Text>
              <View style={styles.rpLine}>
                <Text style={[styles.rpNum, { color: theme.textPrimary }]}>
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

            <Text style={[styles.sprintMeta, { color: theme.textMuted }]}>
              {sprintClock.windowState === 'live'
                ? `9 PM Sprint live · ${sprintClock.countdown}`
                : `9 PM Sprint · ${sprintClock.countdown}`}
            </Text>

            <View
              style={[
                styles.playWell,
                { backgroundColor: isDark ? '#1D5B42' : '#1B523B' },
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
                  style={[styles.playBtn, { backgroundColor: accent }]}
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
                    size={14}
                    color={isDark ? '#07140E' : '#FAF8F4'}
                    strokeWidth={2.6}
                  />
                </Pressable>
              </Animated.View>
            </View>
          </View>

          {/* Right Column: Clean Floating Knight */}
          <View style={styles.heroRight} pointerEvents="none">
            <Animated.View style={{ transform: [{ translateY: mascotFloat }] }}>
              <CharacterMascot size={136} />
            </Animated.View>
          </View>
        </View>

        {/* 3. Subtle Live Activity Ticker */}
        <Animated.View
          style={[
            styles.tickerRow,
            { backgroundColor: surface, borderColor: border, opacity: feedFade },
          ]}
        >
          <View style={styles.tickerLeft}>
            <Animated.View
              style={[
                styles.tickerDot,
                { backgroundColor: accent, opacity: pulseOpacity },
              ]}
            />
            <Text
              style={[styles.tickerText, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              <Text
                style={{
                  color: theme.textPrimary,
                  fontFamily: 'PlusJakartaSans_700Bold',
                }}
              >
                {liveFeedItem.actor}
              </Text>
              {` ${liveFeedItem.event}`}
            </Text>
          </View>
          <Text style={[styles.tickerDelta, { color: accent }]}>
            {liveFeedItem.delta}
          </Text>
        </Animated.View>

        {/* 4. Three Minimal Stat Tiles (exact same placement, zero rainbow clutter) */}
        <View style={styles.statsRow}>
          <View
            style={[
              styles.statTile,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>
              LEAGUE
            </Text>
            <Text style={[styles.statValue, { color: theme.textPrimary }]}>
              {`#${leagueRank}`}
            </Text>
            <Text style={[styles.statSub, { color: theme.textSecondary }]}>
              Top 50 Gold
            </Text>
          </View>

          <View
            style={[
              styles.statTile,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>
              STREAK
            </Text>
            <Text style={[styles.statValue, { color: theme.textPrimary }]}>
              4W
            </Text>
            <Text style={[styles.statSub, { color: accent }]}>
              +18 RP bonus
            </Text>
          </View>

          <View
            style={[
              styles.statTile,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>
              WIN RATE
            </Text>
            <Text style={[styles.statValue, { color: theme.textPrimary }]}>
              68%
            </Text>
            <Text style={[styles.statSub, { color: theme.textSecondary }]}>
              19 duels
            </Text>
          </View>
        </View>

        {/* 5. Redesigned Minimal Weekly Leaderboard (Single Sleek Table Card) */}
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
            {/* Subtle column header */}
            <View
              style={[
                styles.lbColHeader,
                { borderBottomColor: divider },
              ]}
            >
              <Text style={[styles.lbColLabel, styles.colRank, { color: theme.textMuted }]}>
                #
              </Text>
              <Text style={[styles.lbColLabel, styles.colPlayer, { color: theme.textMuted }]}>
                PLAYER
              </Text>
              <Text style={[styles.lbColLabel, styles.colRp, { color: theme.textMuted }]}>
                RP
              </Text>
            </View>

            {/* Clean Top 3 rows */}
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
                <View style={styles.colPlayer}>
                  <Text
                    style={[styles.lbName, { color: theme.textPrimary }]}
                    numberOfLines={1}
                  >
                    {row.name}
                  </Text>
                  <Text style={[styles.lbMeta, { color: theme.textMuted }]}>
                    {`${row.tier} · +${row.weeklyGain} wk`}
                  </Text>
                </View>
                <Text style={[styles.lbRp, styles.colRp, { color: theme.textPrimary }]}>
                  {row.rp.toLocaleString('en-US')}
                </Text>
              </TouchableOpacity>
            ))}

            {/* Pinned You Strip (zero wrap, soft single-tint highlight) */}
            <View
              style={[
                styles.lbYouWrap,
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
                <View style={styles.colPlayer}>
                  <Text
                    style={[styles.lbName, { color: theme.textPrimary }]}
                    numberOfLines={1}
                  >
                    You
                  </Text>
                  <Text style={[styles.lbMeta, { color: accent }]}>
                    {tierLabel}
                  </Text>
                </View>
                <Text style={[styles.lbRp, styles.colRp, { color: theme.textPrimary }]}>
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

        <Text style={[styles.footerNote, { color: theme.textMuted }]}>
          Only 1v1, Group Fights & 9 PM Sprint affect your RP
        </Text>
      </ScrollView>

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
  scrollContent: {
    paddingHorizontal: 18,
    gap: 14,
  },

  /* Minimal Header */
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 28,
    letterSpacing: -0.7,
    lineHeight: 33,
  },
  weeklyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  weeklyRank: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  weeklySep: {
    fontSize: 12,
  },
  weeklyReset: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },

  /* Hero Card (Gold/Tier + RP + Knight inside) */
  heroCard: {
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'stretch',
    overflow: 'hidden',
    position: 'relative',
    minHeight: 222,
  },
  heroSpot: {
    position: 'absolute',
    top: 0,
    right: -8,
  },
  heroLeft: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 8,
    zIndex: 2,
  },
  onlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  onlineText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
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
    fontSize: 38,
    lineHeight: 42,
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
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
  playWell: {
    alignSelf: 'flex-start',
    borderRadius: 12,
    paddingBottom: 3,
    marginTop: 2,
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  playBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
    letterSpacing: 0.2,
  },
  heroRight: {
    width: 128,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 4,
    zIndex: 2,
  },

  /* Subtle Ticker Bar */
  tickerRow: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  tickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  tickerDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 2.75,
  },
  tickerText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    flex: 1,
  },
  tickerDelta: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },

  /* 3 Minimal Stat Tiles */
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statTile: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 13,
    gap: 4,
  },
  statLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  statValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  statSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
  },

  /* Redesigned Minimal Leaderboard Table Card */
  section: {
    gap: 9,
    marginTop: 2,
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
  lbColHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  lbColLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.1,
  },
  colRank: {
    width: 38,
  },
  colPlayer: {
    flex: 1,
    paddingRight: 8,
  },
  colRp: {
    width: 62,
    textAlign: 'right',
  },
  lbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  lbRank: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  lbName: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
  },
  lbMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  lbRp: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14.5,
    fontVariant: ['tabular-nums'],
  },
  lbYouWrap: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 13,
    gap: 10,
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
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  footerNote: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    textAlign: 'center',
    paddingTop: 2,
  },
});
