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
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { ArrowRight, Bell, Check, Flame, Swords, Users } from 'lucide-react-native';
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

function ArenaCardShell({
  topColor,
  bottomColor,
  ledgeColor,
  borderColor,
  bevelColor,
  glowColor,
  entranceAnim,
  onPress,
  style,
  children,
}: {
  topColor: string;
  bottomColor: string;
  ledgeColor: string;
  borderColor: string;
  bevelColor: string;
  glowColor: string;
  entranceAnim?: Animated.Value;
  onPress: () => void;
  style?: object;
  children: React.ReactNode;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `arl-g-${uid}`;
  const glowId = `arl-r-${uid}`;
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
    outputRange: [0, 4],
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
              outputRange: [18, 0],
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
          borderRadius: 23,
          paddingBottom: 5,
          backgroundColor: ledgeColor,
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
              { borderColor, borderTopColor: bevelColor },
              style,
            ]}
          >
            <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
              <Defs>
                <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0%" stopColor={topColor} />
                  <Stop offset="100%" stopColor={bottomColor} />
                </LinearGradient>
                <RadialGradient id={glowId} cx="90%" cy="22%" rx="55%" ry="65%">
                  <Stop offset="0%" stopColor={glowColor} stopOpacity="0.28" />
                  <Stop offset="100%" stopColor={glowColor} stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradId})`} />
              <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${glowId})`} />
            </Svg>
            <Image
              source={RUG_TEXTURE}
              resizeMode="cover"
              style={[StyleSheet.absoluteFill, { opacity: 0.03 }]}
              pointerEvents="none"
            />
            {children}
          </Pressable>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

