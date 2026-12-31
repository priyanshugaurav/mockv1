import React, { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  ImageSourcePropType,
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
  LinearGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Calendar,
  Check,
  History,
} from 'lucide-react-native';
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

const AVATAR_MAIN = require('../../assets/rank-avatar-main.jpg') as ImageSourcePropType;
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
    soft: '#4CA07A',
    ledge: '#2E6A4F',
    border: '#76C9A2',
    activeDayBg: 'rgba(91, 181, 139, 0.08)',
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
    soft: '#358C65',
    ledge: '#1F563D',
    border: '#57B88C',
    activeDayBg: 'rgba(61, 158, 114, 0.09)',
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
    soft: '#44B88C',
    ledge: '#267557',
    border: '#74DFB6',
    activeDayBg: 'rgba(82, 207, 160, 0.08)',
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
    soft: '#709D54',
    ledge: '#466631',
    border: '#9CC780',
    activeDayBg: 'rgba(131, 179, 100, 0.08)',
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
    soft: '#32968A',
    ledge: '#1D5E56',
    border: '#59C7BA',
    activeDayBg: 'rgba(59, 176, 162, 0.08)',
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
    soft: '#A2DD24',
    ledge: '#7BA814',
    border: '#C5F854',
    activeDayBg: '#131711',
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
const LIME_LEDGE = PALETTE.ledge;
const CARD_BG = PALETTE.cardBg;
const CARD_BORDER = 'rgba(255,255,255,0.065)';
const PILL_BG = 'rgba(22, 22, 26, 0.88)';
const INK_WHITE = '#F5F7F2';
const INK_MUTED = '#91948E';
const INK_DIM = '#6E706A';
const INK_DARK = PALETTE.iconInk;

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
 * Returns progress (0..1) and label toward the next Rank tier.
 */
function getTierProgress(rp: number): { progress: number; nextLabel: string } {
  const tiers = [
    { min: 1200, next: 1350, label: 'GOLD IV' },
    { min: 1350, next: 1450, label: 'GOLD III' },
    { min: 1450, next: 1500, label: 'GOLD II' },
    { min: 1500, next: 1575, label: 'GOLD I' },
    { min: 1575, next: 1650, label: 'PLATINUM I' },
    { min: 1650, next: 1800, label: 'PLATINUM II' },
  ];
  if (rp >= 1800) {
    return { progress: 1, nextLabel: 'Top tier reached' };
  }
  const current =
    tiers.find((t) => rp >= t.min && rp < t.next) ?? tiers[0];
  const span = Math.max(1, current.next - current.min);
  const progress = Math.max(0.06, Math.min(1, (rp - current.min) / span));
  const gap = Math.max(1, current.next - rp);
  return { progress, nextLabel: `${gap} RP to ${current.label}` };
}

/**
 * Compact circular ring metric icon for the Win/Lose stat column.
 */
