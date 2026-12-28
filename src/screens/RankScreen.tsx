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
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { ArrowRight, ChevronRight } from 'lucide-react-native';
import { CharacterMascot } from '../components/CharacterMascot';
import {
  getSprintClockState,
  getSundayResetLabel,
  getTierBadgeLabel,
  getWeeklyLeagueRank,
  STUDY_ROOM_ONLINE_COUNT,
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

interface RankScreenProps {
  theme: ThemePalette;
  liveRp: number;
  todayDelta: number;
  onStartDuel: () => void;
  onStartGroupFight: (roomCode?: string) => void;
  onEnterSprint: () => void;
  onEnterStudyRoom: () => void;
}

function getRankColor(rank: number, isDark: boolean): string {
  if (rank === 1) return '#D9A441';
  if (rank === 2) return isDark ? '#B9C0C8' : '#7E858E';
  return '#C07A55';
}

/**
 * Minimal, single-viewport Ranked Lobby mirroring Home's effortless purity:
 * - Top bar: "RANK" title + tappable "Weekly · #rank" pill
 * - Center Hero: Floating Knight on matte spotlight + giant tabular RP + tier + reset
 * - Bottom: Compact Top-3 League preview strip + live pulse line + ONE bold cream
 *   "Enter Arena →" capsule that opens RankLobbySheet (9 PM Sprint, 1v1 Duel,
 *   Group Fight, Study Room #142).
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
  const isDark = theme.isDark;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const spotId = `rk-hero-spot-${uid}`;
  const ctaGradId = `rk-cta-g-${uid}`;

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [reminded, setReminded] = useState(() => loadSprintReminderEnabled());
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [lbOpen, setLbOpen] = useState(false);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [mascotFloat] = useState(() => new Animated.Value(0));
  const [emeraldPulse] = useState(() => new Animated.Value(0));
  const [ctaPress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const fLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(mascotFloat, {
          toValue: -6,
          duration: 1900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(mascotFloat, {
          toValue: 0,
          duration: 1900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const pLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(emeraldPulse, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(emeraldPulse, {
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
  }, [emeraldPulse, mascotFloat]);

  const pulseOpacity = emeraldPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 1],
  });

  const ctaTranslateY = ctaPress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });
  const ctaScale = ctaPress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.985],
  });

  const sprintClock = getSprintClockState(nowMs);
  const resetLabel = getSundayResetLabel(nowMs);
  const tierLabel = getTierBadgeLabel(liveRp);
  const leagueRank = getWeeklyLeagueRank(liveRp);
  const top3 = WEEKLY_LEADERBOARD_TOP.slice(0, 3);

  const bg = isDark ? '#0A0A0C' : '#E7DED7';
  const emerald = isDark ? '#4FB380' : '#2E7D4F';
  const crimson = isDark ? '#CC6D62' : '#9E473D';
  const amber = theme.accentWarm;
  const border = isDark ? '#27252E' : '#DCD3C6';

  const deltaPositive = todayDelta >= 0;
  const deltaText = `${deltaPositive ? '+' : '−'}${Math.abs(todayDelta)} today`;

  const mascotSize = screenHeight < 700 ? 128 : screenHeight < 780 ? 148 : 162;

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

  const liveLineText =
    sprintClock.windowState === 'live'
      ? `9 PM Sprint LIVE · ${STUDY_ROOM_ONLINE_COUNT} studying`
      : `Sprint in ${sprintClock.countdown} · ${STUDY_ROOM_ONLINE_COUNT} studying`;

  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      <Image
        source={RUG_TEXTURE}
        resizeMode="cover"
        style={[StyleSheet.absoluteFill, { opacity: isDark ? 0.03 : 0.018 }]}
        pointerEvents="none"
      />

      <View
        style={[
          styles.inner,
          {
            paddingTop: Math.max(insets.top, 16) + 8,
            paddingBottom: Math.max(insets.bottom, 12) + 96,
          },
        ]}
      >
        {/* 1. Minimal Top Bar */}
        <View style={styles.topRow}>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
            RANK
          </Text>

          <TouchableOpacity
            onPress={() => {
              hapticLight();
              setLbOpen(true);
            }}
            activeOpacity={0.75}
            style={[
              styles.weeklyPill,
              {
                backgroundColor: isDark ? '#151419' : '#FAF8F4',
                borderColor: border,
              },
            ]}
          >
            <View style={[styles.weeklyDot, { backgroundColor: amber }]} />
            <Text style={[styles.weeklyText, { color: theme.textPrimary }]}>
              {`Weekly · #${leagueRank}`}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 2. Pure Centered Ranked Hero (Knight + Giant RP) */}
        <View style={styles.heroCenter}>
          <View style={styles.mascotStage}>
            <Svg
              width={260}
              height={210}
              viewBox="0 0 260 210"
              style={styles.heroGlowSvg}
              pointerEvents="none"
            >
              <Defs>
                <RadialGradient id={spotId} cx="50%" cy="54%" rx="48%" ry="46%">
                  <Stop
                    offset="0%"
                    stopColor={isDark ? '#F4F0E8' : '#1E1B18'}
                    stopOpacity={isDark ? '0.09' : '0.055'}
                  />
                  <Stop
                    offset="100%"
                    stopColor={isDark ? '#F4F0E8' : '#1E1B18'}
                    stopOpacity="0"
                  />
                </RadialGradient>
              </Defs>
              <Rect
                x="0"
                y="0"
                width="260"
                height="210"
                fill={`url(#${spotId})`}
              />
              {/* Quiet minimalist halo ring behind the Knight */}
              <Circle
                cx="130"
                cy="104"
                r="82"
                fill="none"
                stroke={isDark ? 'rgba(244,240,232,0.08)' : 'rgba(30,27,24,0.08)'}
                strokeWidth="1"
              />
              <Ellipse
                cx="130"
                cy="176"
                rx="46"
                ry="8"
                fill={isDark ? '#030305' : '#C2B7AA'}
                fillOpacity={isDark ? 0.72 : 0.44}
              />
            </Svg>

            <Animated.View style={{ transform: [{ translateY: mascotFloat }] }}>
              <CharacterMascot size={mascotSize} />
            </Animated.View>
          </View>

          <Text style={[styles.tierLabel, { color: theme.textSecondary }]}>
            {`${tierLabel}  ·  #${leagueRank} IN LEAGUE`}
          </Text>

          <View style={styles.rpRow}>
            <Text style={[styles.rpValue, { color: theme.textPrimary }]}>
              {liveRp.toLocaleString('en-US')}
            </Text>
            <Text style={[styles.rpUnit, { color: theme.textMuted }]}>RP</Text>
          </View>

          <Text style={[styles.metaLine, { color: theme.textMuted }]}>
            <Text style={{ color: deltaPositive ? emerald : crimson }}>
              {deltaText}
            </Text>
            {'  ·  '}
            {resetLabel}
          </Text>
        </View>

        {/* 3. Bottom Group: Slim Top-3 Strip + Live Pulse + Signature Play Capsule */}
        <View style={styles.bottomGroup}>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => {
              hapticLight();
              setLbOpen(true);
            }}
            style={[
              styles.leagueStrip,
              {
                backgroundColor: isDark ? '#131217' : '#FAF8F4',
                borderColor: border,
              },
            ]}
          >
            <View style={styles.podiumChips}>
              {top3.map((entry, idx) => (
                <React.Fragment key={entry.handle}>
                  <View style={styles.podiumChip}>
                    <Text
                      style={[
                        styles.podiumRank,
                        { color: getRankColor(entry.rank, isDark) },
                      ]}
                    >
                      {`#${entry.rank}`}
                    </Text>
                    <Text
                      style={[styles.podiumName, { color: theme.textPrimary }]}
                      numberOfLines={1}
                    >
                      {entry.name.split(' ')[0]}
                    </Text>
                    <Text style={[styles.podiumRp, { color: theme.textMuted }]}>
                      {entry.rp}
                    </Text>
                  </View>
                  {idx < 2 ? (
                    <View
                      style={[styles.chipSep, { backgroundColor: border }]}
                    />
                  ) : null}
                </React.Fragment>
              ))}
            </View>
            <ChevronRight size={14} color={theme.textMuted} strokeWidth={2.2} />
          </TouchableOpacity>

          {/* Quiet live presence line */}
          <View style={styles.liveLine}>
            <Animated.View
              style={[
                styles.liveDot,
                {
                  backgroundColor:
                    sprintClock.windowState === 'live' ? crimson : emerald,
                  opacity: pulseOpacity,
                },
              ]}
            />
            <Text style={[styles.liveText, { color: theme.textSecondary }]}>
              {liveLineText}
            </Text>
          </View>

          {/* Signature Single Cream Capsule CTA (opens RankLobbySheet popup!) */}
          <View
            style={[
              styles.ctaWell,
              { backgroundColor: isDark ? '#AFA494' : '#090807' },
            ]}
          >
            <Animated.View
              style={{
                transform: [{ translateY: ctaTranslateY }, { scale: ctaScale }],
              }}
            >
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
                  styles.ctaFace,
                  {
                    borderColor: isDark ? '#E2DACD' : '#332E2B',
                    borderTopColor: isDark ? '#FFFFFF' : '#4E4743',
                  },
                ]}
              >
                <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
                  <Defs>
                    <LinearGradient id={ctaGradId} x1="0" y1="0" x2="0" y2="1">
                      <Stop
                        offset="0%"
                        stopColor={isDark ? '#F7F3EB' : '#292522'}
                        stopOpacity="1"
                      />
                      <Stop
                        offset="100%"
                        stopColor={isDark ? '#EBE4D8' : '#161412'}
                        stopOpacity="1"
                      />
                    </LinearGradient>
                  </Defs>
                  <Rect
                    x="0"
                    y="0"
                    width="100%"
                    height="100%"
                    fill={`url(#${ctaGradId})`}
                  />
                </Svg>

                <View style={styles.ctaContent}>
                  <View>
                    <Text
                      style={[
                        styles.ctaTitle,
                        { color: isDark ? '#141215' : '#FAF8F4' },
                      ]}
                    >
                      Enter Arena
                    </Text>
                    <Text
                      style={[
                        styles.ctaSub,
                        { color: isDark ? '#665D53' : '#A8A29E' },
                      ]}
                    >
                      1v1 · Group Fight · 9 PM Sprint · Room
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.ctaArrowCircle,
                      {
                        backgroundColor: isDark ? '#181619' : '#FAF8F4',
                      },
                    ]}
                  >
                    <ArrowRight
                      size={18}
                      color={isDark ? '#FAF8F4' : '#141215'}
                      strokeWidth={2.4}
                    />
                  </View>
                </View>
              </Pressable>
            </Animated.View>
          </View>
        </View>
      </View>

      {/* Bottom-Sheet Ranked Popup (exact sibling of Home's GameLobbySheet!) */}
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
  inner: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  topRow: {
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
  weeklyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  weeklyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  weeklyText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },

  /* Centered Knight + Giant RP Hero */
  heroCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  mascotStage: {
    width: 260,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  heroGlowSvg: {
    position: 'absolute',
  },
  tierLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.5,
    marginTop: 6,
  },
  rpRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 7,
    marginTop: 2,
  },
  rpValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 54,
    lineHeight: 60,
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  rpUnit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
    letterSpacing: 1.2,
  },
  metaLine: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },

  /* Bottom Action Group */
  bottomGroup: {
    gap: 12,
  },
  leagueStrip: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  podiumChips: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  podiumChip: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
    paddingHorizontal: 4,
  },
  podiumRank: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  podiumName: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  podiumRp: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  chipSep: {
    width: 1,
    height: 28,
  },
  liveLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  liveDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.25,
  },
  liveText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  ctaWell: {
    borderRadius: 24,
    paddingBottom: 5.5,
  },
  ctaFace: {
    borderRadius: 23,
    borderWidth: 1,
    borderTopWidth: 1.5,
    overflow: 'hidden',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  ctaContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  ctaTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    letterSpacing: -0.4,
    lineHeight: 22,
  },
  ctaSub: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    marginTop: 2,
  },
  ctaArrowCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
