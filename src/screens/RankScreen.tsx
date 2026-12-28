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
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { ArrowRight, Bell, Check, ChevronRight } from 'lucide-react-native';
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

function getMedalColor(rank: number, isDark: boolean): string {
  if (rank === 1) return '#D9A441';
  if (rank === 2) return isDark ? '#B9C0C8' : '#7E858E';
  if (rank === 3) return '#C07A55';
  return isDark ? '#78716C' : '#8A837C';
}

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
    ? 'rgba(255, 255, 255, 0.07)'
    : 'rgba(30, 27, 24, 0.08)';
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
 * Tactile 3D Braun hardware card wrapper matching Pick a Mode's exact surface
 * (keyWell ledge + PBT LinearGradient sheen + woven rug grain + press spring).
 */
function KeycapCard({
  bgTop,
  bgBottom,
  ledge,
  border,
  bevel,
  style,
  onPress,
  children,
  isDark,
}: {
  bgTop: string;
  bgBottom: string;
  ledge: string;
  border: string;
  bevel: string;
  style?: object;
  onPress?: () => void;
  children: React.ReactNode;
  isDark: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `rk-surf-${uid}`;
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
    outputRange: [0, 3.6],
  });
  const scale = press.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.988],
  });

  const content = (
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
        style={[StyleSheet.absoluteFill, { opacity: isDark ? 0.036 : 0.024 }]}
        pointerEvents="none"
      />
      {children}
    </>
  );

  return (
    <View style={[styles.keyWell, { backgroundColor: ledge }]}>
      <Animated.View style={{ transform: [{ translateY }, { scale }] }}>
        {onPress ? (
          <Pressable
            onPressIn={pressIn}
            onPressOut={pressOut}
            onPress={() => {
              hapticMedium();
              onPress();
            }}
            style={[
              styles.cardBase,
              {
                borderColor: border,
                borderTopColor: bevel,
              },
              style,
            ]}
          >
            {content}
          </Pressable>
        ) : (
          <View
            style={[
              styles.cardBase,
              {
                borderColor: border,
                borderTopColor: bevel,
              },
              style,
            ]}
          >
            {content}
          </View>
        )}
      </Animated.View>
    </View>
  );
}