function WinRingIcon({ pct }: { pct: number }) {
  const size = 20;
  const r = 7.5;
  const c = 2 * Math.PI * r;
  const dash = (Math.max(0, Math.min(100, pct)) / 100) * c;
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Circle
        cx="10"
        cy="10"
        r={r}
        fill="none"
        stroke="#2B3023"
        strokeWidth={3.1}
      />
      <Circle
        cx="10"
        cy="10"
        r={r}
        fill="none"
        stroke={LIME}
        strokeWidth={3.1}
        strokeDasharray={`${dash} ${c}`}
        strokeLinecap="round"
        rotation="-90"
        origin="10, 10"
      />
    </Svg>
  );
}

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
  const { height: screenHeight } = useWindowDimensions();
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
  const leagueRank = getWeeklyLeagueRank(liveRp);
  const onlineCount = 14 + (Math.floor(nowMs / 11000) % 5);

  const winRate =
    profile.duelsPlayed > 0
      ? Math.round((profile.duelWins / profile.duelsPlayed) * 100)
      : 70;
  const streakDays = profile.dailyStreak > 0 ? profile.dailyStreak : 35;
  const tierProgress = getTierProgress(liveRp);
  const deltaPos = todayDelta >= 0;
  const deltaLabel = `${deltaPos ? '+' : '−'}${Math.abs(todayDelta)} today`;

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
      ['lime'],
      ['dim'],
      ['dim'],
      ['white', 'white', 'lime'],
      ['lime'],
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

  const badgeOuter = isCompact ? 56 : 64;
  const badgeInner = badgeOuter - 8;
  const bentoH = isCompact ? 124 : 142;
  const bannerH = isCompact ? 92 : 106;
  const coinsArtW = Math.round(bannerH * (16 / 9));
  const peerSize = isCompact ? 34 : 38;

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
      <View
        style={[
          styles.inner,
          isCompact && styles.innerCompact,
          {
            paddingTop: Math.max(insets.top, 12) + 6,
            paddingBottom: 14,
          },
        ]}
      >
        {/* 1. Minimal Arena Header */}
        <View style={styles.topBar}>
          <View style={styles.titleBlock}>
            <Text style={styles.pageTitle}>Rank</Text>
            <Text style={styles.seasonMeta}>{`S04 · ${resetLabel}`}</Text>
          </View>

          <View style={styles.topRightIcons}>
            <TouchableOpacity
              onPress={() => {
                hapticLight();
                setHistoryOpen(true);
              }}
              activeOpacity={0.75}
              style={styles.iconCircle}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Match history"
            >
              <History size={17} color={INK_WHITE} strokeWidth={2.1} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                const next = !reminded;
                setReminded(next);
                saveSprintReminderEnabled(next);
                hapticSuccess();
              }}
              activeOpacity={0.75}
              style={styles.iconCircle}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Toggle 9 PM Sprint reminder"
            >
              <Bell
                size={16.5}
                color={reminded ? LIME : INK_WHITE}
                fill={reminded ? LIME : 'transparent'}
                strokeWidth={2.1}
              />
              <View
                style={[
                  styles.bellDot,
                  { opacity: reminded ? 1 : 0.75 },
                ]}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Open-Canvas Competitive Rating Hero (zero profile-page vibe) */}
        <View style={styles.ratingHero}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              hapticLight();
              setLbOpen(true);
            }}
            style={styles.ratingLeft}
            accessibilityRole="button"
            accessibilityLabel="Open weekly leaderboard"
          >
            <View style={styles.tierKickerRow}>
              <Text style={styles.tierKicker}>{tierLabel}</Text>
              <Text style={styles.kickerSep}>·</Text>
              <Text
                style={[
                  styles.deltaText,
                  !deltaPos && styles.deltaTextNeg,
                ]}
              >
                {deltaLabel}
              </Text>
            </View>

            <View style={styles.rpNumberRow}>
              <Text
                style={[
                  styles.rpHeroNum,
                  isCompact && styles.rpHeroNumCompact,
                ]}
              >
                {liveRp.toLocaleString('en-US')}
              </Text>
              <Text style={styles.rpHeroUnit}>RP</Text>
            </View>

            <View style={styles.tierTrackWrap}>
              <View style={styles.tierTrack}>
                <View
                  style={[
                    styles.tierFill,
                    { width: `${Math.round(tierProgress.progress * 100)}%` },
                  ]}
                />
              </View>
              <Text style={styles.tierNextLabel}>
                {tierProgress.nextLabel}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              hapticLight();
              setLbOpen(true);
            }}
            style={[
              styles.emblemFrame,
              { width: badgeOuter, height: badgeOuter, borderRadius: badgeOuter / 2 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Open weekly leaderboard"
          >
            <View
              style={[
                styles.avatarClip,
                {
                  width: badgeInner,
                  height: badgeInner,
                  borderRadius: badgeInner / 2,
                },
              ]}
            >
              <Image
                source={AVATAR_MAIN}
                style={styles.avatarImg}
                resizeMode="cover"
              />
            </View>
          </TouchableOpacity>
        </View>

        {/* 3. Unified Compact 3-Stat Scoreboard Strip */}
        <View style={styles.statsStrip}>
          <View style={styles.statCell}>
            <WinRingIcon pct={winRate} />
            <View style={styles.statMeta}>
              <Text style={styles.statNum}>{`${winRate}%`}</Text>
              <Text style={styles.statLbl}>WIN RATE</Text>
            </View>
          </View>

          <View style={styles.statRule} />

          <View style={styles.statCell}>
            <BadgeCheck
              size={19}
              color={INK_DARK}
              fill={LIME}
              strokeWidth={2.4}
            />
            <View style={styles.statMeta}>
              <Text style={styles.statNum}>{`#${leagueRank}`}</Text>
              <Text style={styles.statLbl}>LEAGUE</Text>
            </View>
          </View>

          <View style={styles.statRule} />

          <View style={styles.statCell}>
            <Calendar size={17} color={LIME} strokeWidth={2.3} />
            <View style={styles.statMeta}>
              <Text style={styles.statNum}>{`${streakDays}d`}</Text>
              <Text style={styles.statLbl}>STREAK</Text>
            </View>
          </View>
        </View>

        {/* 4. 7-Day Activity Strip (Today centered with glowing lime border) */}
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
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
            <Svg
              style={StyleSheet.absoluteFill}
              width="100%"
              height="100%"
              pointerEvents="none"
            >
              <Defs>
                <LinearGradient id="trophyScrim" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor={CARD_BG} stopOpacity="0.45" />
                  <Stop offset="0.48" stopColor={CARD_BG} stopOpacity="0.18" />
                  <Stop offset="0.68" stopColor={CARD_BG} stopOpacity="0" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#trophyScrim)" />
            </Svg>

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
                <Text style={styles.launchTitle}>Play Match</Text>
                <Text style={styles.launchSubtitle}>
                  1v1 Duel · Group Fight · 9 PM Sprint
                </Text>
              </View>

              <View style={styles.launchArrowCircle}>
                <ArrowRight size={18} color={PALETTE.ctaInk} strokeWidth={2.6} />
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
  inner: {
    flex: 1,
    paddingHorizontal: 18,
    justifyContent: 'space-between',
    gap: 10,
  },
  innerCompact: {
    gap: 7,
  },

  /* 1. Minimal Arena Header */
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleBlock: {
    gap: 1,
  },
  pageTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.6,
    color: INK_WHITE,
  },
  seasonMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    color: INK_MUTED,
    fontVariant: ['tabular-nums'],
  },
  topRightIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: PILL_BG,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 6.5,
    height: 6.5,
    borderRadius: 3.25,
    backgroundColor: LIME,
    borderWidth: 1.4,
    borderColor: '#141517',
  },

  /* 2. Open-Canvas Competitive Rating Hero */
  ratingHero: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    paddingTop: 2,
    paddingBottom: 2,
  },
  ratingLeft: {
    flex: 1,
    gap: 2,
  },
  tierKickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tierKicker: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: 1.1,
    color: LIME,
  },
  kickerSep: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    color: INK_DIM,
  },
  deltaText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    color: LIME_SOFT,
    fontVariant: ['tabular-nums'],
  },
  deltaTextNeg: {
    color: '#D47B72',
  },
  rpNumberRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 7,
  },
  rpHeroNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 48,
    lineHeight: 54,
    letterSpacing: -1.8,
    color: INK_WHITE,
    fontVariant: ['tabular-nums'],
  },
  rpHeroNumCompact: {
    fontSize: 42,
    lineHeight: 46,
  },
  rpHeroUnit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
    letterSpacing: 0.6,
    color: INK_MUTED,
  },
  tierTrackWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 5,
  },
  tierTrack: {
    flex: 1,
    maxWidth: 150,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.09)',
    overflow: 'hidden',
  },
  tierFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: LIME,
  },
  tierNextLabel: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
    color: INK_MUTED,
    fontVariant: ['tabular-nums'],
  },
  emblemFrame: {
    borderWidth: 1.5,
    borderColor: LIME,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20, 21, 23, 0.72)',
  },
  avatarClip: {
    overflow: 'hidden',
    backgroundColor: '#6E7164',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },

  /* 3. Unified Compact 3-Stat Scoreboard Strip */
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD_BG,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    paddingVertical: 11,
    paddingHorizontal: 6,
  },
  statCell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  statMeta: {
    gap: 1,
  },
  statNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15.5,
    lineHeight: 18,
    color: INK_WHITE,
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9,
    letterSpacing: 0.7,
    color: INK_MUTED,
  },
  statRule: {
    width: StyleSheet.hairlineWidth,
    height: 26,
    backgroundColor: 'rgba(255,255,255,0.09)',
  },

  /* 4. 7-Day Activity Strip */
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dayTile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    borderRadius: 15,
    gap: 5,
  },
  dayTileCompact: {
    paddingVertical: 7,
    gap: 3,
  },
  dayTileIdle: {
    backgroundColor: 'rgba(255,255,255,0.035)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.03)',
  },
  dayTileActive: {
    backgroundColor: PALETTE.activeDayBg,
    borderWidth: 1.2,
    borderColor: LIME,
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
    backgroundColor: LIME,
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
    backgroundColor: LIME_LEDGE,
  },
  launchCardFace: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 68,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: PALETTE.border,
    backgroundColor: LIME,
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  launchLeft: {
    gap: 2,
  },
  launchTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    letterSpacing: -0.4,
    color: PALETTE.ctaInk,
  },
  launchSubtitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    letterSpacing: 0.2,
    color: PALETTE.ctaMuted,
  },
  launchArrowCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: PALETTE.ctaArrowBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
