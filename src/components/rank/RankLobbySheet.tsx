import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Image,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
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
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { ArrowRight, Bell, Check } from 'lucide-react-native';
import { CloseIcon } from '../icons/NavIcons';
import {
  SprintWindowState,
  STUDY_ROOM_ID,
  STUDY_ROOM_ONLINE_COUNT,
} from '../../data/rankData';
import { ThemePalette } from '../../theme/colors';
import { hapticLight, hapticMedium } from '../../utils/haptics';

const RUG_TEXTURE = require('../../../assets/rug-texture.png');

interface RankLobbySheetProps {
  visible: boolean;
  theme: ThemePalette;
  liveRp: number;
  leagueRank: number;
  sprintWindow: SprintWindowState;
  sprintCountdown: string;
  sprintReminded: boolean;
  onSprintAction: () => void;
  onStartDuel: () => void;
  onOpenGroupFight: () => void;
  onEnterStudyRoom: () => void;
  onClose: () => void;
}

function SectionRuleHeader({
  label,
  readout,
  accentColor,
  theme,
}: {
  label: string;
  readout: string;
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
      <Text
        style={[
          styles.sectionReadout,
          { color: accentColor ?? theme.textMuted },
        ]}
      >
        {readout}
      </Text>
    </View>
  );
}

