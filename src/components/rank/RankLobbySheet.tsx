import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
 * Minimal matte Ranked Match Select popup using the single sage-emerald
 * Rank theme color (no rainbow cards, no neon glows).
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
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1100,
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
  const cardBg = isDark ? '#151519' : '#FAF8F4';
  const border = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(30, 27, 24, 0.09)';
  const accentBorder = isDark
    ? 'rgba(61, 166, 122, 0.28)'
    : 'rgba(42, 122, 88, 0.24)';

  const launchAndClose = (fn: () => void) => {
    hapticMedium();
    setMounted(false);
    onClose();
    fn();
  };

  const animStyle = (a: Animated.Value) => ({
    opacity: a,
    transform: [
      {
        translateY: a.interpolate({
          inputRange: [0, 1],
          outputRange: [14, 0],
        }),
      },
    ],
  });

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
              borderColor: border,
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
            <View style={[styles.handlePill, { backgroundColor: border }]} />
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
                style={[styles.closeBtn, { backgroundColor: cardBg, borderColor: border }]}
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
            {/* 1. Primary Hero Card: 9 PM Sprint */}
            <Animated.View style={animStyle(cardAnims[0])}>
              <Pressable
                onPress={() => {
                  if (sprintWindow === 'upcoming') {
                    hapticLight();
                    onSprintAction();
                  } else {
                    launchAndClose(onSprintAction);
                  }
                }}
                style={({ pressed }) => [
                  styles.sprintCard,
                  {
                    backgroundColor: isDark ? '#131A17' : '#FAF8F4',
                    borderColor: accentBorder,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <View style={styles.sprintLeft}>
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
                    styles.actionBtn,
                    { backgroundColor: accent },
                  ]}
                >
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
              </Pressable>
            </Animated.View>

            {/* 2. Side-by-side 1v1 Duel & Group Fight */}
            <View style={styles.dualRow}>
              <Animated.View style={[styles.flexOne, animStyle(cardAnims[1])]}>
                <Pressable
                  onPress={() => launchAndClose(onStartDuel)}
                  style={({ pressed }) => [
                    styles.dualCard,
                    {
                      backgroundColor: cardBg,
                      borderColor: border,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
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
                        { borderColor: border, backgroundColor: isDark ? '#1D1D22' : '#FFFFFF' },
                      ]}
                    >
                      <Text style={[styles.ghostBtnText, { color: theme.textPrimary }]}>
                        Fight
                      </Text>
                      <ArrowRight size={12} color={theme.textPrimary} strokeWidth={2.4} />
                    </View>
                  </View>
                </Pressable>
              </Animated.View>

              <Animated.View style={[styles.flexOne, animStyle(cardAnims[2])]}>
                <Pressable
                  onPress={() => launchAndClose(onOpenGroupFight)}
                  style={({ pressed }) => [
                    styles.dualCard,
                    {
                      backgroundColor: cardBg,
                      borderColor: border,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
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
                        { borderColor: border, backgroundColor: isDark ? '#1D1D22' : '#FFFFFF' },
                      ]}
                    >
                      <Text style={[styles.ghostBtnText, { color: theme.textPrimary }]}>
                        Join
                      </Text>
                      <ArrowRight size={12} color={theme.textPrimary} strokeWidth={2.4} />
                    </View>
                  </View>
                </Pressable>
              </Animated.View>
            </View>

            {/* 3. Study Room #142 */}
            <Animated.View style={animStyle(cardAnims[3])}>
              <Pressable
                onPress={() => launchAndClose(onEnterStudyRoom)}
                style={({ pressed }) => [
                  styles.quietCard,
                  {
                    backgroundColor: cardBg,
                    borderColor: border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <View style={styles.quietLeft}>
                  <View style={styles.kickerRow}>
                    <Animated.View
                      style={[
                        styles.liveDot,
                        { backgroundColor: accent, opacity: pulseOpacity },
                      ]}
                    />
                    <Text style={[styles.kicker, { color: accent }]}>
                      {`${STUDY_ROOM_ONLINE_COUNT} STUDYING · CHILL`}
                    </Text>
                  </View>
                  <Text style={[styles.quietTitle, { color: theme.textPrimary }]}>
                    {`Study Room #${STUDY_ROOM_ID}`}
                  </Text>
                  <Text style={[styles.dualMeta, { color: theme.textMuted }]}>
                    Silent timer + #pyq chat
                  </Text>
                </View>

                <View
                  style={[
                    styles.ghostBtn,
                    { borderColor: border, backgroundColor: isDark ? '#1D1D22' : '#FFFFFF' },
                  ]}
                >
                  <Text style={[styles.ghostBtnText, { color: theme.textPrimary }]}>
                    Enter
                  </Text>
                  <ArrowRight size={12} color={theme.textPrimary} strokeWidth={2.4} />
                </View>
              </Pressable>
            </Animated.View>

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
  sprintCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sprintLeft: {
    flex: 1,
    gap: 2,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  kicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.1,
  },
  sprintTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 21,
    letterSpacing: -0.5,
    marginTop: 2,
  },
  sprintTimer: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  actionBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
  },
  dualRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flexOne: {
    flex: 1,
  },
  dualCard: {
    minHeight: 138,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 15,
    justifyContent: 'space-between',
  },
  dualBottom: {
    gap: 3,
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
    borderRadius: 20,
    borderWidth: 1,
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
  quietTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    letterSpacing: -0.4,
    marginTop: 1,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  footerCaption: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    textAlign: 'center',
    paddingTop: 4,
  },
});
