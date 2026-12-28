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
  Defs,
  Ellipse,
  Line,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import {
  ArrowRight,
  Bell,
  Check,
  ChevronRight,
  Crown,
  Swords,
  Users,
} from 'lucide-react-native';
import { CharacterMascot } from '../components/CharacterMascot';
import {
  getSprintClockState,
  getSundayResetLabel,
  getTierBadgeLabel,
  getWeeklyLeagueRank,
  STUDY_ROOM_ID,
  STUDY_ROOM_ONLINE_COUNT,
  WEEKLY_LEADERBOARD_TOP,
} from '../data/rankData';
import {
  GroupFightModal,
  SprintResultsModal,
  WeeklyLeaderboardModal,
} from '../components/rank/RankModals';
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

const ROOM_PEER_INITIALS = [
  { ch: 'A', bg: '#2F4D3E' },
  { ch: 'M', bg: '#5C3A33' },
  { ch: 'R', bg: '#2E3F54' },
  { ch: 'S', bg: '#5A4A2F' },
] as const;

const GROUP_SLOT_COUNT = 10;
const GROUP_FILLED_SLOTS = 7;

function SectionSpecHeader({
  label,
  readout,
  accentColor,
  onPressReadout,
  theme,
}: {
  label: string;
  readout?: string;
  accentColor?: string;
  onPressReadout?: () => void;
  theme: ThemePalette;
}) {
  const ruleColor = theme.isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(30, 27, 24, 0.09)';
  return (
    <View style={styles.sectionHeaderRow}>
      <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
        {label}
      </Text>
      <View style={[styles.sectionRule, { backgroundColor: ruleColor }]} />
      {readout ? (
        onPressReadout ? (
          <TouchableOpacity
            onPress={() => {
              hapticLight();
              onPressReadout();
            }}
            hitSlop={8}
            style={styles.readoutBtn}
          >
            <Text
              style={[
                styles.sectionReadout,
                { color: accentColor ?? theme.textSecondary },
              ]}
            >
              {readout}
            </Text>
            <ChevronRight
              size={11}
              color={accentColor ?? theme.textSecondary}
              strokeWidth={2.5}
            />
          </TouchableOpacity>
        ) : (
          <Text
            style={[
              styles.sectionReadout,
              { color: accentColor ?? theme.textMuted },
            ]}
          >
            {readout}
          </Text>
        )
      ) : null}
    </View>
  );
}

/**
 * Tactile 3D Braun hardware pressable shell matching Pick a Mode.
 */
