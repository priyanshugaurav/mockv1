import React, { useEffect, useId, useMemo, useState } from 'react';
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
import Svg, {
  Circle,
  Defs,
  Ellipse,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import {
  ArrowRight,
  Bell,
  Check,
  ChevronRight,
  Clock,
  History,
  Swords,
} from 'lucide-react-native';
import {
  CharacterMascot,
  getRankTierFromElo,
} from '../components/CharacterMascot';
import {
  getSprintClockState,
  getSundayResetLabel,
  getTierBadgeLabel,
  getWeeklyLeagueRank,
  MATCH_HISTORY_SEED,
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

// Restrained ~5-10% Rank sage-emerald accent over Home's rugged obsidian canvas
const RANK_EMERALD_DARK = '#4C9A7A';
const RANK_EMERALD_LIGHT = '#2D6E52';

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
 * Calm, spacious single-viewport Rank lobby matching Home's rugged theme
 * (~5-10% sage-emerald) and exact Play Match button height as Home:
 * 1. Header: Rank | History + Weekly Rank pill
 * 2. Open-Canvas Hero Stage (flex: 1): Player RP, tier, W/L form & Knight
 * 3. Compact 4-stat Telemetry bar (Win Rate | Streak | Peak | Avg Q)
 * 4. Slim 2-row Weekly Ladder card (#1 Leader + You/Next rival)
 * 5. Slim 9 PM Sprint countdown strip
 * 6. Home-matched 68px (+5px ledge) tactile "Play Match" keycap CTA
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
  const isCompact = screenHeight < 760;
  const isDark = theme.isDark;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const spotId = `rk-stage-spot-${uid}`;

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
    outputRange: [0, 4],
  });

  const sprintClock = getSprintClockState(nowMs);
  const resetLabel = getSundayResetLabel(nowMs);
  const tierLabel = getTierBadgeLabel(liveRp);
  const rankTier = getRankTierFromElo(liveRp);
  const leagueRank = getWeeklyLeagueRank(liveRp);
  const onlineCount = 342 + (Math.floor(nowMs / 9000) % 11);
  const leader = WEEKLY_LEADERBOARD_TOP[0];

  const nextRival = useMemo(() => {
    const ahead = [...WEEKLY_LEADERBOARD_TOP]
      .reverse()
      .find((entry) => entry.rp > liveRp);
    if (!ahead) return null;
    return {
      name: ahead.name.split(' ')[0],
      gap: ahead.rp - liveRp,
    };
  }, [liveRp]);

  const formList = useMemo(
    () => MATCH_HISTORY_SEED.slice(0, 5).reverse(),
    []
  );

  const peakRp = Math.max(liveRp, 1520);
  const emerald = isDark ? RANK_EMERALD_DARK : RANK_EMERALD_LIGHT;
  const emeraldTint = isDark
    ? 'rgba(76, 154, 122, 0.08)'
    : 'rgba(45, 110, 82, 0.07)';
  const emeraldBorder = isDark
    ? 'rgba(76, 154, 122, 0.24)'
    : 'rgba(45, 110, 82, 0.22)';
  const crimson = isDark ? '#C86D63' : '#944C44';

  const surface = isDark
    ? 'rgba(21, 20, 25, 0.8)'
    : 'rgba(250, 248, 244, 0.9)';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(30,27,24,0.09)';
  const topBevel = isDark ? 'rgba(255,255,255,0.12)' : '#FFFFFF';
  const divider = isDark ? 'rgba(255,255,255,0.065)' : 'rgba(30,27,24,0.075)';

  // Exact Home Start Practice button dimensions & warm parchment palette
  const ctaBg = isDark ? '#EFECE6' : '#1E1B18';
  const ctaLedge = isDark ? '#B7AEA0' : '#090807';
  const ctaBorder = isDark ? '#E2DBD0' : '#2D2926';
  const ctaInk = isDark ? '#141215' : '#FAF8F4';
  const ctaMuted = isDark ? '#6C655D' : '#A8A29E';

  const deltaPos = todayDelta >= 0;
  const deltaStr = `${deltaPos ? '+' : '−'}${Math.abs(todayDelta)} today`;
  const knightSize = isCompact ? 128 : screenHeight >= 820 ? 162 : 148;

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
          styles.inner,
          isCompact && styles.innerCompact,
          {
            paddingTop: Math.max(insets.top, 14) + 6,
            paddingBottom: 14,
          },
        ]}
      >
        {/* 1. Header */}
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
                styles.headerPill,
                { backgroundColor: surface, borderColor: border },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Match history"
            >
              <History size={13.5} color={theme.textPrimary} strokeWidth={2.2} />
              <Text style={[styles.headerPillText, { color: theme.textPrimary }]}>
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
                styles.headerPill,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.headerPillText, { color: theme.textPrimary }]}>
                {`#${leagueRank}`}
              </Text>
              <Text style={[styles.headerPillMuted, { color: theme.textMuted }]}>
                {resetLabel.replace('Reset ', '')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Spacious Open-Canvas Player Spotlight */}
        <View style={styles.heroStage}>
          <View style={styles.stageLeft}>
            <View style={styles.liveRow}>
              <View style={[styles.liveDot, { backgroundColor: emerald }]} />
              <Text style={[styles.liveText, { color: theme.textMuted }]}>
                {`${onlineCount} online · S04`}
              </Text>
            </View>

            <View style={styles.rpBlock}>
              <Text style={[styles.tierKicker, { color: emerald }]}>
                {tierLabel}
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
                  { color: deltaPos ? emerald : crimson },
                ]}
              >
                {deltaStr}
              </Text>
            </View>

            <View style={styles.formDots}>
              {formList.map((m) => {
                const isWin = m.outcome === 'W';
                return (
                  <View
                    key={m.id}
                    style={[
                      styles.formBadge,
                      {
                        backgroundColor: isWin
                          ? emeraldTint
                          : isDark
                            ? 'rgba(200, 109, 99, 0.14)'
                            : 'rgba(148, 76, 68, 0.12)',
                        borderColor: isWin
                          ? emeraldBorder
                          : isDark
                            ? 'rgba(200, 109, 99, 0.3)'
                            : 'rgba(148, 76, 68, 0.28)',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.formLetter,
                        { color: isWin ? emerald : crimson },
                      ]}
                    >
                      {m.outcome}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.stageRight} pointerEvents="none">
            <Svg
              width={186}
              height={186}
              viewBox="0 0 186 186"
              style={styles.radarSvg}
            >
              <Defs>
                <RadialGradient id={spotId} cx="50%" cy="52%" rx="48%" ry="48%">
                  <Stop
                    offset="0%"
                    stopColor={emerald}
                    stopOpacity={isDark ? '0.13' : '0.09'}
                  />
                  <Stop offset="100%" stopColor={emerald} stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Rect x="0" y="0" width="186" height="186" fill={`url(#${spotId})`} />
              <Circle
                cx="93"
                cy="95"
                r="68"
                fill="none"
                stroke={emerald}
                strokeOpacity={isDark ? 0.15 : 0.13}
                strokeWidth={1}
                strokeDasharray="3 6"
              />
              <Ellipse
                cx="93"
                cy="154"
                rx="46"
                ry="7"
                fill={isDark ? '#050507' : '#C8C1B8'}
                fillOpacity={isDark ? 0.62 : 0.38}
              />
            </Svg>
            <Animated.View style={{ transform: [{ translateY: mascotFloat }] }}>
              <CharacterMascot size={knightSize} rankTier={rankTier} />
            </Animated.View>
          </View>
        </View>

        {/* 3. Clean 4-Column Telemetry Bar */}
        <View
          style={[
            styles.telemetryBar,
            { backgroundColor: surface, borderColor: border },
          ]}
        >
          {[
            { label: 'WIN RATE', val: '68%' },
            { label: 'STREAK', val: '4W', tint: emerald },
            { label: 'PEAK', val: peakRp.toLocaleString('en-US') },
            { label: 'AVG Q', val: '22s' },
          ].map((stat, idx) => (
            <React.Fragment key={stat.label}>
              {idx > 0 ? (
                <View style={[styles.teleDiv, { backgroundColor: divider }]} />
              ) : null}
              <View style={[styles.teleCol, isCompact && styles.teleColCompact]}>
                <Text
                  style={[styles.teleVal, { color: stat.tint ?? theme.textPrimary }]}
                  numberOfLines={1}
                >
                  {stat.val}
                </Text>
                <Text style={[styles.teleLabel, { color: theme.textMuted }]}>
                  {stat.label}
                </Text>
              </View>
            </React.Fragment>
          ))}
        </View>

        {/* 4. Compact 2-Row Weekly Ladder (small footprint, opens full modal) */}
        <View style={styles.ladderSection}>
          <View style={styles.ladderHead}>
            <Text style={[styles.ladderTitle, { color: theme.textMuted }]}>
              WEEKLY LADDER
            </Text>
            <TouchableOpacity
              onPress={() => {
                hapticLight();
                setLbOpen(true);
              }}
              hitSlop={8}
              style={styles.viewAllBtn}
            >
              <Text style={[styles.viewAllText, { color: emerald }]}>
                View all
              </Text>
              <ChevronRight size={13} color={emerald} strokeWidth={2.4} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => {
              hapticLight();
              setLbOpen(true);
            }}
            style={[
              styles.ladderCard,
              {
                backgroundColor: surface,
                borderColor: border,
                borderTopColor: topBevel,
              },
            ]}
          >
            {/* #1 Leader */}
            <View
              style={[
                styles.lbRow,
                { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: divider },
              ]}
            >
              <Text style={[styles.lbRank, { color: emerald }]}>#1</Text>
              <Text
                style={[styles.lbName, { color: theme.textPrimary }]}
                numberOfLines={1}
              >
                {leader.name}
              </Text>
              <Text style={[styles.lbRp, { color: theme.textPrimary }]}>
                {leader.rp.toLocaleString('en-US')}
              </Text>
            </View>

            {/* You + gap to next rival */}
            <View
              style={[
                styles.lbRow,
                {
                  backgroundColor: isDark
                    ? 'rgba(76, 154, 122, 0.06)'
                    : 'rgba(45, 110, 82, 0.06)',
                },
              ]}
            >
              <Text style={[styles.lbRank, { color: emerald }]}>
                {`#${leagueRank}`}
              </Text>
              <Text
                style={[styles.lbName, { color: theme.textPrimary }]}
                numberOfLines={1}
              >
                {'You'}
                {nextRival ? (
                  <Text style={[styles.lbSubInline, { color: theme.textMuted }]}>
                    {` · +${nextRival.gap} to ${nextRival.name}`}
                  </Text>
                ) : null}
              </Text>
              <Text style={[styles.lbRp, { color: emerald }]}>
                {liveRp.toLocaleString('en-US')}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* 5. Slim Nightly 9 PM Sprint Strip */}
        <TouchableOpacity
          activeOpacity={0.78}
          onPress={handleSprintAction}
          style={[
            styles.sprintStrip,
            {
              backgroundColor:
                sprintClock.windowState === 'live' ? emeraldTint : surface,
              borderColor:
                sprintClock.windowState === 'live' ? emeraldBorder : border,
            },
          ]}
        >
          <View style={styles.sprintLeft}>
            <Clock
              size={14}
              color={sprintClock.windowState === 'live' ? emerald : theme.textSecondary}
              strokeWidth={2.2}
            />
            <Text style={[styles.sprintTitle, { color: theme.textPrimary }]}>
              9 PM Sprint
            </Text>
            <Text style={[styles.sprintMeta, { color: theme.textMuted }]}>
              K=36
            </Text>
          </View>

          <View style={styles.sprintRight}>
            <Text
              style={[
                styles.sprintCountdown,
                {
                  color:
                    sprintClock.windowState === 'live'
                      ? emerald
                      : theme.textPrimary,
                },
              ]}
            >
              {sprintClock.countdown}
            </Text>
            <View
              style={[
                styles.sprintBtn,
                {
                  backgroundColor:
                    reminded && sprintClock.windowState === 'upcoming'
                      ? emeraldTint
                      : isDark
                        ? 'rgba(255,255,255,0.06)'
                        : 'rgba(30,27,24,0.06)',
                  borderColor:
                    reminded && sprintClock.windowState === 'upcoming'
                      ? emeraldBorder
                      : border,
                },
              ]}
            >
              {sprintClock.windowState === 'upcoming' ? (
                reminded ? (
                  <Check size={11} color={emerald} strokeWidth={2.6} />
                ) : (
                  <Bell size={11} color={theme.textSecondary} strokeWidth={2.2} />
                )
              ) : null}
              <Text
                style={[
                  styles.sprintBtnText,
                  {
                    color:
                      sprintClock.windowState === 'live' ||
                      (reminded && sprintClock.windowState === 'upcoming')
                        ? emerald
                        : theme.textSecondary,
                  },
                ]}
              >
                {sprintClock.windowState === 'live'
                  ? 'Enter'
                  : sprintClock.windowState === 'results'
                    ? 'Results'
                    : reminded
                      ? 'Set'
                      : 'Remind'}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* 6. Play Match CTA — EXACT same height & craft as Home's Start Practice */}
        <Pressable
          style={styles.ctaOuter}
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
          onPress={() => {
            hapticMedium();
            setLobbyOpen(true);
          }}
          accessibilityRole="button"
          accessibilityLabel="Play Match"
        >
          <View style={[styles.ctaWell, { backgroundColor: ctaLedge }]}>
            <Animated.View
              style={[
                styles.launchCardFace,
                {
                  backgroundColor: ctaBg,
                  borderColor: ctaBorder,
                  transform: [{ translateY: ctaTranslateY }],
                },
              ]}
            >
              <View style={styles.launchLeft}>
                <View style={styles.launchTitleRow}>
                  <Swords size={16} color={emerald} strokeWidth={2.4} />
                  <Text style={[styles.launchTitle, { color: ctaInk }]}>
                    Play Match
                  </Text>
                </View>
                <Text style={[styles.launchSubtitle, { color: ctaMuted }]}>
                  1v1 Duel · Group Fight · 9 PM Sprint
                </Text>
              </View>

              <View
                style={[
                  styles.launchArrowCircle,
                  {
                    backgroundColor: isDark
                      ? 'rgba(20, 18, 21, 0.1)'
                      : 'rgba(250, 248, 244, 0.14)',
                  },
                ]}
              >
                <ArrowRight size={18} color={ctaInk} strokeWidth={2.5} />
              </View>
            </Animated.View>
          </View>
        </Pressable>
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
    gap: 14,
  },
  innerCompact: {
    gap: 10,
  },

  /* 1. Header */
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 28,
    letterSpacing: -0.7,
    lineHeight: 33,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  headerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  headerPillText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  headerPillMuted: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },

  /* 2. Spacious Open-Canvas Hero Stage */
  heroStage: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  stageLeft: {
    flex: 1,
    justifyContent: 'center',
    gap: 12,
    paddingRight: 8,
  },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  rpBlock: {
    gap: 2,
  },
  tierKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.4,
  },
  rpLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  rpNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 44,
    lineHeight: 48,
    letterSpacing: -1.6,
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
  formDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  formBadge: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formLetter: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10,
  },
  stageRight: {
    width: 154,
    height: 170,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  radarSvg: {
    position: 'absolute',
  },

  /* 3. Compact 4-Column Telemetry Bar */
  telemetryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  teleDiv: {
    width: StyleSheet.hairlineWidth,
    height: 28,
  },
  teleCol: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    gap: 2,
  },
  teleColCompact: {
    paddingVertical: 9,
  },
  teleVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17.5,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  teleLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9,
    letterSpacing: 0.9,
  },

  /* 4. Compact 2-Row Weekly Ladder */
  ladderSection: {
    gap: 7,
  },
  ladderHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 3,
  },
  ladderTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.3,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewAllText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
  },
  ladderCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderTopWidth: 1.5,
    overflow: 'hidden',
  },
  lbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  lbRank: {
    width: 34,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  lbName: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
  },
  lbSubInline: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  lbRp: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },

  /* 5. Slim 9 PM Sprint Strip */
  sprintStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  sprintLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sprintTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
  },
  sprintMeta: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  sprintRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sprintCountdown: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  sprintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  sprintBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
  },

  /* 6. Exact Home Start Practice Keycap CTA (68px face + 5px ledge) */
  ctaOuter: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  ctaWell: {
    borderRadius: 21,
    paddingBottom: 5,
  },
  launchCardFace: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 68,
    borderRadius: 19,
    borderWidth: 1,
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  launchLeft: {
    gap: 2,
  },
  launchTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  launchTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    letterSpacing: -0.4,
  },
  launchSubtitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    letterSpacing: 0.2,
    fontVariant: ['tabular-nums'],
  },
  launchArrowCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