/** Small right-shifted Braun hardware marks (zero overlap with text) */
function SprintDialMark({ isDark, accent }: { isDark: boolean; accent: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const glowId = `sp-g-${uid}`;
  const ink = isDark ? '#141215' : '#FAF8F4';
  const cx = 54;
  const cy = 44;
  return (
    <Svg
      width={98}
      height={88}
      viewBox="0 0 98 88"
      style={styles.sprintMark}
      pointerEvents="none"
    >
      <Defs>
        <RadialGradient id={glowId} cx="60%" cy="48%" rx="55%" ry="55%">
          <Stop offset="0%" stopColor={accent} stopOpacity="0.18" />
          <Stop offset="100%" stopColor={accent} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="98" height="88" fill={`url(#${glowId})`} />
      <Circle cx={cx} cy={cy + 2.5} r={27} fill={ink} fillOpacity={0.14} />
      <Circle
        cx={cx}
        cy={cy}
        r={27}
        fill={ink}
        fillOpacity={0.07}
        stroke={ink}
        strokeOpacity={0.18}
        strokeWidth={1.1}
      />
      <Path
        d={`M${cx} ${cy} L${cx} ${cy - 20} A20 20 0 0 0 ${cx - 17} ${cy + 10} Z`}
        fill={accent}
        fillOpacity={0.28}
      />
      {Array.from({ length: 12 }, (_, idx) => {
        const ang = ((idx / 12) * 360 - 90) * (Math.PI / 180);
        return (
          <Circle
            key={`sp-d-${idx}`}
            cx={cx + Math.cos(ang) * 20}
            cy={cy + Math.sin(ang) * 20}
            r={idx % 3 === 0 ? 1.8 : 1.0}
            fill={idx === 0 || idx === 9 ? accent : ink}
            fillOpacity={idx === 0 || idx === 9 ? 0.85 : 0.25}
          />
        );
      })}
      <Line
        x1={cx}
        y1={cy}
        x2={cx}
        y2={cy - 13}
        stroke={accent}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Line
        x1={cx}
        y1={cy}
        x2={cx - 9}
        y2={cy + 6}
        stroke={ink}
        strokeOpacity={0.55}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Circle cx={cx} cy={cy} r={3} fill={accent} />
    </Svg>
  );
}

function DuelKeysMark({ isDark, accent }: { isDark: boolean; accent: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const glowId = `dl-g-${uid}`;
  const ink = isDark ? '#F7F5F2' : '#1E1B18';
  return (
    <Svg
      width={66}
      height={62}
      viewBox="0 0 66 62"
      style={styles.multiMark}
      pointerEvents="none"
    >
      <Defs>
        <RadialGradient id={glowId} cx="62%" cy="50%" rx="55%" ry="55%">
          <Stop offset="0%" stopColor={accent} stopOpacity="0.22" />
          <Stop offset="100%" stopColor={accent} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="66" height="62" fill={`url(#${glowId})`} />
      <G rotation={-10} origin="36, 32">
        {/* Left tile */}
        <Rect x={12} y={24} width={18} height={18} rx={4.5} fill={ink} fillOpacity={0.08} />
        <Rect
          x={12}
          y={22}
          width={18}
          height={18}
          rx={4.5}
          fill={ink}
          fillOpacity={isDark ? 0.1 : 0.06}
          stroke={ink}
          strokeOpacity={0.18}
          strokeWidth={1}
        />
        <Circle cx={21} cy={31} r={2} fill={ink} fillOpacity={0.3} />
        {/* Right glowing accent tile */}
        <Rect x={35} y={16} width={18} height={18} rx={4.5} fill={accent} fillOpacity={0.28} />
        <Rect
          x={35}
          y={14}
          width={18}
          height={18}
          rx={4.5}
          fill={accent}
          fillOpacity={isDark ? 0.32 : 0.24}
          stroke={accent}
          strokeOpacity={0.7}
          strokeWidth={1}
        />
        <Path
          d="M40.5 26.5 L47.5 19.5 M44 19.5 H47.5 V23"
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

function GroupClusterMark({ isDark, accent }: { isDark: boolean; accent: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const glowId = `gp-g-${uid}`;
  const ink = isDark ? '#F7F5F2' : '#1E1B18';
  const nodes = [
    { x: 14, y: 16, active: false },
    { x: 34, y: 16, active: true },
    { x: 14, y: 34, active: false },
    { x: 34, y: 34, active: false },
  ];
  return (
    <Svg
      width={66}
      height={62}
      viewBox="0 0 66 62"
      style={styles.multiMark}
      pointerEvents="none"
    >
      <Defs>
        <RadialGradient id={glowId} cx="62%" cy="46%" rx="55%" ry="55%">
          <Stop offset="0%" stopColor={accent} stopOpacity="0.22" />
          <Stop offset="100%" stopColor={accent} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="66" height="62" fill={`url(#${glowId})`} />
      <G rotation={-10} origin="34, 32">
        {nodes.map((n, i) => (
          <G key={`gn-${i}`}>
            <Rect
              x={n.x}
              y={n.y + 2}
              width={14}
              height={13}
              rx={3.6}
              fill={n.active ? accent : ink}
              fillOpacity={n.active ? 0.28 : 0.08}
            />
            <Rect
              x={n.x}
              y={n.y}
              width={14}
              height={13}
              rx={3.6}
              fill={n.active ? accent : ink}
              fillOpacity={n.active ? (isDark ? 0.32 : 0.24) : isDark ? 0.09 : 0.06}
              stroke={n.active ? accent : ink}
              strokeOpacity={n.active ? 0.72 : 0.16}
              strokeWidth={1}
            />
            <Circle
              cx={n.x + 7}
              cy={n.y + 6.5}
              r={n.active ? 2 : 1.5}
              fill={n.active ? accent : ink}
              fillOpacity={n.active ? 0.95 : 0.26}
            />
          </G>
        ))}
      </G>
    </Svg>
  );
}

function QuietRoomMark({ isDark, accent }: { isDark: boolean; accent: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const glowId = `qr-g-${uid}`;
  const ink = isDark ? '#F7F5F2' : '#1E1B18';
  return (
    <Svg
      width={72}
      height={64}
      viewBox="0 0 72 64"
      style={styles.quietMark}
      pointerEvents="none"
    >
      <Defs>
        <RadialGradient id={glowId} cx="55%" cy="50%" rx="55%" ry="55%">
          <Stop offset="0%" stopColor={accent} stopOpacity="0.2" />
          <Stop offset="100%" stopColor={accent} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="72" height="64" fill={`url(#${glowId})`} />
      <G rotation={-7} origin="38, 32">
        <Rect
          x={14}
          y={12}
          width={28}
          height={36}
          rx={6}
          fill={ink}
          fillOpacity={0.05}
          stroke={ink}
          strokeOpacity={0.14}
          strokeWidth={1}
        />
        <Rect
          x={26}
          y={16}
          width={30}
          height={36}
          rx={6}
          fill={isDark ? '#232229' : '#FFFFFF'}
          stroke={ink}
          strokeOpacity={0.18}
          strokeWidth={1}
        />
        <Circle cx={35} cy={26} r={2.6} fill={accent} fillOpacity={0.9} />
        <Line
          x1={41}
          y1={26}
          x2={50}
          y2={26}
          stroke={accent}
          strokeOpacity={0.65}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        <Line
          x1={33}
          y1={35}
          x2={49}
          y2={35}
          stroke={ink}
          strokeOpacity={0.22}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        <Line
          x1={33}
          y1={42}
          x2={44}
          y2={42}
          stroke={ink}
          strokeOpacity={0.14}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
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

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [reminded, setReminded] = useState(() => loadSprintReminderEnabled());
  const [lbOpen, setLbOpen] = useState(false);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [emeraldPulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const loop = Animated.loop(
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
    loop.start();
    return () => loop.stop();
  }, [emeraldPulse]);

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
  const darkBot = isDark ? '#151419' : '#EFE9E0';
  const darkLedge = isDark ? '#070709' : '#C9C0B3';
  const darkBorder = isDark ? '#2B2933' : '#DCD3C6';
  const darkBevel = isDark ? '#3F3C4A' : '#FFFFFF';

  const heroTop = isDark ? '#F6F2EA' : '#262320';
  const heroBot = isDark ? '#EDE7DC' : '#181614';
  const heroLedge = isDark ? '#AEA494' : '#090807';
  const heroBorder = isDark ? '#E1D9CC' : '#332E2B';
  const heroBevel = isDark ? '#FFFFFF' : '#4E4743';
  const heroTitleInk = isDark ? '#141215' : '#FAF8F4';
  const heroSubInk = isDark ? '#5A534C' : '#B8B0A6';
  const heroAccent = isDark ? '#A64D42' : '#DF8B80';

  const emerald = isDark ? '#4FB380' : '#2E7D4F';
  const crimson = isDark ? '#CC6D62' : '#9E473D';
  const amber = theme.accentWarm;

  const deltaPositive = todayDelta >= 0;
  const deltaText = `${deltaPositive ? '+' : '−'}${Math.abs(todayDelta)} today`;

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
            paddingTop: Math.max(insets.top, 16) + 8,
            paddingBottom: Math.max(insets.bottom, 12) + 110,
          },
        ]}
      >
        {/* 1. Header: "RANK" + subtle "Weekly" pill */}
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
                backgroundColor: isDark ? '#17161B' : '#FAF8F4',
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

        {/* 2. Compact RP Status Strip */}
        <View
          style={[
            styles.statusStrip,
            {
              backgroundColor: isDark ? '#141318' : '#FAF8F4',
              borderColor: darkBorder,
            },
          ]}
        >
          <View style={styles.statusTopLine}>
            <Text style={[styles.tierRpText, { color: theme.textPrimary }]}>
              {`${tierLabel} · ${liveRp.toLocaleString('en-US')} RP`}
            </Text>
            <Text
              style={[
                styles.deltaText,
                { color: deltaPositive ? emerald : crimson },
              ]}
            >
              {deltaText}
            </Text>
          </View>
          <View style={styles.statusBottomLine}>
            <Text style={[styles.leagueMeta, { color: theme.textSecondary }]}>
              {`#${leagueRank} in Weekly League`}
            </Text>
            <Text style={[styles.resetMeta, { color: theme.textMuted }]}>
              {resetLabel}
            </Text>
          </View>
        </View>

        {/* 3. Section: LIVE ARENA (Full-width #F4F0E8 Cream Hero Card) */}
        <View style={styles.section}>
          <SectionSpecHeader
            label="LIVE ARENA"
            readout={sprintClock.windowState === 'live' ? 'LIVE NOW' : '21:00 IST'}
            accentColor={sprintClock.windowState === 'live' ? emerald : crimson}
            theme={theme}
          />
          <KeycapCard
            bgTop={heroTop}
            bgBottom={heroBot}
            ledge={heroLedge}
            border={heroBorder}
            bevel={heroBevel}
            style={styles.sprintCard}
            isDark={isDark}
            onPress={handleSprintCta}
          >
            <SprintDialMark isDark={isDark} accent={heroAccent} />

            <View style={styles.sprintCopy}>
              <Text style={[styles.cardKicker, { color: heroAccent }]}>
                NIGHTLY DROP · ±RP (K=36)
              </Text>
              <Text style={[styles.sprintTitle, { color: heroTitleInk }]}>
                9 PM Sprint
              </Text>
              <Text style={[styles.sprintTimer, { color: heroTitleInk }]}>
                {sprintClock.windowState === 'live'
                  ? `Closes in ${sprintClock.countdown}`
                  : sprintClock.countdown}
              </Text>
              <Text style={[styles.sprintSub, { color: heroSubInk }]}>
                {sprintClock.subLabel}
              </Text>
            </View>

            <View style={styles.sprintBtnRow}>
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
          </KeycapCard>
        </View>

        {/* 4. Section: MULTIPLAYER (2-col dark cards) */}
        <View style={styles.section}>
          <SectionSpecHeader label="MULTIPLAYER" readout="RATED" theme={theme} />

          <View style={styles.multiRow}>
            {/* Left: 1v1 Duel */}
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
                <DuelKeysMark isDark={isDark} accent={crimson} />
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

            {/* Right: Group Fight */}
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
                <GroupClusterMark isDark={isDark} accent={amber} />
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

        {/* 5. Section: QUIET PRESENCE (Study Room #142) */}
        <View style={styles.section}>
          <SectionSpecHeader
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
              isDark ? 'rgba(79, 179, 128, 0.22)' : 'rgba(46, 125, 79, 0.18)'
            }
            bevel={darkBevel}
            style={styles.quietCard}
            isDark={isDark}
            onPress={onEnterStudyRoom}
          >
            <QuietRoomMark isDark={isDark} accent={emerald} />

            <View style={styles.quietCopy}>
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

            <View
              style={[
                styles.ctaLedge,
                styles.quietBtn,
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

        {/* 6. Compact LEADERBOARD preview */}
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
              styles.lbCard,
              {
                backgroundColor: isDark ? '#141318' : '#FAF8F4',
                borderColor: darkBorder,
              },
            ]}
          >
            {top3.map((row, idx) => (
              <View
                key={row.handle}
                style={[
                  styles.lbPreviewRow,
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
                    { color: getMedalColor(row.rank, isDark) },
                  ]}
                >
                  {`#${row.rank}`}
                </Text>
                <View style={styles.lbNameBlock}>
                  <Text
                    style={[styles.lbName, { color: theme.textPrimary }]}
                    numberOfLines={1}
                  >
                    {row.name}
                  </Text>
                  <Text style={[styles.lbTier, { color: theme.textMuted }]}>
                    {row.tier}
                  </Text>
                </View>
                <Text style={[styles.lbRp, { color: theme.textPrimary }]}>
                  {row.rp.toLocaleString('en-US')}
                </Text>
              </View>
            ))}

            {/* Divider before pinned user row */}
            <View
              style={[
                styles.lbPinnedDivider,
                {
                  borderTopColor: isDark
                    ? 'rgba(255, 255, 255, 0.12)'
                    : 'rgba(30, 27, 24, 0.12)',
                },
              ]}
            />

            <View
              style={[
                styles.lbPreviewRow,
                styles.lbYouRow,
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
              <Text style={[styles.lbRank, { color: amber }]}>
                {`#${leagueRank}`}
              </Text>
              <View style={styles.lbNameBlock}>
                <Text style={[styles.lbName, { color: theme.textPrimary }]}>
                  You
                </Text>
                <Text style={[styles.lbTier, { color: theme.textSecondary }]}>
                  {tierLabel}
                </Text>
              </View>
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
    fontSize: 28,
    letterSpacing: -0.7,
    lineHeight: 33,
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
    letterSpacing: 0.2,
  },
  statusStrip: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 12,
    gap: 5,
  },
  statusTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tierRpText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14.5,
    letterSpacing: 0.3,
    fontVariant: ['tabular-nums'],
  },
  deltaText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  statusBottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  leagueMeta: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  resetMeta: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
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
  keyWell: {
    borderRadius: 24,
    paddingBottom: 5,
  },
  cardBase: {
    borderRadius: 23,
    borderWidth: 1,
    borderTopWidth: 1.5,
    overflow: 'hidden',
    position: 'relative',
  },
  sprintCard: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 12,
  },
  sprintMark: {
    position: 'absolute',
    top: 12,
    right: 6,
  },
  sprintCopy: {
    gap: 2,
    paddingRight: 92,
    zIndex: 2,
  },
  cardKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.05,
    lineHeight: 13,
  },
  sprintTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.5,
    lineHeight: 27,
    marginTop: 2,
  },
  sprintTimer: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 28,
    letterSpacing: -0.8,
    lineHeight: 33,
    fontVariant: ['tabular-nums'],
    marginTop: 4,
  },
  sprintSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    lineHeight: 15,
  },
  sprintBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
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
    paddingVertical: 14,
    justifyContent: 'space-between',
  },
  multiMark: {
    position: 'absolute',
    top: 30,
    right: -4,
  },
  multiBottom: {
    gap: 10,
    zIndex: 2,
  },
  multiTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17,
    letterSpacing: -0.4,
    lineHeight: 21,
  },
  quietCard: {
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 12,
  },
  quietMark: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  quietCopy: {
    gap: 2,
    paddingRight: 78,
    zIndex: 2,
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
    fontSize: 18,
    letterSpacing: -0.4,
    lineHeight: 22,
    marginTop: 2,
  },
  quietSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    lineHeight: 16,
  },
  quietBtn: {
    zIndex: 2,
  },
  lbCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 8,
  },
  lbPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  lbRank: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
    width: 34,
    fontVariant: ['tabular-nums'],
  },
  lbNameBlock: {
    flex: 1,
    gap: 1,
  },
  lbName: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
  },
  lbTier: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 9.5,
    letterSpacing: 0.7,
  },
  lbRp: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  lbPinnedDivider: {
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
