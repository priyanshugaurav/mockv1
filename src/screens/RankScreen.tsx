import React, { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  ImageSourcePropType,
  PanResponder,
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
  G,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import {
  ArrowRight,
  Bell,
  Check,
  Play,
  Plus,
  Settings,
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

const ARENA_COURTYARD_BG = require('../../assets/rank-arena-courtyard.png') as ImageSourcePropType;

const PEER_AVATARS: ImageSourcePropType[] = [
  require('../../assets/rank-peer-1.jpg') as ImageSourcePropType,
  require('../../assets/rank-peer-2.jpg') as ImageSourcePropType,
  require('../../assets/rank-peer-3.jpg') as ImageSourcePropType,
];

export type RankGreenId =
  | 'sage'   // Matte Arena Sage-Emerald (calm, pairs with Home)
  | 'forest' // Deep Forest Jade (rich table/arena green)
  | 'mint'   // Mineral Mint (crisp athletic green, zero neon yellow)
  | 'moss'   // Warm Olive Moss (earthy, warm with obsidian & parchment)
  | 'teal'   // Tactical Sea-Teal (cool emerald-teal)
  | 'lime';  // Original electric neon lime from reference

/**
 * Switch Rank's green palette (UI + 3D trophy + 3D coins) in ONE line.
 * Try: 'sage' | 'forest' | 'mint' | 'moss' | 'teal' | 'lime'
 */
export const ACTIVE_RANK_GREEN: RankGreenId = 'moss';

interface RankGreenPreset {
  label: string;
  accent: string;
  soft: string;
  ledge: string;
  border: string;
  borderMuted: string;
  onCream: string;
  onCreamSoft: string;
  activeDayBg: string;
  iconInk: string;
  ctaInk: string;
  ctaMuted: string;
  ctaArrowBg: string;
  cardBg: string;
  trophyBg: ImageSourcePropType;
  coinsBg: ImageSourcePropType;
}

const RANK_GREEN_PRESETS: Record<RankGreenId, RankGreenPreset> = {
  sage: {
    label: 'Arena Sage',
    accent: '#5BB58B',
    soft: '#559C7A',
    ledge: '#2E6A4F',
    border: '#76C9A2',
    borderMuted: 'rgba(91, 181, 139, 0.5)',
    onCream: '#2D6E52',
    onCreamSoft: 'rgba(45, 110, 82, 0.12)',
    activeDayBg: 'rgba(255, 255, 255, 0.03)',
    iconInk: '#0A120E',
    ctaInk: '#09110D',
    ctaMuted: 'rgba(9, 17, 13, 0.68)',
    ctaArrowBg: 'rgba(9, 17, 13, 0.13)',
    cardBg: '#141517',
    trophyBg: require('../../assets/rank-themes/trophy-sage.jpg') as ImageSourcePropType,
    coinsBg: require('../../assets/rank-themes/coins-sage.jpg') as ImageSourcePropType,
  },
  forest: {
    label: 'Forest Jade',
    accent: '#3D9E72',
    soft: '#46916E',
    ledge: '#1F563D',
    border: '#57B88C',
    borderMuted: 'rgba(61, 158, 114, 0.5)',
    onCream: '#236647',
    onCreamSoft: 'rgba(35, 102, 71, 0.12)',
    activeDayBg: 'rgba(255, 255, 255, 0.03)',
    iconInk: '#08120D',
    ctaInk: '#F4F8F6',
    ctaMuted: 'rgba(244, 248, 246, 0.74)',
    ctaArrowBg: 'rgba(244, 248, 246, 0.16)',
    cardBg: '#131416',
    trophyBg: require('../../assets/rank-themes/trophy-forest.jpg') as ImageSourcePropType,
    coinsBg: require('../../assets/rank-themes/coins-forest.jpg') as ImageSourcePropType,
  },
  mint: {
    label: 'Mineral Mint',
    accent: '#52CFA0',
    soft: '#54AE8B',
    ledge: '#267557',
    border: '#74DFB6',
    borderMuted: 'rgba(82, 207, 160, 0.48)',
    onCream: '#247A58',
    onCreamSoft: 'rgba(36, 122, 88, 0.12)',
    activeDayBg: 'rgba(255, 255, 255, 0.03)',
    iconInk: '#09120E',
    ctaInk: '#09110E',
    ctaMuted: 'rgba(9, 17, 14, 0.66)',
    ctaArrowBg: 'rgba(9, 17, 14, 0.13)',
    cardBg: '#141517',
    trophyBg: require('../../assets/rank-themes/trophy-mint.jpg') as ImageSourcePropType,
    coinsBg: require('../../assets/rank-themes/coins-mint.jpg') as ImageSourcePropType,
  },
  moss: {
    label: 'Olive Moss',
    accent: '#83B364',
    soft: '#769B5E',
    ledge: '#466631',
    border: '#9CC780',
    borderMuted: 'rgba(131, 179, 100, 0.48)',
    onCream: '#4D7335',
    onCreamSoft: 'rgba(77, 115, 53, 0.13)',
    activeDayBg: 'rgba(255, 255, 255, 0.03)',
    iconInk: '#0D1209',
    ctaInk: '#0C1108',
    ctaMuted: 'rgba(12, 17, 8, 0.66)',
    ctaArrowBg: 'rgba(12, 17, 8, 0.13)',
    cardBg: '#141517',
    trophyBg: require('../../assets/rank-themes/trophy-moss.jpg') as ImageSourcePropType,
    coinsBg: require('../../assets/rank-themes/coins-moss.jpg') as ImageSourcePropType,
  },
  teal: {
    label: 'Sea Teal',
    accent: '#3BB0A2',
    soft: '#4B9B91',
    ledge: '#1D5E56',
    border: '#59C7BA',
    borderMuted: 'rgba(59, 176, 162, 0.48)',
    onCream: '#1F6D64',
    onCreamSoft: 'rgba(31, 109, 100, 0.12)',
    activeDayBg: 'rgba(255, 255, 255, 0.03)',
    iconInk: '#081211',
    ctaInk: '#081110',
    ctaMuted: 'rgba(8, 17, 16, 0.68)',
    ctaArrowBg: 'rgba(8, 17, 16, 0.13)',
    cardBg: '#141517',
    trophyBg: require('../../assets/rank-themes/trophy-teal.jpg') as ImageSourcePropType,
    coinsBg: require('../../assets/rank-themes/coins-teal.jpg') as ImageSourcePropType,
  },
  lime: {
    label: 'Neon Lime',
    accent: '#B4F02E',
    soft: '#95C42E',
    ledge: '#7BA814',
    border: '#C5F854',
    borderMuted: 'rgba(180, 240, 46, 0.48)',
    onCream: '#4D6B09',
    onCreamSoft: 'rgba(77, 107, 9, 0.13)',
    activeDayBg: 'rgba(255, 255, 255, 0.03)',
    iconInk: '#0C0F08',
    ctaInk: '#0C0F08',
    ctaMuted: 'rgba(12, 15, 8, 0.65)',
    ctaArrowBg: 'rgba(12, 15, 8, 0.12)',
    cardBg: '#161815',
    trophyBg: require('../../assets/rank-trophy-card.jpg') as ImageSourcePropType,
    coinsBg: require('../../assets/rank-coins-card.jpg') as ImageSourcePropType,
  },
};

const PALETTE = RANK_GREEN_PRESETS[ACTIVE_RANK_GREEN];
const LIME = PALETTE.accent;
const LIME_SOFT = PALETTE.soft;
const CARD_BG = PALETTE.cardBg;
const CARD_BORDER = 'rgba(255,255,255,0.065)';
const PILL_BG = 'rgba(22, 22, 26, 0.88)';
const INK_WHITE = '#F5F7F2';
const INK_MUTED = '#91948E';
const INK_DIM = '#6E706A';
const INK_DARK = PALETTE.iconInk;

const CREAM_BG = '#EFECE6';
const CREAM_LEDGE = '#B7AEA0';
const CREAM_BORDER = '#E2DBD0';
const CREAM_INK = '#141215';
const CREAM_MUTED = '#6C655D';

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
 * Quiet coin mark for the top-right RP pill — dark disc with moss chevrons
 * to keep green restrained across the header.
 */
function LimeCoinMark({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="10.5" fill="#232522" stroke="rgba(255,255,255,0.12)" strokeWidth={1} />
      <Polygon points="11,8 6.8,12 11,16" fill={LIME} />
      <Polygon points="13,8 17.2,12 13,16" fill={LIME} />
    </Svg>
  );
}

/**
 * Crisp faceted diamond icon matching the muted minimal Rank header palette.
 */
function DiamondMark({ size = 15 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Polygon points="6.5,4 17.5,4 21.5,9.5 12,20.5 2.5,9.5" fill="#B8D4E6" />
      <Polygon points="6.5,4 12,9.5 2.5,9.5" fill="#DCECF6" />
      <Polygon points="17.5,4 21.5,9.5 12,9.5" fill="#92B5CC" />
      <Polygon points="12,9.5 16.5,9.5 12,20.5" fill="#7DA3BC" />
      <Polygon points="7.5,9.5 12,9.5 12,20.5" fill="#CBE1EF" />
    </Svg>
  );
}

/**
 * Fanned Arena Duel deck mark matching Home's PracticeDeckMark weight and
 * positioned strictly clear of the right arrow badge.
 */
const ArenaDuelMark = React.memo(function ArenaDuelMark({
  accent,
}: {
  accent: string;
}) {
  return (
    <Svg
      width={72}
      height={58}
      viewBox="0 0 72 58"
      style={styles.launchMark}
      pointerEvents="none"
    >
      {/* Back rival card peeking left */}
      <G rotation={-14} origin="36, 30">
        <Rect
          x={14}
          y={11}
          width={36}
          height={40}
          rx={6}
          fill="#DFD9CE"
          stroke="rgba(20,18,21,0.18)"
          strokeWidth={1}
          fillOpacity={0.9}
        />
      </G>

      {/* Soft grounded shadow under front card */}
      <G rotation={7} origin="38, 30">
        <Rect
          x={22}
          y={11}
          width={36}
          height={40}
          rx={6}
          fill="#141215"
          fillOpacity={0.14}
        />
      </G>

      {/* Front Ranked Arena Shield Card */}
      <G rotation={7} origin="38, 28">
        <Rect
          x={22}
          y={9}
          width={36}
          height={40}
          rx={6}
          fill="#FAF8F4"
          stroke="rgba(20,18,21,0.2)"
          strokeWidth={1}
        />
        {/* Crest badge in moss */}
        <Path
          d="M40 16 L49 19.5 V26.5 C49 32.2 44.8 36 40 38 C35.2 36 31 32.2 31 26.5 V19.5 Z"
          fill={accent}
          fillOpacity={0.18}
          stroke={accent}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        {/* Twin opposing duel triangles matching the coin emblem */}
        <Polygon points="38.8,22.8 34.4,26.8 38.8,30.8" fill={accent} />
        <Polygon points="41.2,22.8 45.6,26.8 41.2,30.8" fill={accent} />
        {/* Tiny footing line */}
        <Rect
          x={31}
          y={42}
          width={18}
          height={2.2}
          rx={1.1}
          fill={CREAM_INK}
          fillOpacity={0.2}
        />
      </G>
    </Svg>
  );
});

/**
 * Rank hub faithfully reproducing the reference dark-lime 3D layout
 * while keeping the app's bottom tactile "Play Match" action button
 * and all existing modal / matchmaking flows.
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
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const isCompact = screenHeight < 760;

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [profile] = useState(() => loadProfileState());
  const [reminded, setReminded] = useState(() => loadSprintReminderEnabled());
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [lbOpen, setLbOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [ctaPress] = useState(() => new Animated.Value(0));
  const [knightTurn] = useState(() => new Animated.Value(0));
  const [knightPan] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 4 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderGrant: () => {
        knightTurn.stopAnimation();
        hapticLight();
      },
      onPanResponderMove: (_, g) => {
        const clamped = Math.max(-90, Math.min(90, g.dx * 0.65));
        knightTurn.setValue(clamped);
      },
      onPanResponderRelease: (_, g) => {
        Animated.spring(knightTurn, {
          toValue: 0,
          velocity: Math.max(-2.5, Math.min(2.5, -g.vx * 0.45)),
          damping: 14,
          stiffness: 115,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(knightTurn, {
          toValue: 0,
          damping: 14,
          stiffness: 115,
          useNativeDriver: true,
        }).start();
      },
    })
  );

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const ctaTranslateY = ctaPress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });
  const knightRotateY = knightTurn.interpolate({
    inputRange: [-90, 0, 90],
    outputRange: ['-48deg', '0deg', '48deg'],
    extrapolate: 'clamp',
  });
  const knightShiftX = knightTurn.interpolate({
    inputRange: [-90, 0, 90],
    outputRange: [-7, 0, 7],
    extrapolate: 'clamp',
  });
  const knightScale = knightTurn.interpolate({
    inputRange: [-90, 0, 90],
    outputRange: [0.95, 1, 0.95],
    extrapolate: 'clamp',
  });
  const shadowShiftX = knightTurn.interpolate({
    inputRange: [-90, 0, 90],
    outputRange: [6, 0, -6],
    extrapolate: 'clamp',
  });
  const shadowScaleX = knightTurn.interpolate({
    inputRange: [-90, 0, 90],
    outputRange: [0.88, 1, 0.88],
    extrapolate: 'clamp',
  });

  const sprintClock = getSprintClockState(nowMs);
  const resetLabel = getSundayResetLabel(nowMs);
  const tierLabel = getTierBadgeLabel(liveRp);
  const leagueRank = getWeeklyLeagueRank(liveRp);
  const onlineCount = 14 + (Math.floor(nowMs / 11000) % 5);
  const streakDays = profile.dailyStreak > 0 ? profile.dailyStreak : 35;

  // 7-day rolling strip centered on Today (mirrors reference Mon..[Thu]..Sun)
  const weekDays = useMemo(() => {
    const base = new Date();
    const out: {
      key: string;
      label: string;
      num: number;
      dots: ('lime' | 'white' | 'dim')[];
      isToday: boolean;
    }[] = [];
    const dotPatterns: ('lime' | 'white' | 'dim')[][] = [
      ['white'],
      ['dim'],
      ['dim'],
      ['white', 'white', 'lime'],
      ['dim'],
      ['dim'],
      ['dim'],
    ];
    for (let offset = -3; offset <= 3; offset += 1) {
      const d = new Date(base);
      d.setDate(base.getDate() + offset);
      out.push({
        key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,
        label: DAY_LABELS[d.getDay()],
        num: d.getDate(),
        dots: dotPatterns[offset + 3],
        isToday: offset === 0,
      });
    }
    return out;
  }, []);

  const rankTier = getRankTierFromElo(liveRp);
  const diamonds = 180;
  const topPad = Math.max(insets.top, 12) + 6;
  const knightSize = isCompact ? 124 : 154;
  const knightBottomPad = isCompact ? 26 : 36;
  const heroH = topPad + 36 + (isCompact ? 14 : 22) + knightSize + 8 + knightBottomPad;
  const courtyardImgH = heroH + 38;
  const shadowW = isCompact ? 106 : 130;
  const bentoH = isCompact ? 138 : 162;
  const innerW = Math.max(280, screenWidth - 36);
  const trophyW = Math.round((innerW - 11) * 0.64);
  const trophyArtW = Math.max(trophyW, Math.round(bentoH * (16 / 9)));
  const bannerH = isCompact ? 102 : 120;
  const coinsArtW = Math.round(bannerH * (16 / 9));
  const peerSize = isCompact ? 38 : 42;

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

  const sprintSubtitle =
    sprintClock.windowState === 'live'
      ? `Live now · K=36 ranked drop\nCloses in ${sprintClock.countdown}`
      : sprintClock.windowState === 'results'
        ? `Drop complete · view results\nNext in ${sprintClock.countdown}`
        : `Nightly K=36 ranked drop\nStarts in ${sprintClock.countdown}${reminded ? ' · Alert on' : ''}`;

  return (
    <View style={styles.root}>
      {/* Seamless RGBA-feathered courtyard image bleeding smoothly behind the 7-day strip */}
      <Image
        source={ARENA_COURTYARD_BG}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: courtyardImgH,
        }}
        resizeMode="cover"
        pointerEvents="none"
      />

      {/* Top Arena Stage (Top Bar + Interactive Finger-Rotatable Knight) */}
      <View
        style={[
          styles.heroForeground,
          {
            width: screenWidth,
            height: heroH,
            paddingTop: topPad,
            paddingBottom: knightBottomPad,
          },
        ]}
      >
        {/* 1. Top Utility Bar: Settings + Bell | RP + Diamonds Currency Pills */}
        <View style={styles.topBar}>
          <View style={styles.topLeftIcons}>
            <TouchableOpacity
              onPress={() => {
                hapticLight();
                setHistoryOpen(true);
              }}
              activeOpacity={0.72}
              style={styles.iconBtn}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Match history and settings"
            >
              <Settings size={20} color={INK_WHITE} strokeWidth={2.2} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                const next = !reminded;
                setReminded(next);
                saveSprintReminderEnabled(next);
                hapticSuccess();
              }}
              activeOpacity={0.72}
              style={styles.iconBtn}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Toggle 9 PM Sprint reminder"
            >
              <Bell
                size={19}
                color={INK_WHITE}
                fill={INK_WHITE}
                strokeWidth={1.6}
              />
              <View
                style={[
                  styles.bellDot,
                  { opacity: reminded ? 1 : 0.85 },
                ]}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.currencyRow}>
            <TouchableOpacity
              onPress={() => {
                hapticLight();
                setLbOpen(true);
              }}
              activeOpacity={0.8}
              style={styles.currencyPill}
              accessibilityRole="button"
              accessibilityLabel="View weekly leaderboard"
            >
              <LimeCoinMark size={18} />
              <Text style={styles.currencyVal}>
                {liveRp.toLocaleString('en-US')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                hapticMedium();
                setLobbyOpen(true);
              }}
              activeOpacity={0.8}
              style={styles.diamondPill}
              accessibilityRole="button"
              accessibilityLabel="Diamonds and ranked matches"
            >
              <DiamondMark size={15} />
              <Text style={styles.currencyVal}>{diamonds}</Text>
              <View style={styles.rpPlusBtn}>
                <Plus size={13} color={INK_WHITE} strokeWidth={2.6} />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Interactive Finger-Rotatable Knight Centered in Stone Ring */}
        <View style={styles.knightHeroWrap}>
          <View
            {...knightPan.panHandlers}
            style={[
              styles.knightStage,
              { width: shadowW + 72, height: knightSize + 10 },
            ]}
          >
            <Animated.View
              style={[
                styles.knightShadow,
                {
                  transform: [
                    { translateX: shadowShiftX },
                    { scaleX: shadowScaleX },
                  ],
                },
              ]}
              pointerEvents="none"
            >
              <Svg width={shadowW} height={22}>
                <Defs>
                  <RadialGradient id="knightFloorShadow" cx="50%" cy="50%" r="50%">
                    <Stop offset="0%" stopColor="#000000" stopOpacity="0.72" />
                    <Stop offset="55%" stopColor="#000000" stopOpacity="0.3" />
                    <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </RadialGradient>
                </Defs>
                <Ellipse
                  cx={shadowW / 2 - 3}
                  cy={11}
                  rx={shadowW / 2 - 4}
                  ry={9}
                  fill="url(#knightFloorShadow)"
                />
              </Svg>
            </Animated.View>

            <Animated.View
              style={[
                styles.knightAnchor,
                {
                  transform: [
                    { perspective: 760 },
                    { translateX: knightShiftX },
                    { rotateY: knightRotateY },
                    { scale: knightScale },
                  ],
                },
              ]}
            >
              <CharacterMascot
                size={knightSize}
                align="trim"
                rankTier={rankTier}
              />
            </Animated.View>
          </View>
        </View>
      </View>

      <View
        style={[
          styles.lowerBody,
          isCompact && styles.innerCompact,
          { paddingBottom: 14 },
        ]}
      >

        {/* 3. 7-Day Activity Strip (Today centered with muted green border) */}
        <View style={styles.weekRow}>
          {weekDays.map((day) => (
            <View
              key={day.key}
              style={[
                styles.dayTile,
                isCompact && styles.dayTileCompact,
                day.isToday ? styles.dayTileActive : styles.dayTileIdle,
              ]}
            >
              <View style={styles.dayDots}>
                {day.dots.map((tone, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.dayDot,
                      tone === 'lime'
                        ? styles.dotLime
                        : tone === 'white'
                          ? styles.dotWhite
                          : styles.dotDim,
                    ]}
                  />
                ))}
              </View>
              <Text
                style={[
                  styles.dayLabel,
                  day.isToday && styles.dayLabelActive,
                ]}
              >
                {day.label}
              </Text>
              <Text
                style={[
                  styles.dayNum,
                  day.isToday && styles.dayNumActive,
                ]}
              >
                {day.num}
              </Text>
            </View>
          ))}
        </View>

        {/* 5. Asymmetric 2-Card Bento Row (Friends 3D Avatars | Keep it up! 3D Trophy) */}
        <View style={[styles.bentoRow, { height: bentoH }]}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              hapticLight();
              onEnterStudyRoom();
            }}
            style={styles.friendsCard}
            accessibilityRole="button"
            accessibilityLabel="Enter Study Room with friends"
          >
            <View style={styles.peerStack}>
              {PEER_AVATARS.map((src, idx) => {
                const isFront = idx === PEER_AVATARS.length - 1;
                return (
                  <View
                    key={idx}
                    style={[
                      styles.peerRing,
                      {
                        width: peerSize,
                        height: peerSize,
                        borderRadius: peerSize / 2,
                        marginLeft: idx === 0 ? 0 : -16,
                        zIndex: idx + 1,
                        borderColor: isFront ? '#E8EBE5' : CARD_BG,
                        borderWidth: isFront ? 1.8 : 2,
                        opacity: idx === 0 ? 0.55 : idx === 1 ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Image
                      source={src}
                      style={styles.avatarImg}
                      resizeMode="cover"
                    />
                  </View>
                );
              })}
            </View>

            <View style={styles.friendsCopy}>
              <Text style={styles.cardTitle}>Friends</Text>
              <Text style={styles.friendsOnline}>{`${onlineCount} online`}</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => {
              hapticLight();
              setLbOpen(true);
            }}
            style={styles.trophyCard}
            accessibilityRole="button"
            accessibilityLabel="Open weekly leaderboard"
          >
            <Image
              source={PALETTE.trophyBg}
              style={{
                position: 'absolute',
                right: 0,
                top: 0,
                width: trophyArtW,
                height: bentoH,
              }}
              resizeMode="cover"
            />
            <Svg
              width={trophyW}
              height={bentoH}
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            >
              <Defs>
                <LinearGradient id="trophyScrim" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor={CARD_BG} stopOpacity="0.42" />
                  <Stop offset="0.4" stopColor={CARD_BG} stopOpacity="0.12" />
                  <Stop offset="0.6" stopColor={CARD_BG} stopOpacity="0" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100" height="100" fill="url(#trophyScrim)" />
            </Svg>

            <View style={styles.trophyContent}>
              <View style={styles.trophyLeft}>
              <View>
                <Text style={styles.cardTitle}>Keep it up!</Text>
                <Text style={styles.trophySub}>
                  {`${streakDays} days in a row\nyou are here!`}
                </Text>
              </View>

              <View style={styles.streakDotsRow}>
                <View style={styles.streakDotDone} />
                <View style={styles.streakDotDone} />
                <View style={styles.streakDotDone} />
                <View style={styles.streakCheckCircle}>
                  <Check size={9.5} color={INK_DARK} strokeWidth={3.3} />
                </View>
                <View style={styles.streakDotTodo} />
                <View style={styles.streakDotTodo} />
              </View>
            </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* 6. Wide 3D Coins Event Banner (9 PM Sprint) */}
        <TouchableOpacity
          activeOpacity={0.82}
          onPress={handleSprintAction}
          style={[styles.coinsBanner, { height: bannerH }]}
          accessibilityRole="button"
          accessibilityLabel="9 PM Sprint event"
        >
          <Image
            source={PALETTE.coinsBg}
            style={[styles.coinsArt, { width: coinsArtW, height: bannerH }]}
            resizeMode="cover"
          />
          <Svg
            style={[
              styles.coinsFade,
              {
                left: Math.round(coinsArtW * 0.5),
                width: Math.round(coinsArtW * 0.54),
                height: bannerH,
              },
            ]}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            pointerEvents="none"
          >
            <Defs>
              <LinearGradient id="coinsEdgeFade" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={CARD_BG} stopOpacity="0" />
                <Stop offset="0.7" stopColor={CARD_BG} stopOpacity="0.92" />
                <Stop offset="1" stopColor={CARD_BG} stopOpacity="1" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100" height="100" fill="url(#coinsEdgeFade)" />
          </Svg>

          <View
            style={[
              styles.coinsCopy,
              { paddingLeft: Math.round(coinsArtW * 0.54) },
            ]}
          >
            <Text style={styles.coinsTitle} numberOfLines={1}>
              9 PM Sprint
            </Text>
            <Text style={styles.coinsSub} numberOfLines={2}>
              {sprintSubtitle}
            </Text>
          </View>
        </TouchableOpacity>

        {/* 7. Bottom Tactile "Play Match" Action Button (exact Home 68px + 5px ledge) */}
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
          <View style={styles.ctaWell}>
            <Animated.View
              style={[
                styles.launchCardFace,
                { transform: [{ translateY: ctaTranslateY }] },
              ]}
            >
              <View style={styles.launchLeft}>
                <View style={styles.launchTitleRow}>
                  <Play
                    size={16}
                    color={PALETTE.onCream}
                    fill={PALETTE.onCream}
                    strokeWidth={2.2}
                  />
                  <Text style={styles.launchTitle}>Play Match</Text>
                </View>
                <Text style={styles.launchSubtitle}>
                  1v1 Duel · Group Fight · 9 PM Sprint
                </Text>
              </View>

              <ArenaDuelMark accent={PALETTE.onCream} />

              <View style={styles.launchArrowCircle}>
                <ArrowRight
                  size={18}
                  color={PALETTE.onCream}
                  strokeWidth={2.6}
                />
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
    backgroundColor: 'transparent',
  },
  lowerBody: {
    flex: 1,
    paddingHorizontal: 18,
    justifyContent: 'space-between',
    gap: 10,
  },
  innerCompact: {
    gap: 7,
  },

  /* Open-air arena courtyard stage */
  heroForeground: {
    paddingHorizontal: 18,
    justifyContent: 'space-between',
    zIndex: 2,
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
    gap: 12,
  },
  iconBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: LIME,
    borderWidth: 1.5,
    borderColor: '#111114',
  },
  currencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  currencyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: PILL_BG,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    borderRadius: 999,
    paddingLeft: 4,
    paddingRight: 10,
    paddingVertical: 4,
  },
  diamondPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: PILL_BG,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    borderRadius: 999,
    paddingLeft: 8,
    paddingRight: 3,
    paddingVertical: 3,
  },
  currencyVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
    color: INK_WHITE,
    fontVariant: ['tabular-nums'],
  },
  rpPlusBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 1,
  },

  /* 2. Clean Centered Knight Hero */
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  knightHeroWrap: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: 10,
  },
  knightStage: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  knightShadow: {
    position: 'absolute',
    bottom: 0,
  },
  knightAnchor: {
    marginBottom: 7,
  },

  /* 3. 7-Day Activity Strip */
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dayTile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    gap: 6,
  },
  dayTileCompact: {
    paddingVertical: 10,
    gap: 4,
  },
  dayTileIdle: {
    backgroundColor: 'rgba(255,255,255,0.035)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.03)',
  },
  dayTileActive: {
    backgroundColor: PALETTE.activeDayBg,
    borderWidth: 1,
    borderColor: PALETTE.borderMuted,
  },
  dayDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
    height: 8,
  },
  dayDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
  },
  dotLime: {
    backgroundColor: LIME,
  },
  dotWhite: {
    backgroundColor: INK_WHITE,
  },
  dotDim: {
    backgroundColor: '#666B62',
  },
  dayLabel: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    color: INK_DIM,
  },
  dayLabelActive: {
    color: '#B6BBB2',
  },
  dayNum: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
    color: '#C7CBC3',
    fontVariant: ['tabular-nums'],
  },
  dayNumActive: {
    color: INK_WHITE,
  },

  /* 5. Asymmetric 2-Card Bento Row */
  bentoRow: {
    flexDirection: 'row',
    gap: 11,
  },
  friendsCard: {
    flex: 0.36,
    backgroundColor: CARD_BG,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 14,
    gap: 12,
  },
  peerStack: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  peerRing: {
    overflow: 'hidden',
    backgroundColor: '#252724',
  },
  friendsCopy: {
    alignItems: 'center',
    gap: 2,
  },
  cardTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16,
    letterSpacing: -0.35,
    color: INK_WHITE,
  },
  friendsOnline: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    color: LIME_SOFT,
    fontVariant: ['tabular-nums'],
  },
  trophyCard: {
    flex: 0.64,
    backgroundColor: CARD_BG,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    overflow: 'hidden',
    position: 'relative',
  },
  trophyContent: {
    flex: 1,
    paddingHorizontal: 15,
    paddingVertical: 15,
  },
  trophyLeft: {
    flex: 1,
    maxWidth: '58%',
    justifyContent: 'space-between',
  },
  trophySub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    lineHeight: 16,
    color: '#9BA296',
    marginTop: 4,
  },
  streakDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  streakDotDone: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(245, 247, 242, 0.72)',
  },
  streakCheckCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: LIME,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakDotTodo: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#697163',
  },

  /* 6. Wide 3D Coins Event Banner */
  coinsBanner: {
    position: 'relative',
    backgroundColor: CARD_BG,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  coinsArt: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  coinsFade: {
    position: 'absolute',
    top: 0,
  },
  coinsCopy: {
    paddingRight: 16,
    gap: 4,
  },
  coinsTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17,
    letterSpacing: -0.35,
    color: INK_WHITE,
  },
  coinsSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    lineHeight: 16,
    color: INK_MUTED,
    fontVariant: ['tabular-nums'],
  },

  /* 7. Bottom Tactile "Play Match" CTA (exact Home 68px + 5px ledge) */
  ctaOuter: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  ctaWell: {
    borderRadius: 21,
    paddingBottom: 5,
    backgroundColor: CREAM_LEDGE,
  },
  launchCardFace: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 68,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: CREAM_BORDER,
    backgroundColor: CREAM_BG,
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  launchMark: {
    position: 'absolute',
    right: 68,
    top: 5,
  },
  launchLeft: {
    gap: 2,
    zIndex: 2,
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
    color: CREAM_INK,
  },
  launchSubtitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    letterSpacing: 0.2,
    color: CREAM_MUTED,
  },
  launchArrowCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: PALETTE.onCreamSoft,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
});
