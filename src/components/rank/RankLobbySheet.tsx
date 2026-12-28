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

const RANK_EMERALD_DARK = '#3DA67A';
const RANK_EMERALD_LIGHT = '#2A7A58';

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

/**
 * Tactile matte keycap shell matching Pick a Mode's sculpted physical craft
 * strictly in the single muted sage-emerald Rank theme (zero rainbow colors).
 */
function RankKeycapShell({
  bgTop,
  bgBottom,
  ledge,
  border,
  bevel,
  radius = 22,
  ledgeHeight = 4.5,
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
  const gradId = `rls-k-${uid}`;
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
    outputRange: [0, Math.min(3.8, ledgeHeight - 0.7)],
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
              outputRange: [16, 0],
            }),
          },
          {
            scale: entranceAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.96, 1],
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
                { opacity: isDark ? 0.032 : 0.02 },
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

/** 9 PM Sprint: Minimal Braun 21:00 chronograph dial (single sage-emerald accent) */
function SprintClockMark({
  isDark,
  accent,
}: {
  isDark: boolean;
  accent: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const glowId = `rls-sc-${uid}`;
  const ink = isDark ? '#F7F5F2' : '#1E1B18';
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
        <RadialGradient id={glowId} cx="55%" cy="50%" rx="52%" ry="52%">
          <Stop offset="0%" stopColor={accent} stopOpacity={isDark ? '0.16' : '0.1'} />
          <Stop offset="100%" stopColor={accent} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="92" height="88" fill={`url(#${glowId})`} />
      {/* Crown pusher lug */}
      <Rect
        x={cx + 20}
        y={cy - 19}
        width={6}
        height={4.5}
        rx={1.5}
        transform={`rotate(42 ${cx + 23} ${cy - 17})`}
        fill={ink}
        fillOpacity={0.14}
        stroke={ink}
        strokeOpacity={0.18}
        strokeWidth={0.9}
      />
      {/* Shadow ledge + dial face */}
      <Circle cx={cx} cy={cy + 2.4} r={26} fill={ink} fillOpacity={isDark ? 0.2 : 0.09} />
      <Circle
        cx={cx}
        cy={cy}
        r={26}
        fill={ink}
        fillOpacity={isDark ? 0.07 : 0.05}
        stroke={ink}
        strokeOpacity={0.18}
        strokeWidth={1.05}
      />
      {/* 21:00 quarter arc */}
      <Path
        d={`M${cx} ${cy} L${cx - 20} ${cy} A20 20 0 0 1 ${cx} ${cy - 20} Z`}
        fill={accent}
        fillOpacity={isDark ? 0.3 : 0.22}
      />
      <Path
        d={`M${cx - 20} ${cy} A20 20 0 0 1 ${cx} ${cy - 20}`}
        stroke={accent}
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
      {Array.from({ length: 12 }, (_, idx) => {
        const ang = ((idx / 12) * 360 - 90) * (Math.PI / 180);
        const lit = idx === 0 || idx >= 9;
        return (
          <Circle
            key={`sc-${idx}`}
            cx={cx + Math.cos(ang) * 20}
            cy={cy + Math.sin(ang) * 20}
            r={idx % 3 === 0 ? 1.7 : 0.95}
            fill={lit ? accent : ink}
            fillOpacity={lit ? 0.85 : 0.24}
          />
        );
      })}
      <Line
        x1={cx}
        y1={cy}
        x2={cx}
        y2={cy - 12}
        stroke={accent}
        strokeWidth={1.9}
        strokeLinecap="round"
      />
      <Line
        x1={cx}
        y1={cy}
        x2={cx - 11}
        y2={cy}
        stroke={ink}
        strokeOpacity={0.55}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Circle cx={cx} cy={cy} r={2.8} fill={accent} />
    </Svg>
  );
}

