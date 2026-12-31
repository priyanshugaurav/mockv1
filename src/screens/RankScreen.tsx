import React, { useEffect, useMemo, useState } from 'react';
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
import Svg, { Circle } from 'react-native-svg';
import {
  ArrowRight,
  Bell,
  Check,
  Clock,
  Flame,
  History,
  Shield,
  Swords,
  Trophy,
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
import { loadProfileState } from '../utils/profileStore';
import {
  loadSprintReminderEnabled,
  saveSprintReminderEnabled,
} from '../utils/sprintReminderStore';

// Restrained ~5-10% Rank sage-emerald accent over Home's rugged obsidian canvas
const RANK_EMERALD_DARK = '#5BB58B';
const RANK_EMERALD_LIGHT = '#2D6E52';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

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
 * Minimal online-game Rank lobby adapted from the user's reference layout,
 * keeping Home's rugged dark obsidian canvas with ~5-10% matte sage-emerald:
 * 1. Top utility bar: History + Bell | Shield RP counter pill
 * 2. Centered dashed-ring Knight avatar + Name + Handle/Tier
 * 3. Inline 3-stat hairline row (Win Rate | League | Streak)
 * 4. 7-day activity strip (Today highlighted with thin emerald border)
 * 5. Asymmetric bento row: Online/Friends square | Weekly Ladder & form card
 * 6. Slim 9 PM Sprint task/drop card
 * 7. Home-matched 68px (+5px ledge) tactile "Play Match" keycap CTA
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

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [profile] = useState(() => loadProfileState());
  const [reminded, setReminded] = useState(() => loadSprintReminderEnabled());
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [lbOpen, setLbOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [ctaPress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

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

  // Build real 7-day rolling strip ending on today
  const weekDays = useMemo(() => {
    const base = new Date();
    const out: { key: string; label: string; num: number; dots: number; isToday: boolean }[] = [];
    const activityPattern = [2, 1, 2, 0, 1, 2, 3]; // older -> today
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      out.push({
        key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,
        label: DAY_LABELS[d.getDay()],
        num: d.getDate(),
        dots: activityPattern[6 - i],
        isToday: i === 0,
      });
    }
    return out;
  }, []);

  // Next rival just ahead of liveRp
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

  const emerald = isDark ? RANK_EMERALD_DARK : RANK_EMERALD_LIGHT;
  const emeraldTint = isDark
    ? 'rgba(91, 181, 139, 0.1)'
    : 'rgba(45, 110, 82, 0.08)';
  const emeraldBorder = isDark
    ? 'rgba(91, 181, 139, 0.34)'
    : 'rgba(45, 110, 82, 0.28)';

  const surface = isDark
    ? 'rgba(20, 20, 24, 0.84)'
    : 'rgba(250, 248, 244, 0.92)';
  const border = isDark ? 'rgba(255,255,255,0.075)' : 'rgba(30,27,24,0.09)';
  const divider = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(30,27,24,0.08)';

  // Exact Home Start Practice 68px (+5px ledge) parchment keycap
  const ctaBg = isDark ? '#EFECE6' : '#1E1B18';
  const ctaLedge = isDark ? '#B7AEA0' : '#090807';
  const ctaBorder = isDark ? '#E2DBD0' : '#2D2926';
  const ctaInk = isDark ? '#141215' : '#FAF8F4';
  const ctaMuted = isDark ? '#6C655D' : '#A8A29E';

  const avatarBox = isCompact ? 72 : 84;
  const ringR = (avatarBox - 3) / 2;
  const deltaPos = todayDelta >= 0;
  const deltaStr = `${deltaPos ? '+' : '−'}${Math.abs(todayDelta)} today`;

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
            paddingTop: Math.max(insets.top, 12) + 4,
            paddingBottom: 14,
          },
        ]}
      >
        {/* 1. Top Utility Bar (mirrors reference icons + RP pill) */}
        <View style={styles.topBar}>
          <View style={styles.topLeftIcons}>
            <TouchableOpacity
              onPress={() => {
                hapticLight();
                setHistoryOpen(true);
              }}
              activeOpacity={0.75}
              style={[
                styles.iconCircle,
                { backgroundColor: surface, borderColor: border },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Match history"
            >
              <History size={16} color={theme.textPrimary} strokeWidth={2.1} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                const next = !reminded;
                setReminded(next);
                saveSprintReminderEnabled(next);
                hapticSuccess();
              }}
              activeOpacity={0.75}
              style={[
                styles.iconCircle,
                {
                  backgroundColor: reminded ? emeraldTint : surface,
                  borderColor: reminded ? emeraldBorder : border,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Toggle 9 PM Sprint reminder"
            >
              <Bell
                size={15.5}
                color={reminded ? emerald : theme.textPrimary}
                strokeWidth={2.1}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => {
              hapticLight();
              setLbOpen(true);
            }}
            activeOpacity={0.78}
            style={[
              styles.rpPill,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <Shield size={13.5} color={emerald} strokeWidth={2.3} />
            <Text style={[styles.rpPillVal, { color: theme.textPrimary }]}>
              {liveRp.toLocaleString('en-US')}
            </Text>
            <View
              style={[
                styles.rpRankBadge,
                { backgroundColor: emerald },
              ]}
            >
              <Text style={styles.rpRankBadgeText}>{`#${leagueRank}`}</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* 2. Centered Dashed-Ring Avatar & Identity */}
        <View style={styles.heroCenter}>
          <View
            style={[
              styles.avatarFrame,
              { width: avatarBox, height: avatarBox },
            ]}
          >
            <Svg
              width={avatarBox}
              height={avatarBox}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            >
              <Circle
                cx={avatarBox / 2}
                cy={avatarBox / 2}
                r={ringR}
                fill={isDark ? '#17171D' : '#F2EDE6'}
                stroke={emerald}
                strokeWidth={1.6}
                strokeDasharray="6 4"
                strokeOpacity={0.8}
              />
            </Svg>
            <CharacterMascot size={avatarBox - 12} rankTier={rankTier} />
          </View>

          <Text
            style={[
              styles.playerName,
              isCompact && styles.playerNameCompact,
              { color: theme.textPrimary },
            ]}
            numberOfLines={1}
          >
            {profile.displayName}
          </Text>
          <Text style={[styles.playerHandle, { color: theme.textMuted }]}>
            {`${profile.handle} · ${tierLabel} · ${deltaStr}`}
          </Text>
        </View>

        {/* 3. Inline 3-Stat Hairline Row (Win Rate | League | Streak) */}
        <View style={styles.statsBar}>
          <View style={styles.statCol}>
            <View style={styles.statValRow}>
              <View style={[styles.statMiniDot, { backgroundColor: emerald }]} />
              <Text style={[styles.statNum, { color: theme.textPrimary }]}>
                68%
              </Text>
            </View>
            <Text style={[styles.statLbl, { color: theme.textMuted }]}>
              Win / Lose
            </Text>
          </View>

          <View style={[styles.statRule, { backgroundColor: divider }]} />

          <View style={styles.statCol}>
            <View style={styles.statValRow}>
              <Shield size={13} color={emerald} strokeWidth={2.3} />
              <Text style={[styles.statNum, { color: theme.textPrimary }]}>
                {`#${leagueRank}`}
              </Text>
            </View>
            <Text style={[styles.statLbl, { color: theme.textMuted }]}>
              League
            </Text>
          </View>

          <View style={[styles.statRule, { backgroundColor: divider }]} />

          <View style={styles.statCol}>
            <View style={styles.statValRow}>
              <Flame size={13} color={emerald} strokeWidth={2.2} />
              <Text style={[styles.statNum, { color: theme.textPrimary }]}>
                4W
              </Text>
            </View>
            <Text style={[styles.statLbl, { color: theme.textMuted }]}>
              Streak
            </Text>
          </View>
        </View>

        {/* 4. 7-Day Activity Strip (Today ringed in thin emerald) */}
        <View style={styles.weekRow}>
          {weekDays.map((day) => (
            <View
              key={day.key}
              style={[
                styles.dayPill,
                isCompact && styles.dayPillCompact,
                {
                  backgroundColor: day.isToday ? surface : 'transparent',
                  borderColor: day.isToday ? emeraldBorder : 'transparent',
                },
              ]}
            >
              <View style={styles.dayDots}>
                {day.dots === 0 ? (
                  <View
                    style={[
                      styles.dayDot,
                      {
                        backgroundColor: isDark
                          ? 'rgba(255,255,255,0.14)'
                          : 'rgba(30,27,24,0.14)',
                      },
                    ]}
                  />
                ) : (
                  Array.from({ length: day.dots }, (_, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.dayDot,
                        {
                          backgroundColor: day.isToday
                            ? emerald
                            : isDark
                              ? 'rgba(247,245,242,0.55)'
                              : 'rgba(30,27,24,0.4)',
                        },
                      ]}
                    />
                  ))
                )}
              </View>
              <Text
                style={[
                  styles.dayLabel,
                  { color: day.isToday ? theme.textPrimary : theme.textMuted },
                ]}
              >
                {day.label}
              </Text>
              <Text
                style={[
                  styles.dayNum,
                  { color: day.isToday ? theme.textPrimary : theme.textSecondary },
                ]}
              >
                {day.num}
              </Text>
            </View>
          ))}
        </View>

        {/* 5. Asymmetric Bento Row: Online / Room Square | Weekly Ladder Card */}
        <View style={[styles.bentoRow, isCompact && styles.bentoRowCompact]}>
          {/* Left narrow card: Live Study Room / Friends online */}
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => {
              hapticLight();
              onEnterStudyRoom();
            }}
            style={[
              styles.bentoNarrow,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <View style={styles.avatarCluster}>
              {[
                { ch: 'A', bg: isDark ? '#2C3833' : '#DCE9E2' },
                { ch: 'M', bg: isDark ? '#322D2D' : '#E8DFDA' },
                { ch: 'R', bg: isDark ? '#2B2B33' : '#E1E1E8' },
              ].map((p, idx) => (
                <View
                  key={p.ch}
                  style={[
                    styles.miniPeer,
                    {
                      backgroundColor: p.bg,
                      borderColor: isDark ? '#141418' : '#FAF8F4',
                      marginLeft: idx === 0 ? 0 : -10,
                    },
                  ]}
                >
                  <Text style={[styles.miniPeerText, { color: theme.textPrimary }]}>
                    {p.ch}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.narrowCopy}>
              <Text style={[styles.bentoTitle, { color: theme.textPrimary }]}>
                Arena
              </Text>
              <Text style={[styles.onlineSub, { color: emerald }]}>
                {`${onlineCount} online`}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Right wide card: Compact Weekly Ladder + Form Dots + Minimal Trophy */}
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => {
              hapticLight();
              setLbOpen(true);
            }}
            style={[
              styles.bentoWide,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <View style={styles.wideLeft}>
              <View>
                <Text style={[styles.bentoTitle, { color: theme.textPrimary }]}>
                  {`#1 ${leader.name.split(' ')[0]}`}
                </Text>
                <Text
                  style={[styles.wideSub, { color: theme.textSecondary }]}
                  numberOfLines={2}
                >
                  {nextRival
                    ? `${leader.rp.toLocaleString('en-US')} RP · +${nextRival.gap} to ${nextRival.name}`
                    : `${leader.rp.toLocaleString('en-US')} RP · Top spot`}
                </Text>
              </View>

              {/* Reference-style minimal form dots + check */}
              <View style={styles.formDotsRow}>
                {formList.map((m) =>
                  m.outcome === 'W' ? (
                    <View
                      key={m.id}
                      style={[styles.formCheckDot, { backgroundColor: emerald }]}
                    >
                      <Check size={8} color="#0D1210" strokeWidth={3.2} />
                    </View>
                  ) : (
                    <View
                      key={m.id}
                      style={[
                        styles.formIdleDot,
                        {
                          backgroundColor: isDark
                            ? 'rgba(255,255,255,0.16)'
                            : 'rgba(30,27,24,0.18)',
                        },
                      ]}
                    />
                  )
                )}
              </View>
            </View>

            {/* Subtle grounded Trophy accent (5-10% green restraint) */}
            <View
              style={[
                styles.trophyBadge,
                { backgroundColor: emeraldTint, borderColor: emeraldBorder },
              ]}
            >
              <Trophy size={26} color={emerald} strokeWidth={1.8} />
            </View>
          </TouchableOpacity>
        </View>

        {/* 6. Slim Full-Width 9 PM Sprint Banner (mirrors reference task card) */}
        <TouchableOpacity
          activeOpacity={0.78}
          onPress={handleSprintAction}
          style={[
            styles.sprintCard,
            isCompact && styles.sprintCardCompact,
            {
              backgroundColor:
                sprintClock.windowState === 'live' ? emeraldTint : surface,
              borderColor:
                sprintClock.windowState === 'live' ? emeraldBorder : border,
            },
          ]}
        >
          <View
            style={[
              styles.sprintIconBox,
              { backgroundColor: emeraldTint, borderColor: emeraldBorder },
            ]}
          >
            <Clock size={18} color={emerald} strokeWidth={2.2} />
          </View>

          <View style={styles.sprintCopy}>
            <Text style={[styles.sprintTitle, { color: theme.textPrimary }]}>
              9 PM Sprint
            </Text>
            <Text style={[styles.sprintSub, { color: theme.textMuted }]}>
              {`K=36 nightly drop · ${resetLabel}`}
            </Text>
          </View>

          <View style={styles.sprintRight}>
            <Text
              style={[
                styles.sprintClock,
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
            <Text style={[styles.sprintAction, { color: emerald }]}>
              {sprintClock.windowState === 'live'
                ? 'Enter'
                : sprintClock.windowState === 'results'
                  ? 'Results'
                  : reminded
                    ? 'Reminded'
                    : 'Remind'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* 7. Bottom Tactile "Play Match" CTA — EXACT Home 68px + 5px Ledge */}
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
    justifyContent: 'space-between',
    gap: 10,
  },
  innerCompact: {
    gap: 7,
  },

  /* 1. Top Utility Bar */
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topLeftIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rpPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingLeft: 11,
    paddingRight: 4,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  rpPillVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  rpRankBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  rpRankBadgeText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    color: '#0D1210',
    fontVariant: ['tabular-nums'],
  },

  /* 2. Centered Dashed-Ring Avatar & Identity */
  heroCenter: {
    alignItems: 'center',
    gap: 3,
  },
  avatarFrame: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  playerName: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 23,
    letterSpacing: -0.6,
  },
  playerNameCompact: {
    fontSize: 20,
  },
  playerHandle: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },

  /* 3. Inline 3-Stat Hairline Row */
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statMiniDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
  },
  statRule: {
    width: StyleSheet.hairlineWidth,
    height: 26,
  },

  /* 4. 7-Day Activity Strip */
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  dayPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  dayPillCompact: {
    paddingVertical: 6,
    gap: 3,
  },
  dayDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
    height: 6,
  },
  dayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  dayLabel: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
  },
  dayNum: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },

  /* 5. Asymmetric Bento Row */
  bentoRow: {
    flex: 1,
    minHeight: 114,
    maxHeight: 144,
    flexDirection: 'row',
    gap: 10,
  },
  bentoRowCompact: {
    minHeight: 100,
    maxHeight: 122,
  },
  bentoNarrow: {
    flex: 0.37,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    gap: 10,
  },
  avatarCluster: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  miniPeer: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniPeerText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
  },
  narrowCopy: {
    alignItems: 'center',
    gap: 1,
  },
  bentoTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15,
    letterSpacing: -0.3,
  },
  onlineSub: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  bentoWide: {
    flex: 0.63,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  wideLeft: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'space-between',
  },
  wideSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  formDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  formCheckDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formIdleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  trophyBadge: {
    width: 54,
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* 6. Slim 9 PM Sprint Banner */
  sprintCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 11,
  },
  sprintCardCompact: {
    paddingVertical: 9,
  },
  sprintIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sprintCopy: {
    flex: 1,
    gap: 1,
  },
  sprintTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14.5,
    letterSpacing: -0.2,
  },
  sprintSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  sprintRight: {
    alignItems: 'flex-end',
    gap: 1,
  },
  sprintClock: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  sprintAction: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
  },

  /* 7. Exact Home Start Practice Keycap CTA (68px face + 5px ledge) */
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
