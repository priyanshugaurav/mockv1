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
  Target,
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
 * Single-viewport Online Arena Rank lobby matching Home's rugged dark theme
 * with restrained (~5-10%) sage-emerald accents:
 * 1. Top bar: Rank + live online count | History + Weekly rank pill
 * 2. Open-canvas Player Spotlight: Floating Knight over soft radar ring,
 *    big RP readout, division pips, recent W/L form strip, and Next Rival tag
 * 3. Compact 4-stat Player Telemetry bar (Win Rate | Streak | Peak | Avg Pace)
 * 4. Slim nightly 9 PM Sprint countdown strip (toggle Remind / Enter / Results)
 * 5. Weekly Ladder card (Top 3 avatars + online dots + pinned You row)
 * 6. Tactile warm parchment "Play Match" keycap CTA anchored at bottom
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
  const top3 = WEEKLY_LEADERBOARD_TOP.slice(0, 3);

  // Real derived rival directly ahead of user's RP on the leaderboard
  const nextRival = useMemo(() => {
    const ahead = [...WEEKLY_LEADERBOARD_TOP]
      .reverse()
      .find((entry) => entry.rp > liveRp);
    if (!ahead) return null;
    return {
      name: ahead.name.split(' ')[0],
      rp: ahead.rp,
      gap: ahead.rp - liveRp,
      rank: ahead.rank,
    };
  }, [liveRp]);

  // Real recent 5 match form (oldest -> newest)
  const formList = useMemo(
    () => MATCH_HISTORY_SEED.slice(0, 5).reverse(),
    []
  );

  // Division progress pips (5 pips per 100 RP sub-band)
  const pipCount = 5;
  const subBandRp = ((liveRp - 1350) % 100 + 100) % 100;
  const filledPips = Math.max(1, Math.min(pipCount, Math.round((subBandRp / 100) * pipCount)));
  const nextDivisionRp = liveRp >= 1650 ? 1800 : Math.ceil((liveRp + 1) / 50) * 50;
  const rpToNext = Math.max(0, nextDivisionRp - liveRp);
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

  // Home-matched tactile parchment CTA (keeps Rank ~5-10% green overall!)
  const ctaBg = isDark ? '#EFECE6' : '#1E1B18';
  const ctaLedge = isDark ? '#B2A899' : '#090807';
  const ctaBorder = isDark ? '#E0D9CE' : '#2D2926';
  const ctaInk = isDark ? '#141215' : '#FAF8F4';
  const ctaMuted = isDark ? '#665F57' : '#A8A29E';

  const deltaPos = todayDelta >= 0;
  const deltaStr = `${deltaPos ? '+' : '−'}${Math.abs(todayDelta)} today`;
  const knightSize = isCompact ? 104 : screenHeight >= 820 ? 132 : 118;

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
            paddingBottom: 12,
          },
        ]}
      >
        {/* 1. Header: Rank + live online pulse | History + Weekly Rank */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
              Rank
            </Text>
            <View style={styles.onlineChip}>
              <View style={[styles.liveDot, { backgroundColor: emerald }]} />
              <Text style={[styles.onlineText, { color: theme.textSecondary }]}>
                {`${onlineCount} online`}
              </Text>
            </View>
          </View>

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

        {/* 2. Open-Canvas Online Arena Stage (Knight on rug canvas + Player Readout) */}
        <View style={[styles.arenaStage, isCompact && styles.arenaStageCompact]}>
          <View style={styles.stageRow}>
            {/* Left: Player Rank Identity, Division Pips & Form Strip */}
            <View style={styles.stageLeft}>
              <View style={styles.tierRow}>
                <View style={[styles.tierDot, { backgroundColor: emerald }]} />
                <Text style={[styles.tierKicker, { color: emerald }]}>
                  {`${tierLabel} · S04`}
                </Text>
              </View>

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

              <View style={styles.deltaRow}>
                <Text
                  style={[
                    styles.deltaText,
                    { color: deltaPos ? emerald : crimson },
                  ]}
                >
                  {deltaStr}
                </Text>
                <Text style={[styles.rpNextText, { color: theme.textMuted }]}>
                  {`· ${rpToNext} to next`}
                </Text>
              </View>

              {/* 5 Division Pips */}
              <View style={styles.pipsRow}>
                {Array.from({ length: pipCount }, (_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.pip,
                      {
                        backgroundColor:
                          i < filledPips
                            ? emerald
                            : isDark
                              ? 'rgba(255,255,255,0.1)'
                              : 'rgba(30,27,24,0.12)',
                      },
                    ]}
                  />
                ))}
              </View>

              {/* Recent 5-Match Form (W / L) */}
              <View style={styles.formRow}>
                <Text style={[styles.formLabel, { color: theme.textMuted }]}>
                  FORM
                </Text>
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
            </View>

            {/* Right: Knight standing directly on subtle radar ring & shadow */}
            <View style={styles.stageRight} pointerEvents="none">
              <Svg
                width={144}
                height={144}
                viewBox="0 0 144 144"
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
                <Rect x="0" y="0" width="144" height="144" fill={`url(#${spotId})`} />
                <Circle
                  cx="72"
                  cy="74"
                  r="52"
                  fill="none"
                  stroke={emerald}
                  strokeOpacity={isDark ? 0.16 : 0.14}
                  strokeWidth={1}
                  strokeDasharray="3 5"
                />
                <Ellipse
                  cx="72"
                  cy="121"
                  rx="36"
                  ry="6"
                  fill={isDark ? '#050507' : '#C8C1B8'}
                  fillOpacity={isDark ? 0.6 : 0.38}
                />
              </Svg>
              <Animated.View style={{ transform: [{ translateY: mascotFloat }] }}>
                <CharacterMascot size={knightSize} rankTier={rankTier} />
              </Animated.View>
            </View>
          </View>

          {/* Subtle Live Rival Target Bar */}
          {nextRival ? (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                hapticLight();
                setLbOpen(true);
              }}
              style={[
                styles.rivalChip,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Target size={12.5} color={emerald} strokeWidth={2.2} />
              <Text
                style={[styles.rivalText, { color: theme.textSecondary }]}
                numberOfLines={1}
              >
                {'Next rival: '}
                <Text style={[styles.rivalStrong, { color: theme.textPrimary }]}>
                  {`${nextRival.name} (#${nextRival.rank})`}
                </Text>
                {` · ${nextRival.rp.toLocaleString('en-US')} RP`}
              </Text>
              <Text style={[styles.rivalGap, { color: emerald }]}>
                {`+${nextRival.gap}`}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* 3. Compact 4-Column Player Telemetry Strip */}
        <View
          style={[
            styles.telemetryBar,
            { backgroundColor: surface, borderColor: border },
          ]}
        >
          {[
            { label: 'WIN RATE', val: '68%', sub: '13W · 6L' },
            { label: 'STREAK', val: '4W', sub: '+18 bonus', tint: emerald },
            { label: 'PEAK', val: peakRp.toLocaleString('en-US'), sub: 'S04 high' },
            { label: 'AVG Q', val: '22s', sub: '19 duels' },
          ].map((stat, idx) => (
            <React.Fragment key={stat.label}>
              {idx > 0 ? (
                <View style={[styles.teleDiv, { backgroundColor: divider }]} />
              ) : null}
              <View style={[styles.teleCol, isCompact && styles.teleColCompact]}>
                <Text style={[styles.teleLabel, { color: theme.textMuted }]}>
                  {stat.label}
                </Text>
                <Text
                  style={[styles.teleVal, { color: stat.tint ?? theme.textPrimary }]}
                  numberOfLines={1}
                >
                  {stat.val}
                </Text>
                <Text
                  style={[styles.teleSub, { color: theme.textMuted }]}
                  numberOfLines={1}
                >
                  {stat.sub}
                </Text>
              </View>
            </React.Fragment>
          ))}
        </View>

        {/* 4. Slim Nightly 9 PM Sprint Live Strip */}
        <TouchableOpacity
          activeOpacity={0.78}
          onPress={handleSprintAction}
          style={[
            styles.sprintStrip,
            isCompact && styles.sprintStripCompact,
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
              K=36 · 25 Qs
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

        {/* 5. Weekly Ladder Card (flexes cleanly to fit viewport) */}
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

          <View
            style={[
              styles.ladderCard,
              {
                backgroundColor: surface,
                borderColor: border,
                borderTopColor: topBevel,
              },
            ]}
          >
            <View style={styles.ladderRows}>
              {top3.map((row, idx) => {
                const isOnline = idx !== 1;
                return (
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
                        { color: idx === 0 ? emerald : theme.textMuted },
                      ]}
                    >
                      {`#${row.rank}`}
                    </Text>

                    <View
                      style={[
                        styles.lbAvatar,
                        {
                          backgroundColor: isDark
                            ? 'rgba(255,255,255,0.07)'
                            : 'rgba(30,27,24,0.07)',
                        },
                      ]}
                    >
                      <Text style={[styles.lbAvatarText, { color: theme.textPrimary }]}>
                        {row.name.charAt(0)}
                      </Text>
                      {isOnline ? (
                        <View
                          style={[
                            styles.avatarOnlineDot,
                            {
                              backgroundColor: emerald,
                              borderColor: isDark ? '#151419' : '#FAF8F4',
                            },
                          ]}
                        />
                      ) : null}
                    </View>

                    <View style={styles.lbInfo}>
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

                    <Text style={[styles.lbRp, { color: theme.textPrimary }]}>
                      {row.rp.toLocaleString('en-US')}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Pinned You Row */}
            <View
              style={[
                styles.lbYouRow,
                isCompact && styles.lbYouRowCompact,
                {
                  backgroundColor: isDark
                    ? 'rgba(76, 154, 122, 0.065)'
                    : 'rgba(45, 110, 82, 0.065)',
                  borderTopColor: emeraldBorder,
                },
              ]}
            >
              <Text style={[styles.lbRank, { color: emerald }]}>
                {`#${leagueRank}`}
              </Text>
              <View
                style={[
                  styles.lbAvatar,
                  {
                    backgroundColor: emeraldTint,
                    borderWidth: 1,
                    borderColor: emeraldBorder,
                  },
                ]}
              >
                <Text style={[styles.lbAvatarText, { color: emerald }]}>Y</Text>
              </View>
              <View style={styles.lbInfo}>
                <Text style={[styles.lbName, { color: theme.textPrimary }]}>
                  You
                </Text>
                <Text style={[styles.lbMeta, { color: emerald }]}>
                  {`${tierLabel} · ${deltaStr}`}
                </Text>
              </View>
              <Text style={[styles.lbRp, { color: theme.textPrimary }]}>
                {liveRp.toLocaleString('en-US')}
              </Text>
            </View>
          </View>
        </View>

        {/* 6. Home-Matched Warm Parchment Tactile "Play Match" CTA */}
        <Pressable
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
          <View style={[styles.playWell, { backgroundColor: ctaLedge }]}>
            <Animated.View
              style={[
                styles.playBtn,
                isCompact && styles.playBtnCompact,
                {
                  backgroundColor: ctaBg,
                  borderColor: ctaBorder,
                  transform: [{ translateY: ctaTranslateY }],
                },
              ]}
            >
              <View style={styles.playLeft}>
                <View style={styles.playTitleRow}>
                  <Swords size={16} color={emerald} strokeWidth={2.4} />
                  <Text style={[styles.playBtnText, { color: ctaInk }]}>
                    Play Match
                  </Text>
                </View>
                <Text style={[styles.playSub, { color: ctaMuted }]}>
                  1v1 Duel · Group Fight · 9 PM Sprint
                </Text>
              </View>

              <View
                style={[
                  styles.playArrowCircle,
                  {
                    backgroundColor: isDark
                      ? 'rgba(20, 18, 21, 0.1)'
                      : 'rgba(250, 248, 244, 0.14)',
                  },
                ]}
              >
                <ArrowRight size={17} color={ctaInk} strokeWidth={2.5} />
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
    paddingHorizontal: 16,
    gap: 10,
  },
  innerCompact: {
    gap: 7,
  },

  /* 1. Header */
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 2,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 27,
    letterSpacing: -0.7,
    lineHeight: 31,
  },
  onlineChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  onlineText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  headerPillText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  headerPillMuted: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },

  /* 2. Open-Canvas Online Arena Stage */
  arenaStage: {
    gap: 8,
    paddingHorizontal: 2,
  },
  arenaStageCompact: {
    gap: 6,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 132,
  },
  stageLeft: {
    flex: 1,
    gap: 4,
    paddingRight: 8,
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tierDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 2.75,
  },
  tierKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.35,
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
    letterSpacing: -1.6,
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
  deltaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  deltaText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  rpNextText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  pipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  pip: {
    width: 22,
    height: 4,
    borderRadius: 2,
  },
  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 5,
  },
  formLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9,
    letterSpacing: 1.1,
  },
  formDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  formBadge: {
    width: 19,
    height: 19,
    borderRadius: 5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formLetter: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 9,
  },
  stageRight: {
    width: 134,
    height: 134,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  radarSvg: {
    position: 'absolute',
  },
  rivalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  rivalText: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  rivalStrong: {
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  rivalGap: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },

  /* 3. Compact 4-Column Telemetry Strip */
  telemetryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  teleDiv: {
    width: StyleSheet.hairlineWidth,
    height: 30,
  },
  teleCol: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 2,
    gap: 1.5,
  },
  teleColCompact: {
    paddingVertical: 7,
  },
  teleLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 8.5,
    letterSpacing: 0.9,
  },
  teleVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  teleSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 9.5,
    fontVariant: ['tabular-nums'],
  },

  /* 4. Slim 9 PM Sprint Strip */
  sprintStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 9,
    gap: 8,
  },
  sprintStripCompact: {
    paddingVertical: 7,
  },
  sprintLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 1,
  },
  sprintTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
  },
  sprintMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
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
    paddingHorizontal: 8.5,
    paddingVertical: 4.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  sprintBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
  },

  /* 5. Weekly Ladder Card */
  ladderSection: {
    flex: 1,
    minHeight: 160,
    gap: 6,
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
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    borderTopWidth: 1.5,
    overflow: 'hidden',
  },
  ladderRows: {
    flex: 1,
  },
  lbRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    gap: 10,
    minHeight: 40,
  },
  lbYouRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 10,
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  lbYouRowCompact: {
    paddingVertical: 8,
  },
  lbRank: {
    width: 30,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  lbAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  lbAvatarText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
  },
  avatarOnlineDot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  lbInfo: {
    flex: 1,
    minWidth: 0,
  },
  lbName: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
  },
  lbMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  lbRp: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },

  /* 6. Home-Matched Warm Parchment Play Match Keycap */
  playWell: {
    borderRadius: 19,
    paddingBottom: 4.5,
  },
  playBtn: {
    height: 58,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playBtnCompact: {
    height: 50,
  },
  playLeft: {
    gap: 1.5,
  },
  playTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  playBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17,
    letterSpacing: -0.35,
  },
  playSub: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
  },
  playArrowCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
