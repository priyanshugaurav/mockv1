import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Image,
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
import { CloseIcon } from './icons/NavIcons';
import { ModeLaunchGrid, PracticeModeCardMeta } from './ModeLaunchGrid';
import { ThemePalette } from '../theme/colors';
import { loadCalcBlitzStats } from '../utils/calcBlitzStore';

const RUG_TEXTURE = require('../../assets/rug-texture.png');

interface GameLobbySheetProps {
  visible: boolean;
  theme: ThemePalette;
  topicCount: number;
  language: string;
  liveElo?: number;
  onSelectMode: (mode: PracticeModeCardMeta) => void;
  onClose: () => void;
}

/**
 * Tactile bottom-sheet Arena Lobby opened from the single Home Play capsule.
 * Slides up smoothly with staggered 3D keycap card choreography and supports
 * swipe-down-to-dismiss plus instant single-tap game launch.
 */
export function GameLobbySheet({
  visible,
  theme,
  topicCount,
  language,
  liveElo,
  onSelectMode,
  onClose,
}: GameLobbySheetProps) {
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
    new Animated.Value(0),
  ]);

  if (visible && !mounted) {
    setMounted(true);
  }

  const blitzStats = useMemo(
    () => (mounted ? loadCalcBlitzStats() : null),
    [mounted]
  );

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
          if (gs.dy > 0) {
            translateY.setValue(gs.dy);
          }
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

  const handlePickMode = useCallback(
    (mode: PracticeModeCardMeta) => {
      setMounted(false);
      onClose();
      onSelectMode(mode);
    },
    [onClose, onSelectMode]
  );

  if (!mounted) return null;

  const hairline = theme.isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(30, 27, 24, 0.08)';

  return (
    <View style={[StyleSheet.absoluteFill, styles.modalRoot]}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: theme.isDark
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
            borderTopColor: theme.isDark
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
          style={[
            StyleSheet.absoluteFill,
            { opacity: theme.isDark ? 0.032 : 0.02 },
          ]}
          pointerEvents="none"
        />
        {/* Swipeable Handle + Minimal Lobby Header */}
          <View {...handlePanResponder.panHandlers} style={styles.dragArea}>
            <View
              style={[styles.handlePill, { backgroundColor: theme.border }]}
            />

            <View style={styles.headerRow}>
              <View style={styles.titleBlock}>
                <Text
                  style={[styles.eyebrow, { color: theme.accentCrimson }]}
                >
                  ARENA LOBBY
                </Text>
                <Text
                  style={[styles.title, { color: theme.textPrimary }]}
                >
                  Pick a Mode
                </Text>
                <Text
                  style={[styles.metaSub, { color: theme.textSecondary }]}
                >
                  {`${topicCount} Topics active · ${language}`}
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.closeCircle,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}
                onPress={animateClose}
                activeOpacity={0.7}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Close game lobby"
              >
                <CloseIcon size={14} color={theme.textPrimary} strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: hairline }]} />

          {/* Categorized Tactile Keycap Game Modes */}
          <ScrollView
            style={styles.scrollHost}
            contentContainerStyle={styles.gridHost}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <ModeLaunchGrid
              onSelectMode={handlePickMode}
              theme={theme}
              cardMinHeight={isCompact ? 122 : 144}
              compact={isCompact}
              showEyebrow={false}
              entranceAnims={cardAnims}
              liveElo={liveElo}
              blitzLevel={blitzStats?.level}
              blitzBestQpm={blitzStats?.bestQpmOverall}
            />

            <Text style={[styles.footerHint, { color: theme.textMuted }]}>
              Only Ranked PYQ & Tests affect your Elo rating
            </Text>
          </ScrollView>
      </Animated.View>
    </View>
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
    paddingTop: 20,
    paddingBottom: 12,
    alignItems: 'center',
    gap: 18,
  },
  footerHint: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    letterSpacing: 0.2,
  },
});
