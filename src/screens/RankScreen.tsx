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
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { ArrowRight, Bell, Check, ChevronRight } from 'lucide-react-native';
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

function getRankColor(rank: number, isDark: boolean): string {
  if (rank === 1) return '#D9A441';
  if (rank === 2) return isDark ? '#B9C0C8' : '#7E858E';
  if (rank === 3) return '#C07A55';
  return isDark ? '#78716C' : '#8A837C';
}

function SectionRuleHeader({
  label,
  readout,
  onPressReadout,
  accentColor,
  theme,
}: {
  label: string;
  readout?: string;
  onPressReadout?: () => void;
  accentColor?: string;
  theme: ThemePalette;
}) {
  const line = theme.isDark
    ? 'rgba(255, 255, 255, 0.07)'
    : 'rgba(30, 27, 24, 0.08)';
  return (
    <View style={styles.sectionHeaderRow}>
      <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
        {label}
      </Text>
      <View style={[styles.sectionRule, { backgroundColor: line }]} />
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
 * Clean sculpted PBT keycap shell matching Pick a Mode.
 */
function KeycapCard({
  bgTop,
  bgBottom,
  ledge,
  border,
  bevel,
  radius = 22,
  ledgeHeight = 4.5,
  style,
  onPress,
  isDark,
  children,
}: {
  bgTop: string;
  bgBottom: string;
  ledge: string;
  border: string;
  bevel: string;
  radius?: number;
  ledgeHeight?: number;
  style?: object;
  onPress?: () => void;
  isDark: boolean;
  children: React.ReactNode;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `rkm-surf-${uid}`;
  const [press] = useState(() => new Animated.Value(0));

  const pressIn = () => {
    if (!onPress) return;
    hapticLight();
    Animated.timing(press, {
      toValue: 1,
      duration: 50,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };
  const pressOut = () => {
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
    outputRange: [0, Math.min(3.8, ledgeHeight - 0.8)],
  });
  const scale = press.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.986],
  });

  const body = (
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
        style={[StyleSheet.absoluteFill, { opacity: isDark ? 0.032 : 0.02 }]}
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
        <Pressable
          onPressIn={pressIn}
          onPressOut={pressOut}
          onPress={
            onPress
              ? () => {
                  hapticMedium();
                  onPress();
                }
              : undefined
          }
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
          {body}
        </Pressable>
      </Animated.View>
    </View>
  );
}

/** Minimal right-shifted twin keycaps for 1v1 Duel */
function DuelMark({ isDark, accent }: { isDark: boolean; accent: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const glowId = `rkm-dl-${uid}`;
  const ink = isDark ? '#F7F5F2' : '#1E1B18';
  return (
    <Svg
      width={62}
      height={58}
      viewBox="0 0 62 58"
      style={styles.cardMark}
      pointerEvents="none"
    >
      <Defs>
        <RadialGradient id={glowId} cx="62%" cy="46%" rx="55%" ry="55%">
          <Stop offset="0%" stopColor={accent} stopOpacity="0.2" />
          <Stop offset="100%" stopColor={accent} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="62" height="58" fill={`url(#${glowId})`} />
      <G rotation={-10} origin="34, 30">
        <Rect x={10} y={24} width={17} height={17} rx={4.5} fill={ink} fillOpacity={0.08} />
        <Rect
          x={10}
          y={22}
          width={17}
          height={17}
          rx={4.5}
          fill={ink}
          fillOpacity={isDark ? 0.1 : 0.06}
          stroke={ink}
          strokeOpacity={0.18}
          strokeWidth={1}
        />
        <Circle cx={18.5} cy={30.5} r={1.8} fill={ink} fillOpacity={0.28} />
        <Rect x={32} y={16} width={17} height={17} rx={4.5} fill={accent} fillOpacity={0.28} />
        <Rect
          x={32}
          y={14}
          width={17}
          height={17}
          rx={4.5}
          fill={accent}
          fillOpacity={isDark ? 0.34 : 0.24}
          stroke={accent}
          strokeOpacity={0.72}
          strokeWidth={1}
        />
        <Path
          d="M37.5 25.5 L43.5 19.5 M40.2 19.5 H43.5 V22.8"
          stroke={accent}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </G>
    </Svg>
  );
}

/** Minimal right-shifted 2x2 squad keycaps for Group Fight */
function GroupMark({ isDark, accent }: { isDark: boolean; accent: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const glowId = `rkm-gp-${uid}`;
  const ink = isDark ? '#F7F5F2' : '#1E1B18';
  const nodes = [
    { x: 14, y: 15, active: false },
    { x: 32, y: 15, active: true },
    { x: 14, y: 32, active: false },
    { x: 32, y: 32, active: false },
  ];
  return (
    <Svg
      width={62}
      height={58}
      viewBox="0 0 62 58"
      style={styles.cardMark}
      pointerEvents="none"
    >
      <Defs>
        <RadialGradient id={glowId} cx="62%" cy="46%" rx="55%" ry="55%">
          <Stop offset="0%" stopColor={accent} stopOpacity="0.2" />
          <Stop offset="100%" stopColor={accent} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="62" height="58" fill={`url(#${glowId})`} />
      <G rotation={-10} origin="32, 30">
        {nodes.map((n, i) => (
          <G key={`gm-${i}`}>
            <Rect
              x={n.x}
              y={n.y + 1.8}
              width={13.5}
              height={12.5}
              rx={3.6}
              fill={n.active ? accent : ink}
              fillOpacity={n.active ? 0.28 : 0.08}
            />
            <Rect
              x={n.x}
              y={n.y}
              width={13.5}
              height={12.5}
              rx={3.6}
              fill={n.active ? accent : ink}
              fillOpacity={n.active ? (isDark ? 0.34 : 0.24) : isDark ? 0.09 : 0.06}
              stroke={n.active ? accent : ink}
              strokeOpacity={n.active ? 0.72 : 0.16}
              strokeWidth={1}
            />
            <Circle
              cx={n.x + 6.75}
              cy={n.y + 6.25}
              r={n.active ? 1.9 : 1.4}
              fill={n.active ? accent : ink}
              fillOpacity={n.active ? 0.95 : 0.24}
            />
          </G>
        ))}
      </G>
    </Svg>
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
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const heroSpotId = `rkm-spot-${uid}`;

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
          toValue: -4,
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
  const top3 = WEEKLY_LEADERBOARD_TOP.slice(0, 3);

  const bg = isDark ? '#0A0A0C' : '#E7DED7';
  const darkTop = isDark ? '#1D1C22' : '#FCF9F4';
  const darkBot = isDark ? '#141318' : '#EFE9E0';
  const darkLedge = isDark ? '#060608' : '#C9C0B3';
  const darkBorder = isDark ? '#2B2933' : '#DCD3C6';
  const darkBevel = isDark ? '#403D4C' : '#FFFFFF';

  const heroTop = isDark ? '#F6F2EA' : '#262320';
  const heroBot = isDark ? '#ECE6DA' : '#181614';
  const heroLedge = isDark ? '#AFA494' : '#090807';
  const heroBorder = isDark ? '#E2DACD' : '#332E2B';
  const heroBevel = isDark ? '#FFFFFF' : '#4E4743';
  const heroInk = isDark ? '#141215' : '#FAF8F4';
  const heroSub = isDark ? '#5F574E' : '#B8B0A6';
  const heroAccent = isDark ? '#A34A3F' : '#DF8B80';

  const emerald = isDark ? '#4FB380' : '#2E7D4F';
  const crimson = isDark ? '#CC6D62' : '#9E473D';
  const amber = theme.accentWarm;

  const deltaPositive = todayDelta >= 0;
  const deltaText = `${deltaPositive ? '+' : '−'}${Math.abs(todayDelta)} today`;

  const handleSprintPress = () => {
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
        style={[StyleSheet.absoluteFill, { opacity: isDark ? 0.03 : 0.018 }]}
        pointerEvents="none"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 14) + 8,
            paddingBottom: Math.max(insets.bottom, 12) + 112,
          },
        ]}
      >
        {/* 1. Minimal Top Bar: RANK + Weekly pill */}
        <View style={styles.headerRow}>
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
                borderColor: darkBorder,
              },
            ]}
          >
            <View style={[styles.weeklyDot, { backgroundColor: amber }]} />
            <Text style={[styles.weeklyText, { color: theme.textPrimary }]}>
              Weekly
            </Text>
          </TouchableOpacity>
        </View>

        {/* 2. Pure Hero: Centered Knight + Big Tabular RP */}
        <View style={styles.heroBlock}>
          <Svg
            width={260}
            height={170}
            viewBox="0 0 260 170"
            style={styles.heroSpot}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id={heroSpotId} cx="50%" cy="54%" rx="48%" ry="46%">
                <Stop
                  offset="0%"
                  stopColor={isDark ? '#F4F0E8' : '#1E1B18'}
                  stopOpacity={isDark ? '0.075' : '0.05'}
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
              height="170"
              fill={`url(#${heroSpotId})`}
            />
            <Ellipse
              cx="130"
              cy="142"
              rx="42"
              ry="7"
              fill={isDark ? '#030305' : '#C2B7AA'}
              fillOpacity={isDark ? 0.72 : 0.45}
            />
          </Svg>

          <Animated.View style={{ transform: [{ translateY: mascotFloat }] }}>
            <CharacterMascot size={126} />
          </Animated.View>

          <Text style={[styles.heroTier, { color: theme.textSecondary }]}>
            {`${tierLabel}  ·  #${leagueRank} WEEKLY`}
          </Text>

          <View style={styles.heroRpRow}>
            <Text style={[styles.heroRpValue, { color: theme.textPrimary }]}>
              {liveRp.toLocaleString('en-US')}
            </Text>
            <Text style={[styles.heroRpUnit, { color: theme.textMuted }]}>
              RP
            </Text>
          </View>

          <Text style={[styles.heroMetaLine, { color: theme.textMuted }]}>
            <Text style={{ color: deltaPositive ? emerald : crimson }}>
              {deltaText}
            </Text>
            {'  ·  '}
            {resetLabel}
          </Text>
        </View>

        {/* 3. LIVE ARENA — Clean #F4F0E8 Cream Hero Card */}
        <View style={styles.section}>
          <SectionRuleHeader
            label="LIVE ARENA"
            readout={sprintClock.windowState === 'live' ? 'LIVE' : '21:00 IST'}
            accentColor={sprintClock.windowState === 'live' ? emerald : crimson}
            theme={theme}
          />
          <KeycapCard
            bgTop={heroTop}
            bgBottom={heroBot}
            ledge={heroLedge}
            border={heroBorder}
            bevel={heroBevel}
            radius={22}
            ledgeHeight={5}
            style={styles.sprintCard}
            isDark={isDark}
            onPress={handleSprintPress}
          >
            <View style={styles.sprintRow}>
              <View style={styles.sprintLeft}>
                <Text style={[styles.cardKicker, { color: heroAccent }]}>
                  NIGHTLY DROP · ±RP (K=36)
                </Text>
                <Text style={[styles.sprintTitle, { color: heroInk }]}>
                  9 PM Sprint
                </Text>
                <Text style={[styles.sprintTimer, { color: heroSub }]}>
                  {sprintClock.windowState === 'live'
                    ? `Closes in ${sprintClock.countdown}`
                    : `${sprintClock.countdown} to drop`}
                </Text>
              </View>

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
                          Saved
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
          </KeycapCard>
        </View>

        {/* 4. MULTIPLAYER — Two Clean Equal Keycap Squares */}
        <View style={styles.section}>
          <SectionRuleHeader label="MULTIPLAYER" readout="RATED" theme={theme} />
          <View style={styles.multiRow}>
            <View style={styles.flexOne}>
              <KeycapCard
                bgTop={darkTop}
                bgBottom={darkBot}
                ledge={darkLedge}
                border={
                  isDark
                    ? 'rgba(204, 109, 98, 0.24)'
                    : 'rgba(158, 71, 61, 0.2)'
                }
                bevel={darkBevel}
                style={styles.multiCard}
                isDark={isDark}
                onPress={onStartDuel}
              >
                <DuelMark isDark={isDark} accent={crimson} />
                <Text style={[styles.cardKicker, { color: crimson }]}>
                  ±RP · K=32
                </Text>
                <View style={styles.multiBottom}>
                  <Text
                    style={[styles.multiTitle, { color: theme.textPrimary }]}
                  >
                    1v1 Duel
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
                        Fight
                      </Text>
                      <ArrowRight
                        size={12}
                        color={theme.textPrimary}
                        strokeWidth={2.5}
                      />
                    </View>
                  </View>
                </View>
              </KeycapCard>
            </View>

            <View style={styles.flexOne}>
              <KeycapCard
                bgTop={darkTop}
                bgBottom={darkBot}
                ledge={darkLedge}
                border={
                  isDark
                    ? 'rgba(245, 158, 11, 0.24)'
                    : 'rgba(217, 119, 6, 0.2)'
                }
                bevel={darkBevel}
                style={styles.multiCard}
                isDark={isDark}
                onPress={() => setGroupModalOpen(true)}
              >
                <GroupMark isDark={isDark} accent={amber} />
                <Text style={[styles.cardKicker, { color: amber }]}>
                  ±RP · K=28
                </Text>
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
              </KeycapCard>
            </View>
          </View>
        </View>

        {/* 5. QUIET PRESENCE — Slim Single-Row Study Room Card */}
        <View style={styles.section}>
          <SectionRuleHeader
            label="QUIET PRESENCE"
            readout="NO RP"
            accentColor={emerald}
            theme={theme}
          />
          <KeycapCard
            bgTop={darkTop}
            bgBottom={darkBot}
            ledge={darkLedge}
            border={
              isDark ? 'rgba(79, 179, 128, 0.2)' : 'rgba(46, 125, 79, 0.18)'
            }
            bevel={darkBevel}
            radius={20}
            ledgeHeight={4}
            style={styles.quietRow}
            isDark={isDark}
            onPress={onEnterStudyRoom}
          >
            <View style={styles.quietLeft}>
              <View style={styles.pulseRow}>
                <Animated.View
                  style={[
                    styles.pulseDot,
                    { backgroundColor: emerald, opacity: pulseOpacity },
                  ]}
                />
                <Text style={[styles.cardKicker, { color: emerald }]}>
                  {`${STUDY_ROOM_ONLINE_COUNT} STUDYING · CHILL`}
                </Text>
              </View>
              <Text style={[styles.quietTitle, { color: theme.textPrimary }]}>
                {`Study Room #${STUDY_ROOM_ID}`}
              </Text>
              <Text style={[styles.quietSub, { color: theme.textMuted }]}>
                Silent timer + #pyq chat
              </Text>
            </View>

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
          </KeycapCard>
        </View>

        {/* 6. Minimal LEADERBOARD Preview */}
        <View style={styles.section}>
          <SectionRuleHeader
            label="LEADERBOARD"
            readout="View All"
            accentColor={theme.textSecondary}
            onPressReadout={() => setLbOpen(true)}
            theme={theme}
          />
          <View
            style={[
              styles.lbCard,
              {
                backgroundColor: isDark ? '#121116' : '#FAF8F4',
                borderColor: darkBorder,
              },
            ]}
          >
            {top3.map((row, idx) => (
              <View
                key={row.handle}
                style={[
                  styles.lbRow,
                  idx < top3.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: isDark
                      ? 'rgba(255, 255, 255, 0.06)'
                      : 'rgba(30, 27, 24, 0.07)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.lbRank,
                    { color: getRankColor(row.rank, isDark) },
                  ]}
                >
                  {`#${row.rank}`}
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
              </View>
            ))}

            <View
              style={[
                styles.lbDivider,
                {
                  borderTopColor: isDark
                    ? 'rgba(255, 255, 255, 0.1)'
                    : 'rgba(30, 27, 24, 0.1)',
                },
              ]}
            />

            <View
              style={[
                styles.lbRow,
                styles.lbYouRow,
                {
                  backgroundColor: isDark
                    ? 'rgba(244, 240, 232, 0.06)'
                    : 'rgba(30, 27, 24, 0.05)',
                  borderColor: isDark
                    ? 'rgba(244, 240, 232, 0.18)'
                    : 'rgba(30, 27, 24, 0.16)',
                },
              ]}
            >
              <Text style={[styles.lbRank, { color: amber }]}>
                {`#${leagueRank}`}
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
    gap: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 27,
    letterSpacing: -0.7,
    lineHeight: 32,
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
  },

  /* Pure Centered Knight + Giant RP Hero */
  heroBlock: {
    alignItems: 'center',
    paddingTop: 2,
    paddingBottom: 6,
    position: 'relative',
  },
  heroSpot: {
    position: 'absolute',
    top: -12,
  },
  heroTier: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.5,
    marginTop: 6,
  },
  heroRpRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 2,
  },
  heroRpValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 48,
    lineHeight: 54,
    letterSpacing: -1.8,
    fontVariant: ['tabular-nums'],
  },
  heroRpUnit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
    letterSpacing: 1.2,
  },
  heroMetaLine: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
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

  /* Clean Cream 9 PM Sprint Hero Card */
  sprintCard: {
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  sprintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    zIndex: 2,
  },
  sprintLeft: {
    flex: 1,
    gap: 2,
  },
  cardKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.05,
    lineHeight: 13,
  },
  sprintTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 21,
    letterSpacing: -0.5,
    lineHeight: 25,
    marginTop: 2,
  },
  sprintTimer: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  ctaLedge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingBottom: 2.5,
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

  /* Two Equal Multiplayer Keycaps */
  multiRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 11,
  },
  flexOne: {
    flex: 1,
  },
  multiCard: {
    minHeight: 136,
    paddingHorizontal: 15,
    paddingVertical: 15,
    justifyContent: 'space-between',
  },
  cardMark: {
    position: 'absolute',
    top: 28,
    right: -2,
  },
  multiBottom: {
    gap: 10,
    zIndex: 2,
  },
  multiTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    letterSpacing: -0.4,
    lineHeight: 20,
  },

  /* Slim Quiet Presence Row */
  quietRow: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  quietLeft: {
    flex: 1,
    gap: 2,
  },
  pulseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  quietTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    letterSpacing: -0.4,
    lineHeight: 21,
    marginTop: 1,
  },
  quietSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
  },

  /* Minimal Leaderboard Card */
  lbCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 8,
  },
  lbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  lbRank: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
    width: 34,
    fontVariant: ['tabular-nums'],
  },
  lbName: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
  },
  lbRp: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  lbDivider: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
    marginHorizontal: 8,
    marginVertical: 4,
  },
  lbYouRow: {
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 2,
  },
  footerCaption: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    textAlign: 'center',
    paddingTop: 2,
  },
});
