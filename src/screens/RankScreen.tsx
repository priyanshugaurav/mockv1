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
import { ArrowRight, ChevronRight } from 'lucide-react-native';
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
 * Open, cardless, non-scrolling Rank Hub on a single matte obsidian surface:
 * - No status ticker bar
 * - No scroll container (fits comfortably above bottom nav on one screen)
 * - No separate box/card wrappers — clean typographic hierarchy with subtle
 *   hairline dividers and the single muted sage-emerald Rank accent.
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
  const spotId = `rk-f-spot-${uid}`;

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [reminded, setReminded] = useState(() => loadSprintReminderEnabled());
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [lbOpen, setLbOpen] = useState(false);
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
    return () => fLoop.stop();
  }, [mascotFloat]);

  const ctaTranslateY = ctaPress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 3],
  });

  const sprintClock = getSprintClockState(nowMs);
  const resetLabel = getSundayResetLabel(nowMs);
  const tierLabel = getTierBadgeLabel(liveRp);
  const leagueRank = getWeeklyLeagueRank(liveRp);
  const onlineCount = 342 + (Math.floor(nowMs / 9000) % 11);
  const top3 = WEEKLY_LEADERBOARD_TOP.slice(0, 3);

  const accent = isDark ? RANK_EMERALD_DARK : RANK_EMERALD_LIGHT;
  const bg = isDark ? '#0B0B0D' : '#ECE8E2';
  const hairline = isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(30, 27, 24, 0.09)';
  const softDivider = isDark
    ? 'rgba(255, 255, 255, 0.055)'
    : 'rgba(30, 27, 24, 0.065)';

  const deltaPos = todayDelta >= 0;
  const deltaStr = `${deltaPos ? '+' : '−'}${Math.abs(todayDelta)} today`;
  const promoProgress = Math.max(0.16, Math.min(1, (100 - leagueRank) / 90));
  const mascotSize = isCompact ? 116 : 138;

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
          styles.content,
          {
            paddingTop: Math.max(insets.top, 14) + (isCompact ? 4 : 8),
            paddingBottom: Math.max(insets.bottom, 12) + 88,
          },
        ]}
      >
        {/* 1. Open Header */}
        <View style={styles.headerRow}>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
            Rank
          </Text>
          <TouchableOpacity
            onPress={() => {
              hapticLight();
              setLbOpen(true);
            }}
            activeOpacity={0.7}
            hitSlop={8}
          >
            <Text style={[styles.headerMeta, { color: theme.textSecondary }]}>
              {`#${leagueRank} Weekly`}
              <Text style={{ color: theme.textMuted }}>
                {`  ·  ${resetLabel.replace('Reset ', '')}`}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>

        {/* 2. Open Hero Section (Tier + Giant RP + Play Match + Knight directly on canvas) */}
        <View style={[styles.heroSection, isCompact && styles.heroSectionCompact]}>
          <Svg
            width={196}
            height={196}
            viewBox="0 0 196 196"
            style={styles.heroSpot}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id={spotId} cx="58%" cy="54%" rx="48%" ry="48%">
                <Stop
                  offset="0%"
                  stopColor={accent}
                  stopOpacity={isDark ? '0.14' : '0.08'}
                />
                <Stop offset="100%" stopColor={accent} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="196" height="196" fill={`url(#${spotId})`} />
            <Ellipse
              cx="116"
              cy="168"
              rx="42"
              ry="7"
              fill={isDark ? '#040406' : '#C8C1B8'}
              fillOpacity={isDark ? 0.62 : 0.36}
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

          <View style={styles.heroRight} pointerEvents="none">
            <Animated.View style={{ transform: [{ translateY: mascotFloat }] }}>
              <CharacterMascot size={mascotSize} />
            </Animated.View>
          </View>
        </View>

        <View style={[styles.rule, { backgroundColor: hairline }]} />

        {/* 3. Open 3-Column Stats Strip (no card boxes — thin vertical hairlines only) */}
        <View style={styles.statsStrip}>
          <View style={styles.statCol}>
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

          <View style={[styles.statVRule, { backgroundColor: hairline }]} />

          <View style={styles.statCol}>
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

          <View style={[styles.statVRule, { backgroundColor: hairline }]} />

          <View style={styles.statCol}>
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

        <View style={[styles.rule, { backgroundColor: hairline }]} />

        {/* 4. Open Cardless Leaderboard */}
        <View style={styles.lbSection}>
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
              styles.lbColHeader,
              { borderBottomColor: softDivider },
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

          {top3.map((row, idx) => (
            <TouchableOpacity
              key={row.handle}
              activeOpacity={0.7}
              onPress={() => {
                hapticLight();
                setLbOpen(true);
              }}
              style={[
                styles.lbRow,
                isCompact && styles.lbRowCompact,
                idx < top3.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: softDivider,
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

          {/* Pinned You Row — subtle full-bleed tinted band (no box border) */}
          <View
            style={[
              styles.lbYouBand,
              {
                backgroundColor: isDark
                  ? 'rgba(61, 166, 122, 0.09)'
                  : 'rgba(42, 122, 88, 0.08)',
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

        <Text style={[styles.footerNote, { color: theme.textMuted }]}>
          Only 1v1, Group Fights & 9 PM Sprint affect your RP
        </Text>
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
  content: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },

  /* Header */
  headerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 28,
    letterSpacing: -0.7,
    lineHeight: 33,
  },
  headerMeta: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },

  /* Open Hero */
  heroSection: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingVertical: 10,
    position: 'relative',
    minHeight: 196,
  },
  heroSectionCompact: {
    minHeight: 170,
    paddingVertical: 6,
  },
  heroSpot: {
    position: 'absolute',
    top: 4,
    right: -14,
  },
  heroLeft: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 6,
    zIndex: 2,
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
    fontSize: 42,
    lineHeight: 46,
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  rpNumCompact: {
    fontSize: 36,
    lineHeight: 40,
  },
  rpUnit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
    letterSpacing: 0.9,
  },
  deltaText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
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
    paddingHorizontal: 17,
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
    paddingBottom: 6,
    zIndex: 2,
  },

  /* Hairline dividers */
  rule: {
    height: StyleSheet.hairlineWidth,
  },

  /* Open 3-Column Stats */
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  statCol: {
    flex: 1,
    gap: 2,
    paddingHorizontal: 6,
  },
  statVRule: {
    width: StyleSheet.hairlineWidth,
    height: 44,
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

  /* Open Leaderboard */
  lbSection: {
    gap: 2,
  },
  lbHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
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
  lbColHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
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
    paddingVertical: 10,
  },
  lbRowCompact: {
    paddingVertical: 8,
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
  lbYouBand: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
    marginTop: 2,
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
    height: 3,
    borderRadius: 1.5,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 1.5,
  },
  progressLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  footerNote: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
    textAlign: 'center',
  },
});