/**
 * Emerald & forged-gold Arena Match Select popup — distinct competitive game
 * identity from Home's warm parchment GameLobbySheet.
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
  const [pulse] = useState(() => new Animated.Value(0));

  if (visible && !mounted) {
    setMounted(true);
  }

  useEffect(() => {
    if (!mounted) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [mounted, pulse]);

  const pulseOpacity = pulse.interpolate({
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
          30,
          cardAnims.map((anim) =>
            Animated.timing(anim, {
              toValue: 1,
              duration: 160,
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
  const emerald = '#34D399';
  const gold = '#F5B841';
  const crimson = '#F87171';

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
            { backgroundColor: 'rgba(2, 8, 6, 0.72)', opacity: backdropOpacity },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={animateClose} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            {
              maxHeight: maxSheetHeight,
              backgroundColor: isDark ? '#09110E' : '#10241D',
              borderColor: 'rgba(52, 211, 153, 0.28)',
              borderTopColor: 'rgba(110, 231, 183, 0.45)',
              paddingBottom: Math.max(insets.bottom, 16) + 8,
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...handlePanResponder.panHandlers} style={styles.dragArea}>
            <View style={styles.handlePill} />
            <View style={styles.headerRow}>
              <View style={styles.titleBlock}>
                <Text style={styles.eyebrow}>MULTIPLAYER QUEUE</Text>
                <Text style={styles.title}>Select Arena</Text>
                <Text style={styles.metaSub}>
                  {`${liveRp.toLocaleString('en-US')} RP · #${leagueRank} Weekly League`}
                </Text>
              </View>
              <TouchableOpacity
                onPress={animateClose}
                style={styles.closeBtn}
                hitSlop={8}
              >
                <CloseIcon size={14} color="#ECFDF5" strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
            bounces={false}
          >
            {/* 1. LIVE ARENA: Forged Gold & Deep Jade Tournament Card */}
            <ArenaCardShell
              topColor="#2B2110"
              bottomColor="#14110B"
              ledgeColor="#080603"
              borderColor="rgba(245, 184, 65, 0.45)"
              bevelColor="#FDE68A"
              glowColor={gold}
              entranceAnim={cardAnims[0]}
              style={styles.sprintCard}
              onPress={() => {
                if (sprintWindow === 'upcoming') {
                  onSprintAction();
                } else {
                  launchAndClose(onSprintAction);
                }
              }}
            >
              <Svg
                width={94}
                height={94}
                viewBox="0 0 94 94"
                style={styles.sprintDeco}
                pointerEvents="none"
              >
                <Circle
                  cx="52"
                  cy="44"
                  r="30"
                  fill="none"
                  stroke="rgba(245,184,65,0.22)"
                  strokeWidth="1.5"
                />
                <Path
                  d="M52 14 A30 30 0 0 1 82 44"
                  stroke="#F5B841"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <Polygon
                  points="52,29 61,44 52,59 43,44"
                  fill="rgba(245,184,65,0.26)"
                  stroke="#F5B841"
                  strokeWidth="1.2"
                />
              </Svg>

              <View style={styles.kickerRow}>
                <Flame size={12} color={gold} strokeWidth={2.4} />
                <Text style={[styles.kicker, { color: gold }]}>
                  {sprintWindow === 'live'
                    ? 'LIVE NOW · ±RP (K=36)'
                    : 'NIGHTLY DROP · ±RP (K=36)'}
                </Text>
              </View>

              <Text style={styles.sprintTitle}>9 PM Sprint</Text>
              <Text style={styles.sprintTimer}>
                {sprintWindow === 'live'
                  ? `Closes in ${sprintCountdown}`
                  : `${sprintCountdown} until 21:00 IST`}
              </Text>

              <View style={[styles.ctaLedge, { backgroundColor: '#92400E' }]}>
                <View
                  style={[
                    styles.ctaPill,
                    { backgroundColor: gold, borderColor: '#FDE68A' },
                  ]}
                >
                  {sprintWindow === 'upcoming' ? (
                    sprintReminded ? (
                      <>
                        <Check size={12} color="#1C1408" strokeWidth={2.8} />
                        <Text style={[styles.ctaText, { color: '#1C1408' }]}>
                          Reminded
                        </Text>
                      </>
                    ) : (
                      <>
                        <Bell size={12} color="#1C1408" strokeWidth={2.4} />
                        <Text style={[styles.ctaText, { color: '#1C1408' }]}>
                          Remind
                        </Text>
                      </>
                    )
                  ) : sprintWindow === 'live' ? (
                    <>
                      <Text style={[styles.ctaText, { color: '#1C1408' }]}>
                        Enter Arena
                      </Text>
                      <ArrowRight size={13} color="#1C1408" strokeWidth={2.6} />
                    </>
                  ) : (
                    <>
                      <Text style={[styles.ctaText, { color: '#1C1408' }]}>
                        Results
                      </Text>
                      <ArrowRight size={13} color="#1C1408" strokeWidth={2.6} />
                    </>
                  )}
                </View>
              </View>
            </ArenaCardShell>

            {/* 2. MULTIPLAYER: Side-by-side 1v1 Duel & Group Fight */}
            <View style={styles.dualRow}>
              <View style={styles.flexOne}>
                <ArenaCardShell
                  topColor="#241315"
                  bottomColor="#120B0D"
                  ledgeColor="#070405"
                  borderColor="rgba(248, 113, 113, 0.36)"
                  bevelColor="rgba(252, 165, 165, 0.5)"
                  glowColor={crimson}
                  entranceAnim={cardAnims[1]}
                  style={styles.dualCard}
                  onPress={() => launchAndClose(onStartDuel)}
                >
                  <View style={styles.dualTopRow}>
                    <Text style={[styles.kicker, { color: crimson }]}>
                      ±RP · K=32
                    </Text>
                    <Swords size={15} color={crimson} strokeWidth={2.3} />
                  </View>
                  <View style={styles.dualBottom}>
                    <Text style={styles.dualTitle}>1v1 Duel</Text>
                    <Text style={styles.dualMeta}>5s match · ghost ready</Text>
                    <View style={[styles.ctaLedge, { backgroundColor: '#7F1D1D' }]}>
                      <View
                        style={[
                          styles.ctaPill,
                          { backgroundColor: '#EF4444', borderColor: '#FCA5A5' },
                        ]}
                      >
                        <Text style={[styles.ctaText, { color: '#FFFFFF' }]}>
                          Fight
                        </Text>
                        <ArrowRight size={12} color="#FFFFFF" strokeWidth={2.6} />
                      </View>
                    </View>
                  </View>
                </ArenaCardShell>
              </View>

              <View style={styles.flexOne}>
                <ArenaCardShell
                  topColor="#12211C"
                  bottomColor="#0A120F"
                  ledgeColor="#050908"
                  borderColor="rgba(52, 211, 153, 0.36)"
                  bevelColor="rgba(110, 231, 183, 0.45)"
                  glowColor={emerald}
                  entranceAnim={cardAnims[2]}
                  style={styles.dualCard}
                  onPress={() => launchAndClose(onOpenGroupFight)}
                >
                  <View style={styles.dualTopRow}>
                    <Text style={[styles.kicker, { color: emerald }]}>
                      ±RP · K=28
                    </Text>
                    <Users size={15} color={emerald} strokeWidth={2.3} />
                  </View>
                  <View style={styles.dualBottom}>
                    <Text style={styles.dualTitle}>Group Fight</Text>
                    <Text style={styles.dualMeta}>10 players · friend code</Text>
                    <View style={[styles.ctaLedge, { backgroundColor: '#065F46' }]}>
                      <View
                        style={[
                          styles.ctaPill,
                          { backgroundColor: '#10B981', borderColor: '#6EE7B7' },
                        ]}
                      >
                        <Text style={[styles.ctaText, { color: '#042217' }]}>
                          Join
                        </Text>
                        <ArrowRight size={12} color="#042217" strokeWidth={2.6} />
                      </View>
                    </View>
                  </View>
                </ArenaCardShell>
              </View>
            </View>

            {/* 3. QUIET PRESENCE: Study Room #142 */}
            <ArenaCardShell
              topColor="#0F1D18"
              bottomColor="#0A110F"
              ledgeColor="#040807"
              borderColor="rgba(52, 211, 153, 0.24)"
              bevelColor="rgba(110, 231, 183, 0.28)"
              glowColor={emerald}
              entranceAnim={cardAnims[3]}
              style={styles.quietCard}
              onPress={() => launchAndClose(onEnterStudyRoom)}
            >
              <View style={styles.quietLeft}>
                <View style={styles.kickerRow}>
                  <Animated.View
                    style={[
                      styles.liveDot,
                      { backgroundColor: emerald, opacity: pulseOpacity },
                    ]}
                  />
                  <Text style={[styles.kicker, { color: emerald }]}>
                    {`${STUDY_ROOM_ONLINE_COUNT} STUDYING NOW · CHILL`}
                  </Text>
                </View>
                <Text style={styles.quietTitle}>
                  {`Study Room #${STUDY_ROOM_ID}`}
                </Text>
                <Text style={styles.dualMeta}>
                  Silent timer + #pyq chat · no RP risk
                </Text>
              </View>

              <View style={[styles.ctaLedge, { backgroundColor: '#0A2E23' }]}>
                <View
                  style={[
                    styles.ctaPill,
                    {
                      backgroundColor: '#133D30',
                      borderColor: 'rgba(110, 231, 183, 0.45)',
                    },
                  ]}
                >
                  <Text style={[styles.ctaText, { color: '#A7F3D0' }]}>
                    Enter
                  </Text>
                  <ArrowRight size={12} color="#A7F3D0" strokeWidth={2.6} />
                </View>
              </View>
            </ArenaCardShell>

            <Text style={styles.footerCaption}>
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
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderTopWidth: 1.5,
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
    backgroundColor: 'rgba(110, 231, 183, 0.28)',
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
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10,
    letterSpacing: 1.5,
    color: '#34D399',
  },
  title: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 25,
    letterSpacing: -0.6,
    color: '#F4FBF8',
  },
  metaSub: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    color: '#86A398',
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: 'rgba(110, 231, 183, 0.22)',
    backgroundColor: '#11211B',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  scrollBody: {
    paddingHorizontal: 18,
    paddingBottom: 10,
    gap: 13,
  },
  cardBase: {
    borderRadius: 22,
    borderWidth: 1,
    borderTopWidth: 1.5,
    overflow: 'hidden',
    position: 'relative',
  },
  sprintCard: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 6,
  },
  sprintDeco: {
    position: 'absolute',
    top: 8,
    right: 6,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    zIndex: 2,
  },
  kicker: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 9.5,
    letterSpacing: 1.1,
  },
  sprintTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.5,
    color: '#FFFBEB',
    marginTop: 2,
    zIndex: 2,
  },
  sprintTimer: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    color: '#FDE68A',
    fontVariant: ['tabular-nums'],
    marginBottom: 8,
    zIndex: 2,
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
    paddingHorizontal: 14,
    paddingVertical: 14,
    justifyContent: 'space-between',
  },
  dualTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  dualBottom: {
    gap: 4,
    zIndex: 2,
  },
  dualTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17,
    letterSpacing: -0.4,
    color: '#F8FAFC',
  },
  dualMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
    color: '#94A39B',
    marginBottom: 6,
  },
  quietCard: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  quietLeft: {
    flex: 1,
    gap: 2,
    zIndex: 2,
  },
  quietTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17,
    letterSpacing: -0.4,
    color: '#ECFDF5',
    marginTop: 2,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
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
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  ctaText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
  },
  footerCaption: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    color: '#739186',
    textAlign: 'center',
    paddingTop: 4,
  },
});
