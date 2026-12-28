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
import Svg, {
  Circle,
  Defs,
  Ellipse,
  Line,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import {
  ArrowRight,
  ChevronRight,
  Crown,
  Flame,
  Swords,
  Trophy,
} from 'lucide-react-native';
import { CharacterMascot } from '../components/CharacterMascot';
import {
  getSprintClockState,
  getSundayResetLabel,
  getTierBadgeLabel,
  getWeeklyLeagueRank,
  LIVE_ARENA_FEED,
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

/** Faceted emerald crystal gem icon rendered in crisp SVG */
function EmeraldGem({
  size = 18,
  topColor = '#6EE7B7',
  midColor = '#10B981',
  darkColor = '#047857',
}: {
  size?: number;
  topColor?: string;
  midColor?: string;
  darkColor?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Polygon points="12,2 20,8 17,21 7,21 4,8" fill={midColor} />
      <Polygon points="12,2 20,8 12,10 4,8" fill={topColor} fillOpacity="0.9" />
      <Polygon points="12,10 20,8 17,21 12,21" fill={darkColor} fillOpacity="0.65" />
      <Polygon
        points="12,2 20,8 17,21 7,21 4,8"
        fill="none"
        stroke={topColor}
        strokeOpacity="0.7"
        strokeWidth="0.9"
      />
    </Svg>
  );
}

/** Sculpted miniature division shield crest for the top game HUD */
function DivisionCrest({ isDark }: { isDark: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const shieldId = `rk-sh-${uid}`;
  return (
    <Svg width={36} height={40} viewBox="0 0 36 40">
      <Defs>
        <LinearGradient id={shieldId} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor={isDark ? '#34D399' : '#10B981'} />
          <Stop offset="55%" stopColor={isDark ? '#0D5E44' : '#059669'} />
          <Stop offset="100%" stopColor={isDark ? '#072A20' : '#065F46'} />
        </LinearGradient>
      </Defs>
      <Path
        d="M18 2 L33 7.5 V19.5 C33 28.5 26 34.5 18 38 C10 34.5 3 28.5 3 19.5 V7.5 Z"
        fill={`url(#${shieldId})`}
        stroke="#F5B841"
        strokeWidth="1.6"
      />
      <Path
        d="M18 6.5 L28.5 10.5 V19 C28.5 25.5 23.5 30 18 32.8 C12.5 30 7.5 25.5 7.5 19 V10.5 Z"
        fill="rgba(7, 18, 14, 0.35)"
      />
      <Polygon points="18,11 23,16 18,26 13,16" fill="#6EE7B7" />
      <Polygon points="18,11 23,16 18,17.5" fill="#D1FAE5" />
      <Polygon points="18,17.5 23,16 18,26" fill="#059669" />
    </Svg>
  );
}

/** Rich emerald-lit Arena Backdrop artwork with rays & floating faceted shards */
function ArenaBackdropArt({ isDark }: { isDark: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const bgId = `ar-bg-${uid}`;
  const beamId = `ar-bm-${uid}`;
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 360 232"
      preserveAspectRatio="xMidYMid slice"
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    >
      <Defs>
        <LinearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor={isDark ? '#0D261D' : '#11382B'} />
          <Stop offset="55%" stopColor={isDark ? '#0A1612' : '#0B241C'} />
          <Stop offset="100%" stopColor={isDark ? '#090D0C' : '#091B15'} />
        </LinearGradient>
        <RadialGradient id={beamId} cx="72%" cy="54%" rx="48%" ry="56%">
          <Stop offset="0%" stopColor="#34D399" stopOpacity="0.34" />
          <Stop offset="55%" stopColor="#10B981" stopOpacity="0.1" />
          <Stop offset="100%" stopColor="#10B981" stopOpacity="0" />
        </RadialGradient>
      </Defs>

      <Rect x="0" y="0" width="360" height="232" fill={`url(#${bgId})`} />
      <Rect x="0" y="0" width="360" height="232" fill={`url(#${beamId})`} />

      {/* Subtle diagonal forged-metal grid sheen */}
      {[-60, 0, 60, 120, 180, 240, 300].map((x) => (
        <Line
          key={`gd-${x}`}
          x1={x}
          y1="0"
          x2={x + 110}
          y2="232"
          stroke="rgba(110, 231, 183, 0.045)"
          strokeWidth="1"
        />
      ))}

      {/* Large faint emblem arc behind the Knight */}
      <Circle
        cx="262"
        cy="122"
        r="78"
        fill="none"
        stroke="rgba(110, 231, 183, 0.12)"
        strokeWidth="1.2"
      />
      <Circle
        cx="262"
        cy="122"
        r="58"
        fill="none"
        stroke="rgba(245, 184, 65, 0.18)"
        strokeWidth="1"
        strokeDasharray="6 6"
      />

      {/* Illuminated arena ground disc under the Knight */}
      <Ellipse
        cx="262"
        cy="184"
        rx="68"
        ry="13"
        fill="rgba(16, 185, 129, 0.16)"
      />
      <Ellipse
        cx="262"
        cy="184"
        rx="44"
        ry="7.5"
        fill="rgba(0, 0, 0, 0.52)"
      />

      {/* Floating faceted emerald crystal shards */}
      <Polygon
        points="200,56 208,46 213,62 204,69"
        fill="#34D399"
        fillOpacity="0.48"
      />
      <Polygon
        points="324,62 332,52 336,68 326,74"
        fill="#6EE7B7"
        fillOpacity="0.38"
      />
      <Polygon
        points="318,144 325,137 329,149 321,153"
        fill="#F5B841"
        fillOpacity="0.42"
      />
      <Polygon
        points="188,154 194,148 197,158 190,162"
        fill="#34D399"
        fillOpacity="0.3"
      />
    </Svg>
  );
}

function getRankPalette(rank: number): {
  accent: string;
  bgTint: string;
  border: string;
  gemTop: string;
  gemMid: string;
  gemDark: string;
} {
  if (rank === 1) {
    return {
      accent: '#F5B841',
      bgTint: 'rgba(245, 184, 65, 0.1)',
      border: 'rgba(245, 184, 65, 0.34)',
      gemTop: '#FDE68A',
      gemMid: '#F5B841',
      gemDark: '#B45309',
    };
  }
  if (rank === 2) {
    return {
      accent: '#CBD5E1',
      bgTint: 'rgba(203, 213, 225, 0.06)',
      border: 'rgba(203, 213, 225, 0.22)',
      gemTop: '#F1F5F9',
      gemMid: '#94A3B8',
      gemDark: '#475569',
    };
  }
  return {
    accent: '#D98A5C',
    bgTint: 'rgba(217, 138, 92, 0.065)',
    border: 'rgba(217, 138, 92, 0.24)',
    gemTop: '#FCD5BC',
    gemMid: '#C07A55',
    gemDark: '#7C3E1F',
  };
}

/**
 * Distinct Online Competitive Game Arena Hub:
 * Deep obsidian-emerald & forged-gold personality (completely separate from Home's
 * calm parchment aesthetic). Rich above-the-fold arena illustration, faceted
 * division crest, live stat plaques, rotating online activity ticker, metallic
 * Weekly League leaderboard, and ONE sculpted emerald PLAY button that opens the
 * game-themed RankLobbySheet popup.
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
  const ctaGradId = `rk-play-g-${uid}`;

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
          toValue: -6,
          duration: 1850,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(mascotFloat, {
          toValue: 0,
          duration: 1850,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const pLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 950,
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
    feedFade.setValue(0.35);
    Animated.timing(feedFade, {
      toValue: 1,
      duration: 280,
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
  const onlineCount = 342 + (Math.floor(nowMs / 9000) % 11);
  const liveFeedItem = LIVE_ARENA_FEED[feedIdx];
  const top3 = WEEKLY_LEADERBOARD_TOP.slice(0, 3);

  const screenBg = isDark ? '#070B0A' : '#EBF0EC';
  const cardBg = isDark ? '#0E1412' : '#FFFFFF';
  const cardBorder = isDark
    ? 'rgba(52, 211, 153, 0.14)'
    : 'rgba(5, 150, 105, 0.16)';
  const emeraldBright = isDark ? '#34D399' : '#059669';
  const gold = isDark ? '#F5B841' : '#B47A16';
  const crimson = isDark ? '#F87171' : '#B91C1C';

  const deltaPos = todayDelta >= 0;
  const deltaStr = `${deltaPos ? '+' : '−'}${Math.abs(todayDelta)}`;
  const promoProgress = Math.max(0.18, Math.min(1, (100 - leagueRank) / 90));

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

  const tickerColor =
    liveFeedItem.tone === 'gold'
      ? gold
      : liveFeedItem.tone === 'crimson'
        ? crimson
        : emeraldBright;

  return (
    <View style={[styles.root, { backgroundColor: screenBg }]}>
      {/* Soft top emerald atmospheric wash */}
      <Svg
        width="100%"
        height={260}
        viewBox="0 0 360 260"
        style={styles.topWash}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={`wash-${uid}`} cx="50%" cy="0%" rx="78%" ry="85%">
            <Stop
              offset="0%"
              stopColor="#10B981"
              stopOpacity={isDark ? '0.2' : '0.12'}
            />
            <Stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="360" height="260" fill={`url(#wash-${uid})`} />
      </Svg>

      <Image
        source={RUG_TEXTURE}
        resizeMode="cover"
        style={[StyleSheet.absoluteFill, { opacity: isDark ? 0.03 : 0.018 }]}
        pointerEvents="none"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 14) + 8,
            paddingBottom: Math.max(insets.bottom, 12) + 114,
          },
        ]}
      >
        {/* 1. Rich Game HUD Header (Division Crest + RP + Season Trophy Pill) */}
        <View style={styles.hudRow}>
          <View style={styles.hudLeft}>
            <DivisionCrest isDark={isDark} />
            <View style={styles.hudTitleBlock}>
              <Text style={[styles.hudTier, { color: emeraldBright }]}>
                {`${tierLabel} · S04`}
              </Text>
              <View style={styles.hudRpRow}>
                <Text style={[styles.hudRp, { color: theme.textPrimary }]}>
                  {liveRp.toLocaleString('en-US')}
                </Text>
                <Text style={[styles.hudRpUnit, { color: theme.textMuted }]}>
                  RP
                </Text>
                <View
                  style={[
                    styles.deltaChip,
                    {
                      backgroundColor: deltaPos
                        ? 'rgba(16, 185, 129, 0.16)'
                        : 'rgba(248, 113, 113, 0.16)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.deltaChipText,
                      { color: deltaPos ? emeraldBright : crimson },
                    ]}
                  >
                    {`${deltaStr} today`}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => {
              hapticLight();
              setLbOpen(true);
            }}
            activeOpacity={0.78}
            style={[
              styles.seasonPill,
              {
                backgroundColor: isDark ? '#111A16' : '#FFFFFF',
                borderColor: 'rgba(245, 184, 65, 0.34)',
              },
            ]}
          >
            <Trophy size={13} color={gold} strokeWidth={2.4} />
            <View>
              <Text style={[styles.seasonRank, { color: gold }]}>
                {`#${leagueRank} Weekly`}
              </Text>
              <Text style={[styles.seasonReset, { color: theme.textMuted }]}>
                {resetLabel.replace('Reset ', '')}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* 2. Illustrated Online Arena Stage + Knight + Sculpted Emerald PLAY Button */}
        <View style={styles.heroWell}>
          <View style={styles.heroBanner}>
            <ArenaBackdropArt isDark={isDark} />

            {/* Left Column: Live Server Beacon + Title + Sprint Countdown + PLAY Button */}
            <View style={styles.heroLeftCol}>
              <View style={styles.onlineBeacon}>
                <Animated.View
                  style={[
                    styles.beaconDot,
                    { opacity: pulseOpacity },
                  ]}
                />
                <Text style={styles.beaconText}>
                  {`${onlineCount} ONLINE`}
                </Text>
              </View>

              <Text style={styles.heroTitle}>RANKED{'\n'}ARENA</Text>

              <View style={styles.sprintMiniRow}>
                <Flame size={12} color="#F5B841" strokeWidth={2.4} />
                <Text style={styles.sprintMiniText}>
                  {sprintClock.windowState === 'live'
                    ? `9 PM Sprint LIVE · ${sprintClock.countdown}`
                    : `9 PM Sprint · ${sprintClock.countdown}`}
                </Text>
              </View>

              {/* Sculpted Emerald PLAY CTA (opens RankLobbySheet popup!) */}
              <View style={styles.playWell}>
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
                    style={styles.playFace}
                  >
                    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
                      <Defs>
                        <LinearGradient id={ctaGradId} x1="0" y1="0" x2="0" y2="1">
                          <Stop offset="0%" stopColor="#34D399" />
                          <Stop offset="100%" stopColor="#10B981" />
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
                    <Text style={styles.playText}>PLAY MATCH</Text>
                    <ArrowRight size={15} color="#042217" strokeWidth={2.8} />
                  </Pressable>
                </Animated.View>
              </View>
            </View>

            {/* Right Column: Illuminated Knight Hero */}
            <View style={styles.heroKnightWrap} pointerEvents="none">
              <Animated.View style={{ transform: [{ translateY: mascotFloat }] }}>
                <CharacterMascot size={142} />
              </Animated.View>
            </View>
          </View>
        </View>

        {/* 3. Live Rotating Online Activity Ticker */}
        <Animated.View
          style={[
            styles.tickerBar,
            {
              backgroundColor: cardBg,
              borderColor: cardBorder,
              opacity: feedFade,
            },
          ]}
        >
          <View style={styles.tickerLeft}>
            <Animated.View
              style={[
                styles.tickerDot,
                { backgroundColor: tickerColor, opacity: pulseOpacity },
              ]}
            />
            <Text
              style={[styles.tickerText, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              <Text style={{ color: theme.textPrimary, fontFamily: 'PlusJakartaSans_800ExtraBold' }}>
                {liveFeedItem.actor}
              </Text>
              {` ${liveFeedItem.event}`}
            </Text>
          </View>
          <View
            style={[
              styles.tickerBadge,
              {
                backgroundColor:
                  liveFeedItem.tone === 'gold'
                    ? 'rgba(245, 184, 65, 0.14)'
                    : liveFeedItem.tone === 'crimson'
                      ? 'rgba(248, 113, 113, 0.14)'
                      : 'rgba(16, 185, 129, 0.14)',
              },
            ]}
          >
            <Text style={[styles.tickerDelta, { color: tickerColor }]}>
              {liveFeedItem.delta}
            </Text>
          </View>
        </Animated.View>

        {/* 4. Three Faceted Game Stat Plaques */}
        <View style={styles.statsRow}>
          <View
            style={[
              styles.statPlaque,
              { backgroundColor: cardBg, borderColor: 'rgba(245, 184, 65, 0.24)' },
            ]}
          >
            <View style={styles.statIconRow}>
              <Trophy size={13} color={gold} strokeWidth={2.3} />
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                LEAGUE
              </Text>
            </View>
            <Text style={[styles.statValue, { color: theme.textPrimary }]}>
              {`#${leagueRank}`}
            </Text>
            <Text style={[styles.statHint, { color: gold }]}>Top 50 Gold</Text>
          </View>

          <View
            style={[
              styles.statPlaque,
              { backgroundColor: cardBg, borderColor: 'rgba(52, 211, 153, 0.24)' },
            ]}
          >
            <View style={styles.statIconRow}>
              <EmeraldGem size={14} />
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                STREAK
              </Text>
            </View>
            <Text style={[styles.statValue, { color: theme.textPrimary }]}>
              4W
            </Text>
            <Text style={[styles.statHint, { color: emeraldBright }]}>
              +18 RP bonus
            </Text>
          </View>

          <View
            style={[
              styles.statPlaque,
              { backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <View style={styles.statIconRow}>
              <Swords size={13} color={theme.textSecondary} strokeWidth={2.3} />
              <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                WIN RATE
              </Text>
            </View>
            <Text style={[styles.statValue, { color: theme.textPrimary }]}>
              68%
            </Text>
            <Text style={[styles.statHint, { color: theme.textMuted }]}>
              19 duels
            </Text>
          </View>
        </View>

        {/* 5. Illustrated Weekly League Leaderboard Plaques */}
        <View style={styles.section}>
          <View style={styles.lbHeader}>
            <View style={styles.lbHeaderLeft}>
              <Crown size={14} color={gold} strokeWidth={2.4} />
              <Text style={[styles.lbTitle, { color: theme.textPrimary }]}>
                WEEKLY LEADERBOARD
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                hapticLight();
                setLbOpen(true);
              }}
              hitSlop={8}
              style={styles.viewAllBtn}
            >
              <Text style={[styles.viewAllText, { color: emeraldBright }]}>
                View All
              </Text>
              <ChevronRight size={13} color={emeraldBright} strokeWidth={2.6} />
            </TouchableOpacity>
          </View>

          <View style={styles.lbStack}>
            {top3.map((row) => {
              const p = getRankPalette(row.rank);
              return (
                <TouchableOpacity
                  key={row.handle}
                  activeOpacity={0.82}
                  onPress={() => {
                    hapticLight();
                    setLbOpen(true);
                  }}
                  style={[
                    styles.lbPlaque,
                    {
                      backgroundColor: isDark ? '#0E1412' : '#FFFFFF',
                      borderColor: p.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.lbAccentRail,
                      { backgroundColor: p.accent },
                    ]}
                  />
                  <View style={[styles.lbGemWrap, { backgroundColor: p.bgTint }]}>
                    <EmeraldGem
                      size={17}
                      topColor={p.gemTop}
                      midColor={p.gemMid}
                      darkColor={p.gemDark}
                    />
                  </View>
                  <Text style={[styles.lbRankNum, { color: p.accent }]}>
                    {`#${row.rank}`}
                  </Text>
                  <View style={styles.lbInfo}>
                    <Text
                      style={[styles.lbName, { color: theme.textPrimary }]}
                      numberOfLines={1}
                    >
                      {row.name}
                    </Text>
                    <Text style={[styles.lbTier, { color: theme.textMuted }]}>
                      {`${row.tier} · +${row.weeklyGain} wk`}
                    </Text>
                  </View>
                  <View style={styles.lbRpBox}>
                    <Text style={[styles.lbRpVal, { color: theme.textPrimary }]}>
                      {row.rp.toLocaleString('en-US')}
                    </Text>
                    <Text style={[styles.lbRpLbl, { color: theme.textMuted }]}>
                      RP
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}

            {/* Pinned Player Plaque (glowing emerald highlight) */}
            <View
              style={[
                styles.lbPlaque,
                styles.lbYouPlaque,
                {
                  backgroundColor: isDark ? '#0F231B' : '#ECFDF5',
                  borderColor: 'rgba(52, 211, 153, 0.42)',
                },
              ]}
            >
              <View
                style={[
                  styles.lbAccentRail,
                  { backgroundColor: emeraldBright },
                ]}
              />
              <View style={styles.youInner}>
                <View style={styles.youTopRow}>
                  <View
                    style={[
                      styles.lbGemWrap,
                      { backgroundColor: 'rgba(16, 185, 129, 0.2)' },
                    ]}
                  >
                    <EmeraldGem size={17} />
                  </View>
                  <Text style={[styles.lbRankNum, { color: emeraldBright }]}>
                    {`#${leagueRank}`}
                  </Text>
                  <View style={styles.lbInfo}>
                    <Text style={[styles.lbName, { color: theme.textPrimary }]}>
                      You
                    </Text>
                    <Text style={[styles.lbTier, { color: emeraldBright }]}>
                      {`${tierLabel} · ${STUDY_ROOM_ONLINE_COUNT} in room #142`}
                    </Text>
                  </View>
                  <View style={styles.lbRpBox}>
                    <Text style={[styles.lbRpVal, { color: theme.textPrimary }]}>
                      {liveRp.toLocaleString('en-US')}
                    </Text>
                    <Text style={[styles.lbRpLbl, { color: emeraldBright }]}>
                      RP
                    </Text>
                  </View>
                </View>

                <View style={styles.progressRow}>
                  <View
                    style={[
                      styles.progressTrack,
                      {
                        backgroundColor: isDark
                          ? 'rgba(255,255,255,0.08)'
                          : 'rgba(5,150,105,0.16)',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${Math.round(promoProgress * 100)}%`,
                          backgroundColor: emeraldBright,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.progressMeta, { color: theme.textMuted }]}>
                    {`${Math.max(1, leagueRank - 10)} ranks to Platinum`}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Footer note */}
        <Text style={[styles.footerNote, { color: theme.textMuted }]}>
          Only 1v1, Group Fights & 9 PM Sprint affect your RP
        </Text>
      </ScrollView>

      {/* Emerald-Gold Game Mode Select Popup */}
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
  topWash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 14,
  },

  /* HUD Header */
  hudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  hudLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  hudTitleBlock: {
    gap: 1,
  },
  hudTier: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 9.5,
    letterSpacing: 1.4,
  },
  hudRpRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  hudRp: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.7,
    fontVariant: ['tabular-nums'],
  },
  hudRpUnit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    letterSpacing: 0.8,
  },
  deltaChip: {
    marginLeft: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  deltaChipText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  seasonPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
  },
  seasonRank: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  seasonReset: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 9.5,
    fontVariant: ['tabular-nums'],
  },

  /* Illustrated Emerald Arena Banner */
  heroWell: {
    borderRadius: 27,
    paddingBottom: 6,
    backgroundColor: '#04120D',
  },
  heroBanner: {
    height: 228,
    borderRadius: 26,
    borderWidth: 1.2,
    borderColor: 'rgba(52, 211, 153, 0.3)',
    borderTopColor: 'rgba(110, 231, 183, 0.5)',
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'stretch',
    position: 'relative',
  },
  heroLeftCol: {
    flex: 1,
    paddingLeft: 18,
    paddingVertical: 18,
    justifyContent: 'space-between',
    zIndex: 3,
  },
  onlineBeacon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.36)',
  },
  beaconDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
  },
  beaconText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 9.5,
    letterSpacing: 1.1,
    color: '#6EE7B7',
    fontVariant: ['tabular-nums'],
  },
  heroTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 27,
    lineHeight: 30,
    letterSpacing: -0.7,
    color: '#F4FBF8',
  },
  sprintMiniRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  sprintMiniText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    color: '#FDE68A',
    fontVariant: ['tabular-nums'],
  },
  playWell: {
    alignSelf: 'flex-start',
    borderRadius: 15,
    paddingBottom: 4,
    backgroundColor: '#065F46',
    marginTop: 2,
  },
  playFace: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
    borderTopColor: '#A7F3D0',
    borderColor: '#34D399',
    overflow: 'hidden',
  },
  playText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    letterSpacing: 0.7,
    color: '#042217',
  },
  heroKnightWrap: {
    width: 148,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 14,
    paddingRight: 4,
    zIndex: 2,
  },

  /* Live Activity Ticker */
  tickerBar: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  tickerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  tickerText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    flex: 1,
  },
  tickerBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tickerDelta: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10,
    letterSpacing: 0.5,
    fontVariant: ['tabular-nums'],
  },

  /* 3 Stat Plaques */
  statsRow: {
    flexDirection: 'row',
    gap: 9,
  },
  statPlaque: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 4,
  },
  statIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9,
    letterSpacing: 1.1,
  },
  statValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  statHint: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10,
  },

  /* Weekly Leaderboard Plaques */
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
  lbHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lbTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11.5,
    letterSpacing: 1.3,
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
  lbStack: {
    gap: 8,
  },
  lbPlaque: {
    borderRadius: 17,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingRight: 14,
    paddingVertical: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  lbYouPlaque: {
    paddingVertical: 11,
  },
  lbAccentRail: {
    width: 3.5,
    alignSelf: 'stretch',
    marginVertical: -10,
    marginRight: 2,
  },
  lbGemWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lbRankNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
    width: 28,
    fontVariant: ['tabular-nums'],
  },
  lbInfo: {
    flex: 1,
    gap: 1,
  },
  lbName: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
  },
  lbTier: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10,
    letterSpacing: 0.4,
    fontVariant: ['tabular-nums'],
  },
  lbRpBox: {
    alignItems: 'flex-end',
  },
  lbRpVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  lbRpLbl: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9,
    letterSpacing: 0.8,
  },
  youInner: {
    flex: 1,
    gap: 8,
  },
  youTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 2,
  },
  progressTrack: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressMeta: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  footerNote: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    textAlign: 'center',
    paddingTop: 2,
  },
});