function LobbyKeycap({
  bgTop,
  bgBottom,
  ledge,
  border,
  bevel,
  radius = 24,
  ledgeHeight = 5,
  style,
  entranceAnim,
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
  entranceAnim?: Animated.Value;
  onPress: () => void;
  isDark: boolean;
  children: React.ReactNode;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `rls-s-${uid}`;
  const [press] = useState(() => new Animated.Value(0));

  const pressIn = () => {
    hapticLight();
    Animated.timing(press, {
      toValue: 1,
      duration: 50,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };
  const pressOut = () => {
    Animated.spring(press, {
      toValue: 0,
      damping: 12,
      stiffness: 380,
      useNativeDriver: true,
    }).start();
  };

  const translateY = press.interpolate({
    inputRange: [0, 1],
    outputRange: [0, Math.min(4, ledgeHeight - 0.8)],
  });
  const scale = press.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.986],
  });

  const entranceStyle = entranceAnim
    ? {
        opacity: entranceAnim,
        transform: [
          {
            translateY: entranceAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0],
            }),
          },
          {
            scale: entranceAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.95, 1],
            }),
          },
        ],
      }
    : undefined;

  return (
    <Animated.View style={entranceStyle}>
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
            <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
              <Defs>
                <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor={bgTop} stopOpacity="1" />
                  <Stop offset="100%" stopColor={bgBottom} stopOpacity="1" />
                </LinearGradient>
              </Defs>
              <Rect
                x="0"
                y="0"
                width="100%"
                height="100%"
                fill={`url(#${gradId})`}
              />
            </Svg>
            <Image
              source={RUG_TEXTURE}
              resizeMode="cover"
              style={[
                StyleSheet.absoluteFill,
                { opacity: isDark ? 0.036 : 0.022 },
              ]}
              pointerEvents="none"
            />
            {children}
          </Pressable>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

/** 3D Braun hardware marks matching Pick a Mode's exact recipe */
function SprintDialMark({ isDark, accent }: { isDark: boolean; accent: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const glowId = `rls-sp-${uid}`;
  const ink = isDark ? '#141215' : '#FAF8F4';
  const cx = 48;
  const cy = 44;
  return (
    <Svg
      width={92}
      height={88}
      viewBox="0 0 92 88"
      style={styles.sprintMark}
      pointerEvents="none"
    >
      <Defs>
        <RadialGradient id={glowId} cx="58%" cy="50%" rx="55%" ry="55%">
          <Stop offset="0%" stopColor={accent} stopOpacity="0.18" />
          <Stop offset="100%" stopColor={accent} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="92" height="88" fill={`url(#${glowId})`} />
      <Circle cx={cx} cy={cy + 2.5} r={25} fill={ink} fillOpacity={0.14} />
      <Circle
        cx={cx}
        cy={cy}
        r={25}
        fill={ink}
        fillOpacity={0.07}
        stroke={ink}
        strokeOpacity={0.18}
        strokeWidth={1.1}
      />
      <Path
        d={`M${cx} ${cy} L${cx} ${cy - 19} A19 19 0 0 0 ${cx - 16} ${cy + 10} Z`}
        fill={accent}
        fillOpacity={0.28}
      />
      {Array.from({ length: 12 }, (_, idx) => {
        const ang = ((idx / 12) * 360 - 90) * (Math.PI / 180);
        return (
          <Circle
            key={`rsd-${idx}`}
            cx={cx + Math.cos(ang) * 19}
            cy={cy + Math.sin(ang) * 19}
            r={idx % 3 === 0 ? 1.7 : 1}
            fill={idx === 0 || idx === 9 ? accent : ink}
            fillOpacity={idx === 0 || idx === 9 ? 0.85 : 0.25}
          />
        );
      })}
      <Line
        x1={cx}
        y1={cy}
        x2={cx}
        y2={cy - 12}
        stroke={accent}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Circle cx={cx} cy={cy} r={2.8} fill={accent} />
    </Svg>
  );
}

function DuelKeysMark({ isDark, accent }: { isDark: boolean; accent: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const glowId = `rls-dl-${uid}`;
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
        <RadialGradient id={glowId} cx="62%" cy="46%" rx="55%" ry="55%">
          <Stop offset="0%" stopColor={accent} stopOpacity="0.22" />
          <Stop offset="100%" stopColor={accent} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="66" height="62" fill={`url(#${glowId})`} />
      <G rotation={-10} origin="34, 30">
        <Rect x={11} y={24} width={18} height={18} rx={4.5} fill={ink} fillOpacity={0.08} />
        <Rect
          x={11}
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
        <Circle cx={20} cy={31} r={1.8} fill={ink} fillOpacity={0.28} />
        <Rect x={34} y={16} width={18} height={18} rx={4.5} fill={accent} fillOpacity={0.28} />
        <Rect
          x={34}
          y={14}
          width={18}
          height={18}
          rx={4.5}
          fill={accent}
          fillOpacity={isDark ? 0.34 : 0.24}
          stroke={accent}
          strokeOpacity={0.72}
          strokeWidth={1}
        />
        <Path
          d="M39.5 26.5 L46.5 19.5 M43 19.5 H46.5 V23"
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

function GroupQuadMark({ isDark, accent }: { isDark: boolean; accent: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const glowId = `rls-gp-${uid}`;
  const ink = isDark ? '#F7F5F2' : '#1E1B18';
  const nodes = [
    { x: 14, y: 15, active: false },
    { x: 33, y: 15, active: true },
    { x: 14, y: 33, active: false },
    { x: 33, y: 33, active: false },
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
          <G key={`rlg-${i}`}>
            <Rect
              x={n.x}
              y={n.y + 1.8}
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
              fillOpacity={
                n.active ? (isDark ? 0.34 : 0.24) : isDark ? 0.09 : 0.06
              }
              stroke={n.active ? accent : ink}
              strokeOpacity={n.active ? 0.72 : 0.16}
              strokeWidth={1}
            />
            <Circle
              cx={n.x + 7}
              cy={n.y + 6.5}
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

/**
 * Tactile bottom-sheet Ranked Lobby popup — exact visual sibling of
 * GameLobbySheet (Home's "Pick a Mode"). Holds 9 PM Sprint (cream hero),
 * 1v1 Duel & Group Fight (equal squares), and Study Room #142.
 */
export function RankLobbySheet({
  visible,
  theme,
  liveRp,
  leagueRank,
  sprintWindow,
  sprintCountdown,
  sprintReminded,
  onSprintAction,
  onStartDuel,
  onOpenGroupFight,
  onEnterStudyRoom,
  onClose,
}: RankLobbySheetProps) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const hiddenOffset = Math.max(540, Math.round(screenHeight * 0.9));
  const maxSheetHeight = Math.max(480, Math.round(screenHeight - insets.top - 18));
  const isCompact = screenHeight < 740;

  const [mounted, setMounted] = useState(visible);
  const [backdropOpacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(hiddenOffset));
  const [cardAnims] = useState(() => [
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]);
  const [emeraldPulse] = useState(() => new Animated.Value(0));

  if (visible && !mounted) {
    setMounted(true);
  }

  useEffect(() => {
    if (!mounted) return;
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
  }, [emeraldPulse, mounted]);

  const pulseOpacity = emeraldPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 1],
  });

  const animateClose = useCallback(() => {
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: hiddenOffset,
        duration: 210,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setMounted(false);
        onClose();
      }
    });
  }, [backdropOpacity, hiddenOffset, onClose, translateY]);

  useEffect(() => {
    if (visible) {
      translateY.setValue(hiddenOffset);
      backdropOpacity.setValue(0);
      cardAnims.forEach((a) => a.setValue(0));

      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 150,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 185,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.stagger(
          25,
          cardAnims.map((anim) =>
            Animated.timing(anim, {
              toValue: 1,
              duration: 150,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            })
          )
        ),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: hiddenOffset,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => setMounted(false));
    }
  }, [backdropOpacity, cardAnims, hiddenOffset, mounted, translateY, visible]);

  const handlePanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gs) => gs.dy > 5,
        onPanResponderMove: (_, gs) => {
          if (gs.dy > 0) translateY.setValue(gs.dy);
        },
        onPanResponderRelease: (_, gs) => {
          if (gs.dy > 75 || gs.vy > 0.55) {
            animateClose();
          } else {
            Animated.timing(translateY, {
              toValue: 0,
              duration: 120,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }).start();
          }
        },
      }),
    [animateClose, translateY]
  );

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      animateClose();
      return true;
    });
    return () => sub.remove();
  }, [animateClose, visible]);

  if (!mounted) return null;

  const isDark = theme.isDark;
  const hairline = isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(30, 27, 24, 0.08)';
  const darkTop = isDark ? '#24222A' : '#FCF9F4';
  const darkBot = isDark ? '#18171D' : '#EFE9E0';
  const darkLedge = isDark ? '#0B0A0E' : '#C9C0B3';
  const darkBevel = isDark ? '#454251' : '#FFFFFF';

  const heroTop = isDark ? '#F6F2EA' : '#292522';
  const heroBot = isDark ? '#EAE4D8' : '#161412';
  const heroLedge = isDark ? '#B2A899' : '#090807';
  const heroBorder = isDark ? '#E0D9CE' : '#312C29';
  const heroBevel = isDark ? '#FFFFFF' : '#4E4743';
  const heroInk = isDark ? '#141215' : '#FAF8F4';
  const heroSub = isDark ? '#5C544B' : '#B8B0A6';
  const heroAccent = isDark ? '#9E473D' : '#DF8B80';

  const emerald = isDark ? '#4FB380' : '#2E7D4F';
  const crimson = isDark ? '#CC6D62' : '#9E473D';
  const amber = theme.accentWarm;

  const launchAndClose = (fn: () => void) => {
    setMounted(false);
    onClose();
    fn();
  };

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={animateClose}
    >
      <View style={[StyleSheet.absoluteFill, styles.modalRoot]}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: isDark
              ? 'rgba(0, 0, 0, 0.62)'
              : 'rgba(20, 18, 15, 0.36)',
            opacity: backdropOpacity,
          },
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={animateClose} />
      </Animated.View>

      <Animated.View
        style={[
          styles.sheet,
          {
            maxHeight: maxSheetHeight,
            backgroundColor: theme.bgEdge,
            borderColor: theme.border,
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.14)'
              : 'rgba(255, 255, 255, 0.9)',
            paddingBottom: Math.max(insets.bottom, 16) + 6,
            transform: [{ translateY }],
          },
        ]}
      >
        <Image
          source={RUG_TEXTURE}
          resizeMode="cover"
          style={[StyleSheet.absoluteFill, { opacity: isDark ? 0.032 : 0.02 }]}
          pointerEvents="none"
        />

        <View {...handlePanResponder.panHandlers} style={styles.dragArea}>
          <View style={[styles.handlePill, { backgroundColor: theme.border }]} />
          <View style={styles.headerRow}>
            <View style={styles.titleBlock}>
              <Text style={[styles.eyebrow, { color: theme.accentCrimson }]}>
                RANKED ARENA
              </Text>
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                Choose a Match
              </Text>
              <Text style={[styles.metaSub, { color: theme.textSecondary }]}>
                {`${liveRp.toLocaleString('en-US')} RP · #${leagueRank} Weekly League`}
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.closeCircle,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
              onPress={animateClose}
              activeOpacity={0.7}
              hitSlop={8}
            >
              <CloseIcon size={14} color={theme.textPrimary} strokeWidth={2.2} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: hairline }]} />

        <ScrollView
          style={styles.scrollHost}
          contentContainerStyle={styles.gridHost}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* 1. LIVE ARENA — Cream Hero Card */}
          <View style={styles.section}>
            <SectionRuleHeader
              label="LIVE ARENA"
              readout={sprintWindow === 'live' ? 'LIVE NOW' : '21:00 IST'}
              accentColor={sprintWindow === 'live' ? emerald : crimson}
              theme={theme}
            />
            <LobbyKeycap
              bgTop={heroTop}
              bgBottom={heroBot}
              ledge={heroLedge}
              border={heroBorder}
              bevel={heroBevel}
              radius={24}
              ledgeHeight={5.5}
              style={[styles.sprintCard, isCompact && styles.sprintCardCompact]}
              entranceAnim={cardAnims[0]}
              isDark={isDark}
              onPress={() => {
                if (sprintWindow === 'upcoming') {
                  onSprintAction();
                } else {
                  launchAndClose(onSprintAction);
                }
              }}
            >
              <SprintDialMark isDark={isDark} accent={heroAccent} />

              <View style={styles.sprintCopy}>
                <Text style={[styles.cardKicker, { color: heroAccent }]}>
                  NIGHTLY DROP · ±RP (K=36)
                </Text>
                <Text style={[styles.sprintTitle, { color: heroInk }]}>
                  9 PM Sprint
                </Text>
                <Text style={[styles.sprintTimer, { color: heroSub }]}>
                  {sprintWindow === 'live'
                    ? `Closes in ${sprintCountdown}`
                    : `${sprintCountdown} to drop`}
                </Text>
              </View>

              <View
                style={[
                  styles.ctaLedge,
                  {
                    backgroundColor:
                      sprintWindow === 'live'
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
                        sprintWindow === 'live'
                          ? '#2E7D4F'
                          : sprintReminded && sprintWindow === 'upcoming'
                            ? isDark
                              ? '#2B282E'
                              : '#EAE2D7'
                            : isDark
                              ? '#181619'
                              : '#FAF8F4',
                      borderColor:
                        sprintWindow === 'live'
                          ? '#4FB380'
                          : isDark
                            ? '#332F38'
                            : '#FFFFFF',
                    },
                  ]}
                >
                  {sprintWindow === 'upcoming' ? (
                    sprintReminded ? (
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
                  ) : sprintWindow === 'live' ? (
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
            </LobbyKeycap>
          </View>

          {/* 2. MULTIPLAYER — 2 Equal Squares */}
          <View style={styles.section}>
            <SectionRuleHeader
              label="MULTIPLAYER"
              readout="RATED"
              theme={theme}
            />
            <View style={styles.multiRow}>
              <View style={styles.flexOne}>
                <LobbyKeycap
                  bgTop={darkTop}
                  bgBottom={darkBot}
                  ledge={darkLedge}
                  border={
                    isDark
                      ? 'rgba(204, 109, 98, 0.24)'
                      : 'rgba(158, 71, 61, 0.2)'
                  }
                  bevel={darkBevel}
                  style={[
                    styles.multiCard,
                    { minHeight: isCompact ? 122 : 142 },
                  ]}
                  entranceAnim={cardAnims[1]}
                  isDark={isDark}
                  onPress={() => launchAndClose(onStartDuel)}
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
                            backgroundColor: isDark ? '#2A2832' : '#FFFFFF',
                            borderColor: isDark ? '#3C3946' : '#DDD5C9',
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
                </LobbyKeycap>
              </View>

              <View style={styles.flexOne}>
                <LobbyKeycap
                  bgTop={darkTop}
                  bgBottom={darkBot}
                  ledge={darkLedge}
                  border={
                    isDark
                      ? 'rgba(245, 158, 11, 0.24)'
                      : 'rgba(217, 119, 6, 0.2)'
                  }
                  bevel={darkBevel}
                  style={[
                    styles.multiCard,
                    { minHeight: isCompact ? 122 : 142 },
                  ]}
                  entranceAnim={cardAnims[2]}
                  isDark={isDark}
                  onPress={() => launchAndClose(onOpenGroupFight)}
                >
                  <GroupQuadMark isDark={isDark} accent={amber} />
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
                            backgroundColor: isDark ? '#2A2832' : '#FFFFFF',
                            borderColor: isDark ? '#3C3946' : '#DDD5C9',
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
                </LobbyKeycap>
              </View>
            </View>
          </View>

          {/* 3. QUIET PRESENCE — Study Room #142 */}
          <View style={styles.section}>
            <SectionRuleHeader
              label="QUIET PRESENCE"
              readout="NO RP"
              accentColor={emerald}
              theme={theme}
            />
            <LobbyKeycap
              bgTop={darkTop}
              bgBottom={darkBot}
              ledge={darkLedge}
              border={
                isDark ? 'rgba(79, 179, 128, 0.22)' : 'rgba(46, 125, 79, 0.18)'
              }
              bevel={darkBevel}
              radius={22}
              ledgeHeight={4.5}
              style={styles.quietCard}
              entranceAnim={cardAnims[3]}
              isDark={isDark}
              onPress={() => launchAndClose(onEnterStudyRoom)}
            >
              <View style={styles.quietCopy}>
                <View style={styles.pulseRow}>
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
                      backgroundColor: isDark ? '#2A2832' : '#FFFFFF',
                      borderColor: isDark ? '#3C3946' : '#DDD5C9',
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
            </LobbyKeycap>
          </View>

          <Text style={[styles.footerHint, { color: theme.textMuted }]}>
            Only 1v1, Group Fights & 9 PM Sprint affect your RP
          </Text>
        </ScrollView>
      </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    justifyContent: 'flex-end',
    zIndex: 800,
    elevation: 14,
  },
  sheet: {
    width: '100%',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    overflow: 'hidden',
  },
  dragArea: {
    paddingTop: 10,
    paddingHorizontal: 22,
    paddingBottom: 14,
  },
  handlePill: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleBlock: {
    gap: 2,
  },
  eyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.5,
  },
  title: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 25,
    letterSpacing: -0.6,
    lineHeight: 30,
  },
  metaSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  closeCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginHorizontal: 22,
  },
  scrollHost: {
    flexShrink: 1,
  },
  gridHost: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 10,
    gap: 16,
  },
  section: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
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
    fontSize: 9.5,
    letterSpacing: 1.0,
    fontVariant: ['tabular-nums'],
  },
  cardBase: {
    width: '100%',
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
  sprintCardCompact: {
    paddingVertical: 13,
  },
  sprintMark: {
    position: 'absolute',
    top: 10,
    right: 6,
  },
  sprintCopy: {
    gap: 2,
    paddingRight: 88,
    zIndex: 2,
  },
  cardKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.0,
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
  multiRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 11,
  },
  flexOne: {
    flex: 1,
  },
  multiCard: {
    paddingHorizontal: 15,
    paddingVertical: 15,
    justifyContent: 'space-between',
  },
  multiMark: {
    position: 'absolute',
    top: 26,
    right: -4,
  },
  multiBottom: {
    gap: 10,
    zIndex: 2,
  },
  multiTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    letterSpacing: -0.4,
    lineHeight: 20.5,
  },
  quietCard: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  quietCopy: {
    flex: 1,
    gap: 2,
    zIndex: 2,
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
  },
  quietSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
  },
  ctaLedge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingBottom: 2.5,
    zIndex: 2,
  },
  ctaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 27,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  ctaText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    lineHeight: 14,
  },
  footerHint: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    letterSpacing: 0.2,
    textAlign: 'center',
    marginTop: 2,
  },
});