function KeycapPressShell({
  bgTop,
  bgBottom,
  ledge,
  border,
  bevel,
  style,
  radius = 22,
  ledgeHeight = 5,
  onPress,
  isDark,
  children,
}: {
  bgTop: string;
  bgBottom: string;
  ledge: string;
  border: string;
  bevel: string;
  style?: object;
  radius?: number;
  ledgeHeight?: number;
  onPress?: () => void;
  isDark: boolean;
  children: React.ReactNode;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `rk2-surf-${uid}`;
  const [press] = useState(() => new Animated.Value(0));

  const handleIn = () => {
    if (!onPress) return;
    hapticLight();
    Animated.timing(press, {
      toValue: 1,
      duration: 50,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };
  const handleOut = () => {
    if (!onPress) return;
    Animated.spring(press, {
      toValue: 0,
      damping: 12,
      stiffness: 380,
      useNativeDriver: true,
    }).start();
  };

  const translateY = press.interpolate({
    inputRange: [0, 1],
    outputRange: [0, Math.min(4, ledgeHeight - 1)],
  });
  const scale = press.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.985],
  });

  const inner = (
    <>
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={bgTop} stopOpacity="1" />
            <Stop offset="100%" stopColor={bgBottom} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradId})`} />
      </Svg>
      <Image
        source={RUG_TEXTURE}
        resizeMode="cover"
        style={[StyleSheet.absoluteFill, { opacity: isDark ? 0.036 : 0.022 }]}
        pointerEvents="none"
      />
      {children}
    </>
  );

  return (
    <View
      style={{
        borderRadius: radius + 1,
        paddingBottom: ledgeHeight,
        backgroundColor: ledge,
      }}
    >
      <Animated.View style={{ transform: [{ translateY }, { scale }] }}>
        {onPress ? (
          <Pressable
            onPressIn={handleIn}
            onPressOut={handleOut}
            onPress={() => {
              hapticMedium();
              onPress();
            }}
            style={[
              styles.cardBase,
              {
                borderRadius: radius,
                borderColor: border,
                borderTopColor: bevel,
              },
              style,
            ]}
          >
            {inner}
          </Pressable>
        ) : (
          <View
            style={[
              styles.cardBase,
              {
                borderRadius: radius,
                borderColor: border,
                borderTopColor: bevel,
              },
              style,
            ]}
          >
            {inner}
          </View>
        )}
      </Animated.View>
    </View>
  );
}

/**
 * Centerpiece Multiplayer Arena Stage:
 * Moody spotlighted tactical floor with the Knight standing ready, flanked by
 * live rival medallions and subtle breathing hover so RANK opens like a real
 * competitive game lobby rather than a list of flat banners.
 */
function ArenaHeroStage({
  isDark,
  liveRp,
  tierLabel,
  onlineCount,
  accent,
  emerald,
  mascotFloat,
  pulseOpacity,
  textPrimary,
  textMuted,
}: {
  isDark: boolean;
  liveRp: number;
  tierLabel: string;
  onlineCount: number;
  accent: string;
  emerald: string;
  mascotFloat: Animated.Value;
  pulseOpacity: Animated.AnimatedInterpolation<number>;
  textPrimary: string;
  textMuted: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const spotId = `ar-spot-${uid}`;
  const gridStroke = isDark
    ? 'rgba(244, 240, 232, 0.045)'
    : 'rgba(30, 27, 24, 0.05)';
  const ringStroke = isDark
    ? 'rgba(244, 240, 232, 0.14)'
    : 'rgba(30, 27, 24, 0.14)';

  return (
    <View style={styles.arenaStage}>
      <Svg
        width="100%"
        height={176}
        viewBox="0 0 360 176"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={spotId} cx="50%" cy="56%" rx="48%" ry="46%">
            <Stop
              offset="0%"
              stopColor={accent}
              stopOpacity={isDark ? '0.2' : '0.12'}
            />
            <Stop
              offset="62%"
              stopColor={isDark ? '#1A171E' : '#DED4C8'}
              stopOpacity={isDark ? '0.22' : '0.16'}
            />
            <Stop offset="100%" stopColor={accent} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="360" height="176" fill={`url(#${spotId})`} />

        {/* Subtle tactical arena crosshairs & isometric floor lines */}
        <Line x1="180" y1="8" x2="180" y2="168" stroke={gridStroke} strokeWidth="1" />
        <Line x1="20" y1="126" x2="340" y2="126" stroke={gridStroke} strokeWidth="1" />
        <Ellipse
          cx="180"
          cy="132"
          rx="128"
          ry="28"
          fill="none"
          stroke={gridStroke}
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <Ellipse
          cx="180"
          cy="132"
          rx="84"
          ry="18"
          fill={isDark ? 'rgba(0,0,0,0.28)' : 'rgba(30,27,24,0.06)'}
          stroke={ringStroke}
          strokeWidth="1"
        />
        <Ellipse
          cx="180"
          cy="132"
          rx="48"
          ry="10"
          fill={isDark ? '#050507' : '#C7BCB0'}
          fillOpacity={isDark ? 0.65 : 0.45}
        />
      </Svg>

      {/* Live players pill top-center */}
      <View
        style={[
          styles.arenaLivePill,
          {
            backgroundColor: isDark
              ? 'rgba(18, 17, 22, 0.88)'
              : 'rgba(250, 248, 244, 0.9)',
            borderColor: isDark
              ? 'rgba(79, 179, 128, 0.34)'
              : 'rgba(46, 125, 79, 0.28)',
          },
        ]}
      >
        <Animated.View
          style={[
            styles.liveDot,
            { backgroundColor: emerald, opacity: pulseOpacity },
          ]}
        />
        <Text style={[styles.arenaLiveText, { color: emerald }]}>
          {`${onlineCount} IN ARENA`}
        </Text>
      </View>

      {/* Three-slot multiplayer lobby stage: Rival L · Knight Center · Rival R */}
      <View style={styles.stageSlots}>
        {/* Left Rival Slot */}
        <View style={styles.rivalSlot}>
          <View
            style={[
              styles.rivalMedallion,
              {
                backgroundColor: isDark ? '#191820' : '#F6F1EA',
                borderColor: isDark ? '#322F3D' : '#D9CFC2',
              },
            ]}
          >
            <Text style={[styles.rivalInitial, { color: '#D9A441' }]}>R</Text>
          </View>
          <Text style={[styles.rivalName, { color: textPrimary }]} numberOfLines={1}>
            Raghav
          </Text>
          <Text style={[styles.rivalRp, { color: textMuted }]}>1,846 RP</Text>
        </View>

        {/* Center: Player Knight */}
        <View style={styles.playerCenterSlot}>
          <Animated.View style={{ transform: [{ translateY: mascotFloat }] }}>
            <CharacterMascot size={108} />
          </Animated.View>
          <View
            style={[
              styles.playerTag,
              {
                backgroundColor: isDark ? '#F4F0E8' : '#1E1B18',
              },
            ]}
          >
            <Text
              style={[
                styles.playerTagText,
                { color: isDark ? '#141215' : '#FAF8F4' },
              ]}
            >
              {`${tierLabel} · ${liveRp.toLocaleString('en-US')}`}
            </Text>
          </View>
        </View>

        {/* Right Rival Slot */}
        <View style={styles.rivalSlot}>
          <View
            style={[
              styles.rivalMedallion,
              {
                backgroundColor: isDark ? '#191820' : '#F6F1EA',
                borderColor: isDark ? '#322F3D' : '#D9CFC2',
              },
            ]}
          >
            <Text style={[styles.rivalInitial, { color: '#B9C0C8' }]}>A</Text>
          </View>
          <Text style={[styles.rivalName, { color: textPrimary }]} numberOfLines={1}>
            Ananya
          </Text>
          <Text style={[styles.rivalRp, { color: textMuted }]}>1,794 RP</Text>
        </View>
      </View>
    </View>
  );
}

