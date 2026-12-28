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
  getDivisionProgress,
  getSprintClockState,
  getSundayResetLabel,
  getTierBadgeLabel,
  getWeeklyLeagueRank,
  RECENT_RANK_MATCHES,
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
const LOSS_CRIMSON = '#C86D63';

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
 * Balanced, cardless, non-scrolling Rank screen on matte obsidian:
 * - Centered Hero division progress bar + Knight mascot
 * - Centered 3-column stats strip with crisp thin highlight bars
 * - Open Last 5 Matches form strip (thin 2px W/L bars, zero boxes)
 * - Open Weekly Leaderboard with centered rank column and a thin left accent
 *   bar highlighting the pinned user row
 * - Full-width thumb-zone Play Match button opening RankLobbySheet popup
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
  const spotId = `rk-b-spot-${uid}`;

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
  const divProgress = getDivisionProgress(liveRp);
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
  const trackBg = isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(30, 27, 24, 0.1)';

  const deltaPos = todayDelta >= 0;
  const deltaStr = `${deltaPos ? '+' : '−'}${Math.abs(todayDelta)} today`;
  const promoProgress = Math.max(0.16, Math.min(1, (100 - leagueRank) / 90));
  const mascotSize = isCompact ? 108 : 128;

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
            paddingBottom: Math.max(insets.bottom, 12) + 86,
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

        {/* 2. Open Hero (Tier + Giant RP + Division Thin Bar + Knight) */}
        <View style={[styles.heroBlock, isCompact && styles.heroBlockCompact]}>
          <View style={styles.heroRow}>
            <Svg
              width={180}
              height={160}
              viewBox="0 0 180 160"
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
              <Rect x="0" y="0" width="180" height="160" fill={`url(#${spotId})`} />
              <Ellipse
                cx="108"
                cy="142"
                rx="38"
                ry="6.5"
                fill={isDark ? '#040406' : '#C8C1B8'}
                fillOpacity={isDark ? 0.62 : 0.36}
              />
            </Svg>

            <View style={styles.heroLeft}>
              <Text style={[styles.onlineText, { color: theme.textMuted }]}>
                {`${onlineCount} online · S04`}
              </Text>

              <Text style={[styles.tierLabel, { color: accent }]}>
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
                  { color: deltaPos ? accent : LOSS_CRIMSON },
                ]}
              >
                {deltaStr}
              </Text>
            </View>

            <View style={styles.heroRight} pointerEvents="none">
              <Animated.View style={{ transform: [{ translateY: mascotFloat }] }}>
                <CharacterMascot size={mascotSize} />
              </Animated.View>
            </View>
          </View>

          {/* Thin Division Progress Highlight Bar */}
          <View style={styles.divTrackWrap}>
            <View style={styles.divLabelRow}>
              <Text style={[styles.divLabel, { color: accent }]}>
                {divProgress.currentLabel}
              </Text>
              <Text style={[styles.divRemaining, { color: theme.textMuted }]}>
                {divProgress.nextLabel === 'PEAK'
                  ? 'Peak division reached'
                  : `${divProgress.remaining} RP to ${divProgress.nextLabel}`}
              </Text>
            </View>
            <View style={[styles.divTrack, { backgroundColor: trackBg }]}>
              <View
                style={[
                  styles.thinFill,
                  {
                    width: `${Math.round(divProgress.progress * 100)}%`,
                    backgroundColor: accent,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        <View style={[styles.rule, { backgroundColor: hairline }]} />

        {/* 3. Centered 3-Column Stats Strip with thin highlight bars */}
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
            <View style={[styles.statHighlightBar, { backgroundColor: accent }]} />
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
            <View
              style={[
                styles.statHighlightBar,
                { backgroundColor: hairline },
              ]}
            />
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
            <View
              style={[
                styles.statHighlightBar,
                { backgroundColor: hairline },
              ]}
            />
          </View>
        </View>

        <View style={[styles.rule, { backgroundColor: hairline }]} />

        {/* 4. Recent Form Strip (Last 5 Matches — open, thin 2px W/L highlight bars) */}
        <View style={styles.formSection}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
              LAST 5 MATCHES
            </Text>
            <Text style={[styles.formSummary, { color: accent }]}>
              4W · 1L
            </Text>
          </View>

          <View style={styles.formRow}>
            {RECENT_RANK_MATCHES.map((m) => {
              const isWin = m.result === 'W';
              const tone = isWin ? accent : LOSS_CRIMSON;
              return (
                <View key={m.id} style={styles.formItem}>
                  <View style={[styles.formBar, { backgroundColor: tone }]} />
                  <Text style={[styles.formResult, { color: tone }]}>
                    {m.result}
                  </Text>
                  <Text style={[styles.formDelta, { color: theme.textPrimary }]}>
                    {m.delta > 0 ? `+${m.delta}` : `−${Math.abs(m.delta)}`}
                  </Text>
                  <Text style={[styles.formMode, { color: theme.textMuted }]}>
                    {m.mode}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        <View style={[styles.rule, { backgroundColor: hairline }]} />

        {/* 5. Open Weekly Leaderboard (centered rank column + thin left bar on You) */}
        <View style={styles.lbSection}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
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

          <View style={[styles.lbColHeader, { borderBottomColor: softDivider }]}>
            <Text
              style={[
                styles.lbColLabel,
                styles.colRank,
                { color: theme.textMuted },
              ]}
            >
              #
            </Text>
            <Text
              style={[
                styles.lbColLabel,
                styles.colPlayer,
                { color: theme.textMuted },
              ]}
            >
              PLAYER
            </Text>
            <Text
              style={[
                styles.lbColLabel,
                styles.colRp,
                { color: theme.textMuted },
              ]}
            >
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

          {/* Pinned You Row — thin vertical highlight bar + whisper-soft tint */}
          <View
            style={[
              styles.lbYouStrip,
              {
                backgroundColor: isDark
                  ? 'rgba(61, 166, 122, 0.06)'
                  : 'rgba(42, 122, 88, 0.06)',
                borderLeftColor: accent,
                borderTopColor: softDivider,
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
              <View style={[styles.thinTrack, { backgroundColor: trackBg }]}>
                <View
                  style={[
                    styles.thinFill,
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

        {/* 6. Thumb-Zone Bottom CTA (easy reach + sprint countdown) */}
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

          <Text style={[styles.footerNote, { color: theme.textMuted }]}>
            Only 1v1, Group Fights & 9 PM Sprint affect your RP
          </Text>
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
  heroBlock: {
    gap: 10,
  },
  heroBlockCompact: {
    gap: 6,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    minHeight: 132,
  },
  heroSpot: {
    position: 'absolute',
    top: -10,
    right: -12,
  },
  heroLeft: {
    flex: 1,
    gap: 2,
    zIndex: 2,
  },
  onlineText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    marginBottom: 4,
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
    fontSize: 44,
    lineHeight: 48,
    letterSpacing: -1.6,
    fontVariant: ['tabular-nums'],
  },
  rpNumCompact: {
    fontSize: 38,
    lineHeight: 42,
  },
  rpUnit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
    letterSpacing: 0.9,
  },
  deltaText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  heroRight: {
    width: 122,
    alignItems: 'center',
    justifyContent: 'flex-end',
    zIndex: 2,
  },
  divTrackWrap: {
    gap: 5,
  },
  divLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  divLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.1,
  },
  divRemaining: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  divTrack: {
    width: '100%',
    height: 2.5,
    borderRadius: 1.5,
    overflow: 'hidden',
  },
  thinTrack: {
    flex: 1,
    height: 2.5,
    borderRadius: 1.5,
    overflow: 'hidden',
  },
  thinFill: {
    height: '100%',
    borderRadius: 1.5,
  },

  /* Hairline dividers */
  rule: {
    height: StyleSheet.hairlineWidth,
  },

  /* Centered 3-Column Stats with thin bottom highlight bar */
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
  },
  statVRule: {
    width: StyleSheet.hairlineWidth,
    height: 46,
  },
  statLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.2,
    textAlign: 'center',
  },
  statValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  statSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
    textAlign: 'center',
  },
  statHighlightBar: {
    width: 22,
    height: 2,
    borderRadius: 1,
    marginTop: 4,
  },

  /* Last 5 Matches Form Strip */
  formSection: {
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.4,
  },
  formSummary: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  formRow: {
    flexDirection: 'row',
    gap: 10,
  },
  formItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  formBar: {
    width: '100%',
    height: 2.5,
    borderRadius: 1.5,
    marginBottom: 4,
  },
  formResult: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11.5,
    letterSpacing: 0.4,
  },
  formDelta: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  formMode: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 9.5,
  },

  /* Open Leaderboard */
  lbSection: {
    gap: 2,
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
    paddingVertical: 5,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  lbColLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.1,
  },
  colRank: {
    width: 40,
    textAlign: 'center',
  },
  colPlayer: {
    flex: 1,
    paddingHorizontal: 6,
  },
  colRp: {
    width: 60,
    textAlign: 'right',
  },
  lbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  lbRowCompact: {
    paddingVertical: 6,
  },
  lbRank: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  lbName: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
  },
  lbMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10,
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  lbRp: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  lbYouStrip: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
    paddingVertical: 9,
    borderLeftWidth: 2.5,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 7,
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
  progressLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },

  /* Bottom Thumb-Zone CTA */
  bottomDock: {
    gap: 8,
    alignItems: 'stretch',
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
    paddingVertical: 13,
    borderRadius: 14,
  },
  playBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14.5,
    letterSpacing: 0.2,
  },
  footerNote: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
    textAlign: 'center',
  },
});
