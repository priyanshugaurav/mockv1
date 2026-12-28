import React, { useEffect, useId, useState } from 'react';
import {
  Animated,
  Easing,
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
 * Minimal, non-scrolling Rank Hub sitting directly on Home's rugged textured
 * AtmosphericBackground (transparent root). Moves Match History & Division
 * details behind a crisp History button so the main screen stays ultra-clean:
 *   Header (Rank + History)
 *   Hero (Tier + RP + delta + Knight)
 *   Single centered 3-col Stats Card (#44 | 4W | 68%)
 *   Single compact Top-3 + You Leaderboard Card
 *   Thumb-zone Play Match → button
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
  const spotId = `rk-h-spot-${uid}`;

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [reminded, setReminded] = useState(() => loadSprintReminderEnabled());
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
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
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(mascotFloat, {
          toValue: 0,
          duration: 2100,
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
  const top3 = WEEKLY_LEADERBOARD_TOP.slice(0, 3);

  const accent = isDark ? RANK_EMERALD_DARK : RANK_EMERALD_LIGHT;
  const cardBg = isDark ? 'rgba(20, 19, 24, 0.72)' : 'rgba(250, 248, 244, 0.8)';
  const cardBorder = isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(30, 27, 24, 0.09)';
  const softDivider = isDark
    ? 'rgba(255, 255, 255, 0.06)'
    : 'rgba(30, 27, 24, 0.07)';

  const deltaPos = todayDelta >= 0;
  const deltaStr = `${deltaPos ? '+' : '−'}${Math.abs(todayDelta)} today`;
  const mascotSize = isCompact ? 120 : 142;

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
    <View style={styles.root}>
      <View
        style={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 14) + (isCompact ? 4 : 8),
            paddingBottom: Math.max(insets.bottom, 12) + 88,
          },
        ]}
      >
        {/* 1. Minimal Header: Rank + History button */}
        <View style={styles.headerRow}>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
            Rank
          </Text>
          <TouchableOpacity
            onPress={() => {
              hapticLight();
              setHistoryOpen(true);
            }}
            activeOpacity={0.75}
            style={[
              styles.historyBtn,
              { backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <History size={13} color={theme.textSecondary} strokeWidth={2.2} />
            <Text style={[styles.historyText, { color: theme.textPrimary }]}>
              History
            </Text>
          </TouchableOpacity>
        </View>

        {/* 2. Open Hero floating directly on Home's rugged background */}
        <View style={styles.heroRow}>
          <Svg
            width={186}
            height={172}
            viewBox="0 0 186 172"
            style={styles.heroSpot}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id={spotId} cx="56%" cy="54%" rx="48%" ry="48%">
                <Stop
                  offset="0%"
                  stopColor={accent}
                  stopOpacity={isDark ? '0.14' : '0.09'}
                />
                <Stop offset="100%" stopColor={accent} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="186" height="172" fill={`url(#${spotId})`} />
            <Ellipse
              cx="106"
              cy="152"
              rx="40"
              ry="7"
              fill={isDark ? '#050406' : '#C8C1B8'}
              fillOpacity={isDark ? 0.58 : 0.36}
            />
          </Svg>

          <View style={styles.heroLeft}>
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
            <Text style={[styles.resetText, { color: theme.textMuted }]}>
              {resetLabel}
            </Text>
          </View>

          <View style={styles.heroRight} pointerEvents="none">
            <Animated.View style={{ transform: [{ translateY: mascotFloat }] }}>
              <CharacterMascot size={mascotSize} />
            </Animated.View>
          </View>
        </View>

        {/* 3. One Clean Centered 3-Column Stats Card */}
        <View
          style={[
            styles.statsCard,
            { backgroundColor: cardBg, borderColor: cardBorder },
          ]}
        >
          <View style={styles.statCol}>
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>
              LEAGUE
            </Text>
            <Text style={[styles.statValue, { color: theme.textPrimary }]}>
              {`#${leagueRank}`}
            </Text>
            <View style={[styles.statBar, { backgroundColor: accent }]} />
          </View>

          <View style={[styles.statVRule, { backgroundColor: softDivider }]} />

          <View style={styles.statCol}>
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>
              STREAK
            </Text>
            <Text style={[styles.statValue, { color: theme.textPrimary }]}>
              4W
            </Text>
            <View style={[styles.statBar, { backgroundColor: softDivider }]} />
          </View>

          <View style={[styles.statVRule, { backgroundColor: softDivider }]} />

          <View style={styles.statCol}>
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>
              WIN RATE
            </Text>
            <Text style={[styles.statValue, { color: theme.textPrimary }]}>
              68%
            </Text>
            <View style={[styles.statBar, { backgroundColor: softDivider }]} />
          </View>
        </View>

        {/* 4. One Clean Weekly Leaderboard Card */}
        <View style={styles.lbWrap}>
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
              { backgroundColor: cardBg, borderColor: cardBorder },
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
                    borderBottomColor: softDivider,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.lbRank,
                    { color: idx === 0 ? accent : theme.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {String(row.rank).padStart(2, '0')}
                </Text>
                <Text
                  style={[styles.lbName, { color: theme.textPrimary }]}
                  numberOfLines={1}
                >
                  {row.name}
                </Text>
                <Text style={[styles.lbRp, { color: theme.textPrimary }]}>
                  {row.rp.toLocaleString('en-US')}
                </Text>
              </TouchableOpacity>
            ))}

            {/* Pinned You Row with thin left accent bar */}
            <View
              style={[
                styles.lbYouRow,
                isCompact && styles.lbRowCompact,
                {
                  backgroundColor: isDark
                    ? 'rgba(61, 166, 122, 0.08)'
                    : 'rgba(42, 122, 88, 0.07)',
                  borderTopColor: softDivider,
                  borderLeftColor: accent,
                },
              ]}
            >
              <Text style={[styles.lbRank, { color: accent }]} numberOfLines={1}>
                {leagueRank}
              </Text>
              <Text style={[styles.lbName, { color: theme.textPrimary }]}>
                You
              </Text>
              <Text style={[styles.lbRp, { color: theme.textPrimary }]}>
                {liveRp.toLocaleString('en-US')}
              </Text>
            </View>
          </View>
        </View>

        {/* 5. Thumb-Zone Bottom CTA */}
        <View style={styles.bottomDock}>
          <Text style={[styles.sprintMeta, { color: theme.textMuted }]}>
            {sprintClock.windowState === 'live'
              ? `9 PM Sprint live · ${sprintClock.countdown}`
              : `9 PM Sprint in ${sprintClock.countdown}`}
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
                  size={15}
                  color={isDark ? '#07140E' : '#FAF8F4'}
                  strokeWidth={2.6}
                />
              </Pressable>
            </Animated.View>
          </View>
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

      <MatchHistoryModal
        visible={historyOpen}
        theme={theme}
        liveRp={liveRp}
        onClose={() => setHistoryOpen(false)}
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
    backgroundColor: 'transparent',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },

  /* Header */
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 28,
    letterSpacing: -0.7,
    lineHeight: 33,
  },
  historyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  historyText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },

  /* Hero */
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 158,
    position: 'relative',
  },
  heroSpot: {
    position: 'absolute',
    top: -6,
    right: -10,
  },
  heroLeft: {
    flex: 1,
    gap: 2,
    zIndex: 2,
  },
  tierLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.4,
  },
  rpLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
    marginTop: 2,
  },
  rpNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 48,
    lineHeight: 52,
    letterSpacing: -1.8,
    fontVariant: ['tabular-nums'],
  },
  rpNumCompact: {
    fontSize: 40,
    lineHeight: 44,
  },
  rpUnit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
    letterSpacing: 1,
  },
  deltaText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  resetText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  heroRight: {
    width: 134,
    alignItems: 'center',
    justifyContent: 'flex-end',
    zIndex: 2,
  },

  /* Centered 3-Col Stats Card */
  statsCard: {
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  statVRule: {
    width: StyleSheet.hairlineWidth,
    height: 36,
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
  statBar: {
    width: 20,
    height: 2,
    borderRadius: 1,
    marginTop: 3,
  },

  /* Leaderboard Card */
  lbWrap: {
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
    fontSize: 10,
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
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  lbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  lbRowCompact: {
    paddingVertical: 9,
  },
  lbYouRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: 2.5,
  },
  lbRank: {
    width: 38,
    textAlign: 'center',
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  lbName: {
    flex: 1,
    paddingHorizontal: 6,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
  },
  lbRp: {
    width: 60,
    textAlign: 'right',
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14.5,
    fontVariant: ['tabular-nums'],
  },

  /* Thumb-Zone CTA */
  bottomDock: {
    gap: 8,
  },
  sprintMeta: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  playWell: {
    borderRadius: 15,
    paddingBottom: 3.5,
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  playBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14.5,
    letterSpacing: 0.2,
  },
});