/**
 * 3-step visual Championship Podium replacing a flat top-3 text list.
 */
function SeasonPodium({
  isDark,
  textPrimary,
  textMuted,
}: {
  isDark: boolean;
  textPrimary: string;
  textMuted: string;
}) {
  const first = WEEKLY_LEADERBOARD_TOP[0];
  const second = WEEKLY_LEADERBOARD_TOP[1];
  const third = WEEKLY_LEADERBOARD_TOP[2];

  const columns = [
    {
      entry: second,
      color: isDark ? '#B9C0C8' : '#7E858E',
      stepHeight: 54,
      initial: 'A',
      isFirst: false,
    },
    {
      entry: first,
      color: '#D9A441',
      stepHeight: 74,
      initial: 'R',
      isFirst: true,
    },
    {
      entry: third,
      color: '#C07A55',
      stepHeight: 42,
      initial: 'K',
      isFirst: false,
    },
  ];

  return (
    <View style={styles.podiumRow}>
      {columns.map((col) => (
        <View key={col.entry.handle} style={styles.podiumCol}>
          {col.isFirst ? (
            <Crown
              size={14}
              color={col.color}
              strokeWidth={2.4}
              style={styles.podiumCrown}
            />
          ) : (
            <View style={styles.podiumCrownSpacer} />
          )}

          <View
            style={[
              styles.podiumAvatar,
              col.isFirst && styles.podiumAvatarFirst,
              {
                backgroundColor: isDark ? '#1B1A22' : '#FFFFFF',
                borderColor: col.color,
              },
            ]}
          >
            <Text style={[styles.podiumInitial, { color: col.color }]}>
              {col.initial}
            </Text>
          </View>

          <Text
            style={[styles.podiumName, { color: textPrimary }]}
            numberOfLines={1}
          >
            {col.entry.name.split(' ')[0]}
          </Text>
          <Text style={[styles.podiumRp, { color: textMuted }]}>
            {col.entry.rp.toLocaleString('en-US')}
          </Text>

          <View
            style={[
              styles.podiumBlock,
              {
                height: col.stepHeight,
                backgroundColor: isDark ? '#1A1920' : '#EAE2D7',
                borderColor: col.isFirst
                  ? 'rgba(217, 164, 65, 0.36)'
                  : isDark
                    ? '#2A2833'
                    : '#D5CBBF',
              },
            ]}
          >
            <Text style={[styles.podiumRankNum, { color: col.color }]}>
              {col.entry.rank}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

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

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [reminded, setReminded] = useState(() => loadSprintReminderEnabled());
  const [lbOpen, setLbOpen] = useState(false);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [emeraldPulse] = useState(() => new Animated.Value(0));
  const [mascotFloat] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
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
    const fLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(mascotFloat, {
          toValue: -5,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(mascotFloat, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    pLoop.start();
    fLoop.start();
    return () => {
      pLoop.stop();
      fLoop.stop();
    };
  }, [emeraldPulse, mascotFloat]);

  const pulseOpacity = emeraldPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 1],
  });

  const sprintClock = getSprintClockState(nowMs);
  const resetLabel = getSundayResetLabel(nowMs);
  const tierLabel = getTierBadgeLabel(liveRp);
  const leagueRank = getWeeklyLeagueRank(liveRp);
  const arenaOnlineCount = 340 + (Math.floor(nowMs / 10000) % 9);

  const bg = isDark ? '#0A0A0C' : '#E7DED7';
  const darkTop = isDark ? '#1E1D24' : '#FCF9F4';
  const darkBot = isDark ? '#15141A' : '#EFE9E0';
  const darkLedge = isDark ? '#070709' : '#C9C0B3';
  const darkBorder = isDark ? '#2B2934' : '#DCD3C6';
  const darkBevel = isDark ? '#43404F' : '#FFFFFF';

  const heroTop = isDark ? '#F6F2EA' : '#262320';
  const heroBot = isDark ? '#EBE4D8' : '#181614';
  const heroLedge = isDark ? '#ADA291' : '#090807';
  const heroBorder = isDark ? '#E1D9CC' : '#332E2B';
  const heroBevel = isDark ? '#FFFFFF' : '#4E4743';
  const heroTitleInk = isDark ? '#141215' : '#FAF8F4';
  const heroSubInk = isDark ? '#5C544B' : '#B8B0A6';
  const heroAccent = isDark ? '#A64D42' : '#DF8B80';

  const emerald = isDark ? '#4FB380' : '#2E7D4F';
  const crimson = isDark ? '#CC6D62' : '#9E473D';
  const amber = theme.accentWarm;

  const deltaPositive = todayDelta >= 0;
  const deltaText = `${deltaPositive ? '+' : '−'}${Math.abs(todayDelta)} today`;

  const promoProgress = Math.max(0.12, Math.min(1, (100 - leagueRank) / 90));

  const handleSprintCta = () => {
    if (sprintClock.windowState === 'live') {
      hapticMedium();
      onEnterSprint();
      return;
    }
    if (sprintClock.windowState === 'results') {
      hapticLight();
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
        style={[StyleSheet.absoluteFill, { opacity: isDark ? 0.032 : 0.02 }]}
        pointerEvents="none"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 14) + 6,
            paddingBottom: Math.max(insets.bottom, 12) + 112,
          },
        ]}
      >
        {/* 1. Compact Game HUD Header */}
        <View style={styles.hudHeader}>
          <View style={styles.hudLeft}>
            <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
              RANK
            </Text>
            <View
              style={[
                styles.deltaBadge,
                {
                  backgroundColor: deltaPositive
                    ? isDark
                      ? 'rgba(79, 179, 128, 0.14)'
                      : 'rgba(46, 125, 79, 0.12)'
                    : isDark
                      ? 'rgba(204, 109, 98, 0.14)'
                      : 'rgba(158, 71, 61, 0.12)',
                },
              ]}
            >
              <Text
                style={[
                  styles.deltaBadgeText,
                  { color: deltaPositive ? emerald : crimson },
                ]}
              >
                {deltaText}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => {
              hapticLight();
              setLbOpen(true);
            }}
            activeOpacity={0.75}
            style={[
              styles.weeklyPill,
              {
                backgroundColor: isDark ? '#17161B' : '#FAF8F4',
                borderColor: darkBorder,
              },
            ]}
          >
            <View style={[styles.weeklyDot, { backgroundColor: amber }]} />
            <Text style={[styles.weeklyText, { color: theme.textPrimary }]}>
              {`Weekly · #${leagueRank}`}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Sub-HUD League & Reset Line */}
        <View style={styles.subHudLine}>
          <Text style={[styles.subHudText, { color: theme.textSecondary }]}>
            {`${tierLabel} · ${liveRp.toLocaleString('en-US')} RP`}
          </Text>
          <Text style={[styles.subHudReset, { color: theme.textMuted }]}>
            {resetLabel}
          </Text>
        </View>

        {/* 2. Living Multiplayer Arena Stage (Knight vs Live Rivals) */}
        <ArenaHeroStage
          isDark={isDark}
          liveRp={liveRp}
          tierLabel={tierLabel}
          onlineCount={arenaOnlineCount}
          accent={crimson}
          emerald={emerald}
          mascotFloat={mascotFloat}
          pulseOpacity={pulseOpacity}
          textPrimary={theme.textPrimary}
          textMuted={theme.textMuted}
        />

        {/* 3. LIVE ARENA — Perforated Cream Tournament Ticket (9 PM Sprint) */}
        <View style={styles.section}>
          <SectionSpecHeader
            label="LIVE ARENA"
            readout={sprintClock.windowState === 'live' ? 'LIVE NOW' : '21:00 IST'}
            accentColor={sprintClock.windowState === 'live' ? emerald : crimson}
            theme={theme}
          />
          <KeycapPressShell
            bgTop={heroTop}
            bgBottom={heroBot}
            ledge={heroLedge}
            border={heroBorder}
            bevel={heroBevel}
            radius={22}
            ledgeHeight={6}
            style={styles.ticketCard}
            isDark={isDark}
            onPress={handleSprintCta}
          >
            {/* Perforated ticket notches */}
            <View
              style={[styles.ticketNotchLeft, { backgroundColor: bg }]}
              pointerEvents="none"
            />
            <View
              style={[styles.ticketNotchRight, { backgroundColor: bg }]}
              pointerEvents="none"
            />

            <View style={styles.ticketTopRow}>
              <Text style={[styles.cardKicker, { color: heroAccent }]}>
                NIGHTLY DROP · ±RP (K=36)
              </Text>
              <Text style={[styles.ticketBadge, { color: heroSubInk }]}>
                25 Qs
              </Text>
            </View>

            <View style={styles.ticketBodyRow}>
              <View style={styles.ticketLeft}>
                <Text style={[styles.sprintTitle, { color: heroTitleInk }]}>
                  9 PM Sprint
                </Text>
                <Text style={[styles.sprintSub, { color: heroSubInk }]}>
                  {sprintClock.subLabel}
                </Text>
              </View>

              <Text style={[styles.sprintTimer, { color: heroTitleInk }]}>
                {sprintClock.countdown}
              </Text>
            </View>

            {/* Perforated dashed seam */}
            <View
              style={[
                styles.ticketSeam,
                {
                  borderTopColor: isDark
                    ? 'rgba(20, 18, 21, 0.14)'
                    : 'rgba(250, 248, 244, 0.18)',
                },
              ]}
            />

            <View style={styles.ticketActionBar}>
              <Text style={[styles.ticketActionHint, { color: heroSubInk }]}>
                {sprintClock.windowState === 'live'
                  ? 'Arena gate open — join before close'
                  : sprintClock.windowState === 'results'
                    ? 'See final standings & RP shifts'
                    : reminded
                      ? 'Reminder set locally for 21:00 IST'
                      : 'Global nightly clash · identical PYQs'}
              </Text>

              <View
                style={[
                  styles.ctaLedge,
                  {
                    backgroundColor:
                      sprintClock.windowState === 'live'
                        ? '#1C5735'
                        : isDark
                          ? '#080709'
                          : '#C7BEB2',
                  },
                ]}
              >
                <View
                  style={[
                    styles.ctaPill,
                    {
                      backgroundColor:
                        sprintClock.windowState === 'live'
                          ? '#2E7D4F'
                          : reminded && sprintClock.windowState === 'upcoming'
                            ? isDark
                              ? '#2B282E'
                              : '#EAE2D7'
                            : isDark
                              ? '#181619'
                              : '#FAF8F4',
                      borderColor:
                        sprintClock.windowState === 'live'
                          ? '#4FB380'
                          : isDark
                            ? '#332F38'
                            : '#FFFFFF',
                    },
                  ]}
                >
                  {sprintClock.windowState === 'upcoming' ? (
                    reminded ? (
                      <>
                        <Check
                          size={12}
                          color={isDark ? '#FAF8F4' : '#1E1B18'}
                          strokeWidth={2.6}
                        />
                        <Text
                          style={[
                            styles.ctaText,
                            { color: isDark ? '#FAF8F4' : '#1E1B18' },
                          ]}
                        >
                          Reminded
                        </Text>
                      </>
                    ) : (
                      <>
                        <Bell
                          size={12}
                          color={isDark ? '#FAF8F4' : '#1E1B18'}
                          strokeWidth={2.3}
                        />
                        <Text
                          style={[
                            styles.ctaText,
                            { color: isDark ? '#FAF8F4' : '#1E1B18' },
                          ]}
                        >
                          Remind
                        </Text>
                      </>
                    )
                  ) : sprintClock.windowState === 'live' ? (
                    <>
                      <Text style={[styles.ctaText, { color: '#FAF8F4' }]}>
                        Enter
                      </Text>
                      <ArrowRight size={12} color="#FAF8F4" strokeWidth={2.5} />
                    </>
                  ) : (
                    <>
                      <Text
                        style={[
                          styles.ctaText,
                          { color: isDark ? '#FAF8F4' : '#1E1B18' },
                        ]}
                      >
                        Results
                      </Text>
                      <ArrowRight
                        size={12}
                        color={isDark ? '#FAF8F4' : '#1E1B18'}
                        strokeWidth={2.5}
                      />
                    </>
                  )}
                </View>
              </View>
            </View>
          </KeycapPressShell>
        </View>

        {/* 4. MULTIPLAYER BATTLE CARDS (Live VS Preview & 10-Slot Room Meter) */}
        <View style={styles.section}>
          <SectionSpecHeader label="MULTIPLAYER" readout="RATED ARENA" theme={theme} />

          <View style={styles.multiRow}>
            {/* Left: 1v1 Duel */}
            <View style={styles.flexOne}>
              <KeycapPressShell
                bgTop={darkTop}
                bgBottom={darkBot}
                ledge={darkLedge}
                border={
                  isDark
                    ? 'rgba(204, 109, 98, 0.28)'
                    : 'rgba(158, 71, 61, 0.22)'
                }
                bevel={darkBevel}
                style={styles.multiCard}
                isDark={isDark}
                onPress={onStartDuel}
              >
                <View style={styles.multiHeaderRow}>
                  <Text style={[styles.cardKicker, { color: crimson }]}>
                    ±RP · K=32
                  </Text>
                  <Swords size={14} color={crimson} strokeWidth={2.2} />
                </View>

                {/* Live VS Matchup Preview */}
                <View style={styles.vsPreview}>
                  <View
                    style={[
                      styles.vsNode,
                      {
                        backgroundColor: isDark ? '#F4F0E8' : '#1E1B18',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.vsNodeText,
                        { color: isDark ? '#141215' : '#FAF8F4' },
                      ]}
                    >
                      Y
                    </Text>
                  </View>
                  <Text style={[styles.vsLabel, { color: theme.textMuted }]}>
                    VS
                  </Text>
                  <Animated.View
                    style={[
                      styles.vsNode,
                      styles.vsMystery,
                      {
                        borderColor: crimson,
                        opacity: pulseOpacity,
                      },
                    ]}
                  >
                    <Text style={[styles.vsMysteryText, { color: crimson }]}>
                      ?
                    </Text>
                  </Animated.View>
                </View>

                <View style={styles.multiBottom}>
                  <Text
                    style={[styles.multiTitle, { color: theme.textPrimary }]}
                  >
                    1v1 Duel
                  </Text>
                  <View
                    style={[
                      styles.ctaLedge,
                      { backgroundColor: isDark ? '#5C2721' : '#7A352D' },
                    ]}
                  >
                    <View
                      style={[
                        styles.ctaPill,
                        {
                          backgroundColor: crimson,
                          borderColor: isDark ? '#DF8B80' : '#B85A4F',
                        },
                      ]}
                    >
                      <Text style={[styles.ctaText, { color: '#FAF8F4' }]}>
                        Fight
                      </Text>
                      <ArrowRight size={12} color="#FAF8F4" strokeWidth={2.5} />
                    </View>
                  </View>
                </View>
              </KeycapPressShell>
            </View>

            {/* Right: Group Fight */}
            <View style={styles.flexOne}>
              <KeycapPressShell
                bgTop={darkTop}
                bgBottom={darkBot}
                ledge={darkLedge}
                border={
                  isDark
                    ? 'rgba(245, 158, 11, 0.28)'
                    : 'rgba(217, 119, 6, 0.22)'
                }
                bevel={darkBevel}
                style={styles.multiCard}
                isDark={isDark}
                onPress={() => setGroupModalOpen(true)}
              >
                <View style={styles.multiHeaderRow}>
                  <Text style={[styles.cardKicker, { color: amber }]}>
                    ±RP · K=28
                  </Text>
                  <Users size={14} color={amber} strokeWidth={2.2} />
                </View>

                {/* Live 10-slot room occupancy meter */}
                <View style={styles.slotMeterWrap}>
                  <View style={styles.slotGrid}>
                    {Array.from({ length: GROUP_SLOT_COUNT }, (_, idx) => {
                      const filled = idx < GROUP_FILLED_SLOTS;
                      return (
                        <View
                          key={`sl-${idx}`}
                          style={[
                            styles.slotDot,
                            {
                              backgroundColor: filled
                                ? amber
                                : isDark
                                  ? '#2C2A35'
                                  : '#DDD4C8',
                              opacity: filled ? 0.92 : 0.7,
                            },
                          ]}
                        />
                      );
                    })}
                  </View>
                  <Text style={[styles.slotCaption, { color: theme.textMuted }]}>
                    {`${GROUP_FILLED_SLOTS}/${GROUP_SLOT_COUNT} live · code`}
                  </Text>
                </View>

                <View style={styles.multiBottom}>
                  <Text
                    style={[styles.multiTitle, { color: theme.textPrimary }]}
                  >
                    Group Fight
                  </Text>
                  <View
                    style={[
                      styles.ctaLedge,
                      { backgroundColor: isDark ? '#0D0C10' : '#CFC6B9' },
                    ]}
                  >
                    <View
                      style={[
                        styles.ctaPill,
                        {
                          backgroundColor: isDark ? '#27252E' : '#FFFFFF',
                          borderColor: isDark ? '#3B3845' : '#DDD5C9',
                        },
                      ]}
                    >
                      <Text
                        style={[styles.ctaText, { color: theme.textPrimary }]}
                      >
                        Join
                      </Text>
                      <ArrowRight
                        size={12}
                        color={theme.textPrimary}
                        strokeWidth={2.5}
                      />
                    </View>
                  </View>
                </View>
              </KeycapPressShell>
            </View>
          </View>
        </View>

        {/* 5. QUIET PRESENCE — Compact Live Squad Bar (Study Room #142) */}
        <View style={styles.section}>
          <SectionSpecHeader
            label="QUIET PRESENCE"
            readout="NO RP"
            accentColor={emerald}
            theme={theme}
          />
          <KeycapPressShell
            bgTop={darkTop}
            bgBottom={darkBot}
            ledge={darkLedge}
            border={
              isDark ? 'rgba(79, 179, 128, 0.24)' : 'rgba(46, 125, 79, 0.18)'
            }
            bevel={darkBevel}
            radius={20}
            ledgeHeight={4}
            style={styles.squadBar}
            isDark={isDark}
            onPress={onEnterStudyRoom}
          >
            <View style={styles.squadLeft}>
              <View style={styles.pulseKickerRow}>
                <Animated.View
                  style={[
                    styles.pulseDot,
                    { backgroundColor: emerald, opacity: pulseOpacity },
                  ]}
                />
                <Text style={[styles.cardKicker, { color: emerald }]}>
                  {`${STUDY_ROOM_ONLINE_COUNT} STUDYING NOW · CHILL`}
                </Text>
              </View>
              <Text style={[styles.quietTitle, { color: theme.textPrimary }]}>
                {`Study Room #${STUDY_ROOM_ID}`}
              </Text>
              <Text style={[styles.quietSub, { color: theme.textSecondary }]}>
                Silent timer + #pyq chat
              </Text>
            </View>

            <View style={styles.squadRight}>
              <View style={styles.avatarStack}>
                {ROOM_PEER_INITIALS.map((p, idx) => (
                  <View
                    key={p.ch}
                    style={[
                      styles.stackAvatar,
                      {
                        backgroundColor: p.bg,
                        marginLeft: idx === 0 ? 0 : -8,
                        borderColor: isDark ? '#18171D' : '#FAF8F4',
                      },
                    ]}
                  >
                    <Text style={styles.stackAvatarText}>{p.ch}</Text>
                  </View>
                ))}
              </View>

              <View
                style={[
                  styles.ctaLedge,
                  styles.alignEnd,
                  { backgroundColor: isDark ? '#0D0C10' : '#CFC6B9' },
                ]}
              >
                <View
                  style={[
                    styles.ctaPill,
                    {
                      backgroundColor: isDark ? '#27252E' : '#FFFFFF',
                      borderColor: isDark ? '#3B3845' : '#DDD5C9',
                    },
                  ]}
                >
                  <Text style={[styles.ctaText, { color: theme.textPrimary }]}>
                    Enter
                  </Text>
                  <ArrowRight
                    size={12}
                    color={theme.textPrimary}
                    strokeWidth={2.5}
                  />
                </View>
              </View>
            </View>
          </KeycapPressShell>
        </View>

        {/* 6. LEADERBOARD — 3-Step Championship Podium + Pinned You Track */}
        <View style={styles.section}>
          <SectionSpecHeader
            label="LEADERBOARD"
            readout="View All"
            accentColor={theme.textSecondary}
            onPressReadout={() => setLbOpen(true)}
            theme={theme}
          />
          <View
            style={[
              styles.podiumCard,
              {
                backgroundColor: isDark ? '#131217' : '#FAF8F4',
                borderColor: darkBorder,
              },
            ]}
          >
            <SeasonPodium
              isDark={isDark}
              textPrimary={theme.textPrimary}
              textMuted={theme.textMuted}
            />

            <View
              style={[
                styles.podiumDivider,
                {
                  borderTopColor: isDark
                    ? 'rgba(255, 255, 255, 0.1)'
                    : 'rgba(30, 27, 24, 0.1)',
                },
              ]}
            />

            {/* Pinned You Row with mini league progress */}
            <View
              style={[
                styles.youBar,
                {
                  backgroundColor: isDark
                    ? 'rgba(244, 240, 232, 0.065)'
                    : 'rgba(30, 27, 24, 0.05)',
                  borderColor: isDark
                    ? 'rgba(244, 240, 232, 0.2)'
                    : 'rgba(30, 27, 24, 0.18)',
                },
              ]}
            >
              <View style={styles.youBarTop}>
                <Text style={[styles.youRank, { color: amber }]}>
                  {`#${leagueRank}`}
                </Text>
                <View style={styles.youMeta}>
                  <Text style={[styles.youName, { color: theme.textPrimary }]}>
                    You
                  </Text>
                  <Text style={[styles.youTier, { color: theme.textSecondary }]}>
                    {tierLabel}
                  </Text>
                </View>
                <Text style={[styles.youRp, { color: theme.textPrimary }]}>
                  {liveRp.toLocaleString('en-US')}
                </Text>
              </View>
              <View
                style={[
                  styles.promoTrack,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.08)'
                      : 'rgba(30,27,24,0.09)',
                  },
                ]}
              >
                <View
                  style={[
                    styles.promoFill,
                    {
                      width: `${Math.round(promoProgress * 100)}%`,
                      backgroundColor: amber,
                    },
                  ]}
                />
              </View>
            </View>
          </View>
        </View>

        {/* 7. Footer micro-caption */}
        <Text style={[styles.footerCaption, { color: theme.textMuted }]}>
          Only 1v1, Group Fights & 9 PM Sprint affect your RP
        </Text>
      </ScrollView>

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
  scrollContent: {
    paddingHorizontal: 18,
    gap: 15,
  },
  hudHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hudLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 27,
    letterSpacing: -0.7,
    lineHeight: 32,
  },
  deltaBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  deltaBadgeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  weeklyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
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
  subHudLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: -9,
    paddingHorizontal: 2,
  },
  subHudText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    letterSpacing: 0.4,
    fontVariant: ['tabular-nums'],
  },
  subHudReset: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },

  /* Living Arena Hero Stage */
  arenaStage: {
    height: 176,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    paddingBottom: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  arenaLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    zIndex: 3,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  arenaLiveText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.1,
    fontVariant: ['tabular-nums'],
  },
  stageSlots: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    marginBottom: 2,
  },
  rivalSlot: {
    width: 82,
    alignItems: 'center',
    gap: 3,
    paddingBottom: 14,
  },
  rivalMedallion: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  rivalInitial: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16,
  },
  rivalName: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
  },
  rivalRp: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  playerCenterSlot: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  playerTag: {
    marginTop: -6,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
  },
  playerTagText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10,
    letterSpacing: 0.7,
    fontVariant: ['tabular-nums'],
  },

  section: {
    gap: 9,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 2,
  },
  sectionEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.5,
  },
  sectionRule: {
    flex: 1,
    height: 1,
  },
  sectionReadout: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 0.9,
    fontVariant: ['tabular-nums'],
  },
  readoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  cardBase: {
    borderWidth: 1,
    borderTopWidth: 1.5,
    overflow: 'hidden',
    position: 'relative',
  },

  /* Perforated Cream Tournament Ticket */
  ticketCard: {
    paddingHorizontal: 18,
    paddingVertical: 15,
    gap: 10,
  },
  ticketNotchLeft: {
    position: 'absolute',
    left: -9,
    top: '57%',
    width: 18,
    height: 18,
    borderRadius: 9,
    zIndex: 4,
  },
  ticketNotchRight: {
    position: 'absolute',
    right: -9,
    top: '57%',
    width: 18,
    height: 18,
    borderRadius: 9,
    zIndex: 4,
  },
  ticketTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  cardKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.05,
    lineHeight: 13,
  },
  ticketBadge: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
  },
  ticketBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    zIndex: 2,
  },
  ticketLeft: {
    flex: 1,
    gap: 2,
  },
  sprintTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 21,
    letterSpacing: -0.5,
    lineHeight: 25,
  },
  sprintSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    lineHeight: 15,
  },
  sprintTimer: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 23,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  ticketSeam: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
    marginTop: 2,
    marginHorizontal: 4,
  },
  ticketActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    zIndex: 2,
  },
  ticketActionHint: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
  },
  ctaLedge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingBottom: 2.5,
  },
  alignEnd: {
    alignSelf: 'flex-end',
  },
  ctaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 29,
    paddingHorizontal: 13,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  ctaText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    lineHeight: 15,
  },

  /* Multiplayer Battle Cards */
  multiRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 11,
  },
  flexOne: {
    flex: 1,
  },
  multiCard: {
    minHeight: 156,
    paddingHorizontal: 14,
    paddingVertical: 14,
    justifyContent: 'space-between',
    gap: 10,
  },
  multiHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  vsPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  vsNode: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsNodeText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
  },
  vsLabel: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10,
    letterSpacing: 1,
  },
  vsMystery: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  vsMysteryText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
  },
  slotMeterWrap: {
    gap: 6,
  },
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    maxWidth: 96,
  },
  slotDot: {
    width: 11,
    height: 11,
    borderRadius: 3.5,
  },
  slotCaption: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  multiBottom: {
    gap: 9,
  },
  multiTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    letterSpacing: -0.4,
    lineHeight: 20,
  },

  /* Quiet Presence Squad Bar */
  squadBar: {
    paddingHorizontal: 15,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  squadLeft: {
    flex: 1,
    gap: 2,
  },
  pulseKickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pulseDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.25,
  },
  quietTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17,
    letterSpacing: -0.4,
    lineHeight: 21,
    marginTop: 2,
  },
  quietSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    lineHeight: 15,
  },
  squadRight: {
    alignItems: 'flex-end',
    gap: 10,
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stackAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stackAvatarText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10,
    color: '#FAF8F4',
  },

  /* 3-Step Season Podium */
  podiumCard: {
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
    gap: 10,
  },
  podiumRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  podiumCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  podiumCrown: {
    marginBottom: -2,
  },
  podiumCrownSpacer: {
    height: 12,
  },
  podiumAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  podiumAvatarFirst: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
  },
  podiumInitial: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
  },
  podiumName: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  podiumRp: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
    marginBottom: 2,
  },
  podiumBlock: {
    width: '100%',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderWidth: 1,
    borderBottomWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  podiumRankNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  podiumDivider: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
    marginTop: -2,
  },
  youBar: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  youBarTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  youRank: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    width: 36,
    fontVariant: ['tabular-nums'],
  },
  youMeta: {
    flex: 1,
    gap: 1,
  },
  youName: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
  },
  youTier: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 9.5,
    letterSpacing: 0.7,
  },
  youRp: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14.5,
    fontVariant: ['tabular-nums'],
  },
  promoTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  promoFill: {
    height: '100%',
    borderRadius: 2,
  },
  footerCaption: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    textAlign: 'center',
    paddingTop: 2,
  },
});