/** 1v1 Duel: Two opposing 3D tilted keycaps (one neutral, one emerald clash) */
function DuelTwinMark({
  isDark,
  accent,
}: {
  isDark: boolean;
  accent: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const glowId = `rls-dt-${uid}`;
  const ink = isDark ? '#F7F5F2' : '#1E1B18';
  return (
    <Svg
      width={68}
      height={62}
      viewBox="0 0 68 62"
      style={styles.dualMark}
      pointerEvents="none"
    >
      <Defs>
        <RadialGradient id={glowId} cx="62%" cy="46%" rx="55%" ry="55%">
          <Stop offset="0%" stopColor={accent} stopOpacity={isDark ? '0.18' : '0.1'} />
          <Stop offset="100%" stopColor={accent} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="68" height="62" fill={`url(#${glowId})`} />
      <G rotation={-10} origin="35, 30">
        {/* Opponent cap */}
        <Rect x={10} y={24.2} width={19} height={19} rx={4.8} fill={ink} fillOpacity={0.09} />
        <Rect
          x={10}
          y={22}
          width={19}
          height={19}
          rx={4.8}
          fill={ink}
          fillOpacity={isDark ? 0.09 : 0.06}
          stroke={ink}
          strokeOpacity={0.18}
          strokeWidth={1}
        />
        <Circle cx={19.5} cy={31.5} r={1.8} fill={ink} fillOpacity={0.28} />

        {/* Player clash cap */}
        <Rect x={35} y={16.2} width={19} height={19} rx={4.8} fill={accent} fillOpacity={0.26} />
        <Rect
          x={35}
          y={14}
          width={19}
          height={19}
          rx={4.8}
          fill={accent}
          fillOpacity={isDark ? 0.3 : 0.22}
          stroke={accent}
          strokeOpacity={0.72}
          strokeWidth={1}
        />
        <Path
          d="M40.5 27 L48.5 19 M44.5 19 H48.5 V23"
          stroke={accent}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </G>
    </Svg>
  );
}

/** Group Fight: Tilted 2x2 room cluster key matrix (one emerald lead tile) */
function GroupMatrixMark({
  isDark,
  accent,
}: {
  isDark: boolean;
  accent: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const glowId = `rls-gm-${uid}`;
  const ink = isDark ? '#F7F5F2' : '#1E1B18';
  const tiles = [
    { x: 14, y: 15, active: false },
    { x: 34, y: 15, active: true },
    { x: 14, y: 33, active: false },
    { x: 34, y: 33, active: false },
  ];
  return (
    <Svg
      width={68}
      height={62}
      viewBox="0 0 68 62"
      style={styles.dualMark}
      pointerEvents="none"
    >
      <Defs>
        <RadialGradient id={glowId} cx="62%" cy="46%" rx="55%" ry="55%">
          <Stop offset="0%" stopColor={accent} stopOpacity={isDark ? '0.18' : '0.1'} />
          <Stop offset="100%" stopColor={accent} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="68" height="62" fill={`url(#${glowId})`} />
      <G rotation={-10} origin="34, 31">
        {tiles.map((t, i) => (
          <G key={`gmm-${i}`}>
            <Rect
              x={t.x}
              y={t.y + 2}
              width={15}
              height={13.5}
              rx={3.8}
              fill={t.active ? accent : ink}
              fillOpacity={t.active ? 0.26 : 0.08}
            />
            <Rect
              x={t.x}
              y={t.y}
              width={15}
              height={13.5}
              rx={3.8}
              fill={t.active ? accent : ink}
              fillOpacity={
                t.active ? (isDark ? 0.3 : 0.22) : isDark ? 0.09 : 0.06
              }
              stroke={t.active ? accent : ink}
              strokeOpacity={t.active ? 0.72 : 0.16}
              strokeWidth={1}
            />
            <Circle
              cx={t.x + 7.5}
              cy={t.y + 6.75}
              r={t.active ? 2 : 1.5}
              fill={t.active ? accent : ink}
              fillOpacity={t.active ? 0.92 : 0.24}
            />
          </G>
        ))}
      </G>
    </Svg>
  );
}

/** Study Room #142: Tilted silent PYQ card stack */
function StudyDeckMark({
  isDark,
  accent,
}: {
  isDark: boolean;
  accent: string;
}) {
  const ink = isDark ? '#F7F5F2' : '#1E1B18';
  const face = isDark ? '#202127' : '#FFFFFF';
  return (
    <Svg
      width={68}
      height={62}
      viewBox="0 0 68 62"
      style={styles.quietMark}
      pointerEvents="none"
    >
      <G rotation={-12} origin="28, 32">
        <Rect
          x={12}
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
      </G>
      <G rotation={-3} origin="38, 32">
        <Rect
          x={24}
          y={16.2}
          width={30}
          height={36}
          rx={6}
          fill={ink}
          fillOpacity={isDark ? 0.18 : 0.09}
        />
        <Rect
          x={24}
          y={14}
          width={30}
          height={36}
          rx={6}
          fill={face}
          stroke={ink}
          strokeOpacity={0.18}
          strokeWidth={1}
        />
        <Line
          x1={31}
          y1={24}
          x2={47}
          y2={24}
          stroke={accent}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <Line
          x1={31}
          y1={32}
          x2={47}
          y2={32}
          stroke={ink}
          strokeOpacity={0.22}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        <Line
          x1={31}
          y1={39}
          x2={42}
          y2={39}
          stroke={ink}
          strokeOpacity={0.14}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      </G>
    </Svg>
  );
}

/**
 * Minimal matte Ranked Match Select popup — single sage-emerald Rank theme,
 * zero dot indicators, distinct physical Braun mini-object personality on every mode.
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

  const [mounted, setMounted] = useState(visible);
  const [backdropOpacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(hiddenOffset));
  const [cardAnims] = useState(() => [
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]);

  if (visible && !mounted) {
    setMounted(true);
  }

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
  const accent = isDark ? RANK_EMERALD_DARK : RANK_EMERALD_LIGHT;
  const sheetBg = isDark ? '#0D0D10' : '#EFECE7';
  const darkTop = isDark ? '#1B1B20' : '#FCF9F4';
  const darkBot = isDark ? '#141418' : '#EFE9E0';
  const darkLedge = isDark ? '#070709' : '#C9C0B3';
  const darkBorder = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(30, 27, 24, 0.09)';
  const darkBevel = isDark ? 'rgba(255, 255, 255, 0.14)' : '#FFFFFF';

  const heroTop = isDark ? '#18231F' : '#F4F9F6';
  const heroBot = isDark ? '#111816' : '#E7F0EB';
  const heroLedge = isDark ? '#060A08' : '#BCCBC3';
  const heroBorder = isDark
    ? 'rgba(61, 166, 122, 0.28)'
    : 'rgba(42, 122, 88, 0.24)';
  const heroBevel = isDark
    ? 'rgba(61, 166, 122, 0.4)'
    : 'rgba(255, 255, 255, 0.9)';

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
            { backgroundColor: 'rgba(0, 0, 0, 0.62)', opacity: backdropOpacity },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={animateClose} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            {
              maxHeight: maxSheetHeight,
              backgroundColor: sheetBg,
              borderColor: darkBorder,
              paddingBottom: Math.max(insets.bottom, 16) + 8,
              transform: [{ translateY }],
            },
          ]}
        >
          <Image
            source={RUG_TEXTURE}
            resizeMode="cover"
            style={[StyleSheet.absoluteFill, { opacity: isDark ? 0.028 : 0.018 }]}
            pointerEvents="none"
          />

          <View {...handlePanResponder.panHandlers} style={styles.dragArea}>
            <View style={[styles.handlePill, { backgroundColor: darkBorder }]} />
            <View style={styles.headerRow}>
              <View style={styles.titleBlock}>
                <Text style={[styles.eyebrow, { color: accent }]}>
                  RANKED QUEUE
                </Text>
                <Text style={[styles.title, { color: theme.textPrimary }]}>
                  Play Match
                </Text>
                <Text style={[styles.metaSub, { color: theme.textMuted }]}>
                  {`${liveRp.toLocaleString('en-US')} RP · #${leagueRank} Weekly`}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  hapticLight();
                  animateClose();
                }}
                style={[
                  styles.closeBtn,
                  { backgroundColor: isDark ? '#16161B' : '#FAF8F4', borderColor: darkBorder },
                ]}
                hitSlop={8}
              >
                <CloseIcon size={14} color={theme.textPrimary} strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
            bounces={false}
          >
            {/* 1. 9 PM Sprint — Braun 21:00 Chronograph */}
            <RankKeycapShell
              bgTop={heroTop}
              bgBottom={heroBot}
              ledge={heroLedge}
              border={heroBorder}
              bevel={heroBevel}
              radius={22}
              ledgeHeight={5}
              entranceAnim={cardAnims[0]}
              isDark={isDark}
              style={styles.sprintCard}
              onPress={() => {
                if (sprintWindow === 'upcoming') {
                  onSprintAction();
                } else {
                  launchAndClose(onSprintAction);
                }
              }}
            >
              <SprintClockMark isDark={isDark} accent={accent} />

              <View style={styles.sprintCopy}>
                <Text style={[styles.kicker, { color: accent }]}>
                  {sprintWindow === 'live'
                    ? 'LIVE NOW · ±RP (K=36)'
                    : 'NIGHTLY DROP · ±RP (K=36)'}
                </Text>
                <Text style={[styles.sprintTitle, { color: theme.textPrimary }]}>
                  9 PM Sprint
                </Text>
                <Text style={[styles.sprintTimer, { color: theme.textSecondary }]}>
                  {sprintWindow === 'live'
                    ? `Closes in ${sprintCountdown}`
                    : `${sprintCountdown} to 21:00 IST`}
                </Text>
              </View>

              <View
                style={[
                  styles.actionWell,
                  { backgroundColor: isDark ? '#1D5B42' : '#1B523B' },
                ]}
              >
                <View style={[styles.actionBtn, { backgroundColor: accent }]}>
                  {sprintWindow === 'upcoming' ? (
                    sprintReminded ? (
                      <>
                        <Check
                          size={12}
                          color={isDark ? '#07140E' : '#FAF8F4'}
                          strokeWidth={2.8}
                        />
                        <Text
                          style={[
                            styles.actionBtnText,
                            { color: isDark ? '#07140E' : '#FAF8F4' },
                          ]}
                        >
                          Saved
                        </Text>
                      </>
                    ) : (
                      <>
                        <Bell
                          size={12}
                          color={isDark ? '#07140E' : '#FAF8F4'}
                          strokeWidth={2.4}
                        />
                        <Text
                          style={[
                            styles.actionBtnText,
                            { color: isDark ? '#07140E' : '#FAF8F4' },
                          ]}
                        >
                          Remind
                        </Text>
                      </>
                    )
                  ) : (
                    <>
                      <Text
                        style={[
                          styles.actionBtnText,
                          { color: isDark ? '#07140E' : '#FAF8F4' },
                        ]}
                      >
                        {sprintWindow === 'live' ? 'Enter' : 'Results'}
                      </Text>
                      <ArrowRight
                        size={12}
                        color={isDark ? '#07140E' : '#FAF8F4'}
                        strokeWidth={2.6}
                      />
                    </>
                  )}
                </View>
              </View>
            </RankKeycapShell>

            {/* 2. Side-by-side 1v1 Duel & Group Fight */}
            <View style={styles.dualRow}>
              <View style={styles.flexOne}>
                <RankKeycapShell
                  bgTop={darkTop}
                  bgBottom={darkBot}
                  ledge={darkLedge}
                  border={darkBorder}
                  bevel={darkBevel}
                  radius={22}
                  ledgeHeight={4.5}
                  entranceAnim={cardAnims[1]}
                  isDark={isDark}
                  style={styles.dualCard}
                  onPress={() => launchAndClose(onStartDuel)}
                >
                  <DuelTwinMark isDark={isDark} accent={accent} />
                  <Text style={[styles.kicker, { color: accent }]}>
                    ±RP · K=32
                  </Text>
                  <View style={styles.dualBottom}>
                    <Text style={[styles.dualTitle, { color: theme.textPrimary }]}>
                      1v1 Duel
                    </Text>
                    <Text style={[styles.dualMeta, { color: theme.textMuted }]}>
                      5s match · ghost ready
                    </Text>
                    <View
                      style={[
                        styles.ghostBtn,
                        {
                          borderColor: darkBorder,
                          backgroundColor: isDark ? '#212128' : '#FFFFFF',
                        },
                      ]}
                    >
                      <Text style={[styles.ghostBtnText, { color: theme.textPrimary }]}>
                        Fight
                      </Text>
                      <ArrowRight size={12} color={theme.textPrimary} strokeWidth={2.4} />
                    </View>
                  </View>
                </RankKeycapShell>
              </View>

              <View style={styles.flexOne}>
                <RankKeycapShell
                  bgTop={darkTop}
                  bgBottom={darkBot}
                  ledge={darkLedge}
                  border={darkBorder}
                  bevel={darkBevel}
                  radius={22}
                  ledgeHeight={4.5}
                  entranceAnim={cardAnims[2]}
                  isDark={isDark}
                  style={styles.dualCard}
                  onPress={() => launchAndClose(onOpenGroupFight)}
                >
                  <GroupMatrixMark isDark={isDark} accent={accent} />
                  <Text style={[styles.kicker, { color: accent }]}>
                    ±RP · K=28
                  </Text>
                  <View style={styles.dualBottom}>
                    <Text style={[styles.dualTitle, { color: theme.textPrimary }]}>
                      Group Fight
                    </Text>
                    <Text style={[styles.dualMeta, { color: theme.textMuted }]}>
                      10 players · room code
                    </Text>
                    <View
                      style={[
                        styles.ghostBtn,
                        {
                          borderColor: darkBorder,
                          backgroundColor: isDark ? '#212128' : '#FFFFFF',
                        },
                      ]}
                    >
                      <Text style={[styles.ghostBtnText, { color: theme.textPrimary }]}>
                        Join
                      </Text>
                      <ArrowRight size={12} color={theme.textPrimary} strokeWidth={2.4} />
                    </View>
                  </View>
                </RankKeycapShell>
              </View>
            </View>

            {/* 3. Study Room #142 — Silent Stacked PYQ Deck */}
            <RankKeycapShell
              bgTop={darkTop}
              bgBottom={darkBot}
              ledge={darkLedge}
              border={darkBorder}
              bevel={darkBevel}
              radius={22}
              ledgeHeight={4.5}
              entranceAnim={cardAnims[3]}
              isDark={isDark}
              style={styles.quietCard}
              onPress={() => launchAndClose(onEnterStudyRoom)}
            >
              <StudyDeckMark isDark={isDark} accent={accent} />

              <View style={styles.quietLeft}>
                <Text style={[styles.kicker, { color: accent }]}>
                  {`${STUDY_ROOM_ONLINE_COUNT} STUDYING · CHILL`}
                </Text>
                <Text style={[styles.quietTitle, { color: theme.textPrimary }]}>
                  {`Study Room #${STUDY_ROOM_ID}`}
                </Text>
                <Text style={[styles.quietMeta, { color: theme.textMuted }]}>
                  Silent timer + #pyq chat
                </Text>
              </View>

              <View
                style={[
                  styles.ghostBtn,
                  styles.quietBtn,
                  {
                    borderColor: darkBorder,
                    backgroundColor: isDark ? '#212128' : '#FFFFFF',
                  },
                ]}
              >
                <Text style={[styles.ghostBtnText, { color: theme.textPrimary }]}>
                  Enter
                </Text>
                <ArrowRight size={12} color={theme.textPrimary} strokeWidth={2.4} />
              </View>
            </RankKeycapShell>

            <Text style={[styles.footerCaption, { color: theme.textMuted }]}>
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
    elevation: 16,
  },
  sheet: {
    width: '100%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    overflow: 'hidden',
  },
  dragArea: {
    paddingTop: 10,
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  handlePill: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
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
    fontSize: 10,
    letterSpacing: 1.4,
  },
  title: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 24,
    letterSpacing: -0.6,
  },
  metaSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  scrollBody: {
    paddingHorizontal: 18,
    paddingBottom: 10,
    gap: 12,
  },
  cardBase: {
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
    top: 16,
    right: 8,
  },
  sprintCopy: {
    gap: 2,
    paddingRight: 88,
    zIndex: 2,
  },
  kicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.1,
    zIndex: 2,
  },
  sprintTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.5,
    marginTop: 2,
  },
  sprintTimer: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  actionWell: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingBottom: 2.5,
    zIndex: 2,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  actionBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
  },
  dualRow: {
    flexDirection: 'row',
    gap: 11,
  },
  flexOne: {
    flex: 1,
  },
  dualCard: {
    minHeight: 152,
    paddingHorizontal: 15,
    paddingVertical: 15,
    justifyContent: 'space-between',
  },
  dualMark: {
    position: 'absolute',
    top: 26,
    right: -4,
  },
  dualBottom: {
    gap: 3,
    zIndex: 2,
  },
  dualTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    letterSpacing: -0.4,
  },
  dualMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
    marginBottom: 8,
  },
  ghostBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  ghostBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  quietCard: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  quietMark: {
    position: 'absolute',
    top: 16,
    right: 10,
  },
  quietLeft: {
    gap: 2,
    paddingRight: 78,
    zIndex: 2,
  },
  quietTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17,
    letterSpacing: -0.4,
    marginTop: 1,
  },
  quietMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
  },
  quietBtn: {
    zIndex: 2,
  },
  footerCaption: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    textAlign: 'center',
    paddingTop: 4,
  },
});
