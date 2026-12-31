import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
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
import { hapticLight } from '../utils/haptics';

interface GameLobbySheetProps {
  visible: boolean;
  theme: ThemePalette;
  topicCount: number;
  language: string;
  liveElo?: number;
  onSelectMode: (mode: PracticeModeCardMeta) => void;
  onClose: () => void;
}

const OPEN_EASE = Easing.bezier(0.22, 1, 0.36, 1);
const CLOSE_EASE = Easing.out(Easing.cubic);

/**
 * Pre-warmed in-tree Pick a Mode bottom sheet.
 * Stays mounted once warmed (hidden with pointerEvents="none" and off-screen
 * translateY) so tapping "Start Practice" opens smoothly on the very next frame
 * with zero mount jank or heavy nested SVG/Image re-renders.
 */
export const GameLobbySheet = React.memo(function GameLobbySheet({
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
  const hiddenOffset = Math.max(540, Math.round(screenHeight * 0.78));
  const maxSheetHeight = Math.max(
    440,
    Math.round(screenHeight - insets.top - 24)
  );
  const isCompact = screenHeight < 740;

  const [warmed, setWarmed] = useState(visible);
  const [shown, setShown] = useState(visible);
  const [prevVisible, setPrevVisible] = useState(visible);

  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      if (!warmed) setWarmed(true);
      if (!shown) setShown(true);
    }
  }

  const [backdropOpacity] = useState(() => new Animated.Value(visible ? 1 : 0));
  const [translateY] = useState(() =>
    new Animated.Value(visible ? 0 : hiddenOffset)
  );

  // Pre-warm on idle frame after Home renders so the very first tap is instant.
  useEffect(() => {
    if (warmed) return;
    const id = setTimeout(() => setWarmed(true), 220);
    return () => clearTimeout(id);
  }, [warmed]);

  const blitzStats = useMemo(
    () => (shown ? loadCalcBlitzStats() : null),
    [shown]
  );

  const animateClose = useCallback(() => {
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 155,
        easing: CLOSE_EASE,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: hiddenOffset,
        duration: 180,
        easing: CLOSE_EASE,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setShown(false);
        onClose();
      }
    });
  }, [backdropOpacity, hiddenOffset, onClose, translateY]);

  useEffect(() => {
    if (!warmed) return;
    if (visible) {
      translateY.stopAnimation();
      backdropOpacity.stopAnimation();
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 190,
          easing: OPEN_EASE,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 230,
          easing: OPEN_EASE,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (shown) {
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 155,
          easing: CLOSE_EASE,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: hiddenOffset,
          duration: 180,
          easing: CLOSE_EASE,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) setShown(false);
      });
    }
  }, [backdropOpacity, hiddenOffset, shown, translateY, visible, warmed]);

  const handlePanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gs) => gs.dy > 4,
        onPanResponderMove: (_, gs) => {
          if (gs.dy > 0) {
            translateY.setValue(gs.dy);
            backdropOpacity.setValue(
              Math.max(0, 1 - gs.dy / (hiddenOffset * 0.6))
            );
          }
        },
        onPanResponderRelease: (_, gs) => {
          if (gs.dy > 75 || gs.vy > 0.5) {
            animateClose();
          } else {
            Animated.parallel([
              Animated.timing(translateY, {
                toValue: 0,
                duration: 150,
                easing: OPEN_EASE,
                useNativeDriver: true,
              }),
              Animated.timing(backdropOpacity, {
                toValue: 1,
                duration: 150,
                easing: OPEN_EASE,
                useNativeDriver: true,
              }),
            ]).start();
          }
        },
      }),
    [animateClose, backdropOpacity, hiddenOffset, translateY]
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
      translateY.setValue(hiddenOffset);
      backdropOpacity.setValue(0);
      setShown(false);
      onClose();
      onSelectMode(mode);
    },
    [backdropOpacity, hiddenOffset, onClose, onSelectMode, translateY]
  );

  if (!warmed) return null;

  const isDark = theme.isDark;
  const sheetBg = isDark ? '#0F0E13' : '#F3EFEA';
  const hairline = isDark
    ? 'rgba(255, 255, 255, 0.07)'
    : 'rgba(30, 27, 24, 0.08)';

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        styles.modalRoot,
        !shown && styles.hiddenHost,
      ]}
      pointerEvents={visible ? 'auto' : 'none'}
    >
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
            backgroundColor: sheetBg,
            borderColor: theme.border,
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.12)'
              : 'rgba(255, 255, 255, 0.9)',
            paddingBottom: Math.max(insets.bottom, 16) + 8,
            transform: [{ translateY }],
          },
        ]}
      >
        {/* Swipeable Handle + Minimal Header */}
        <View {...handlePanResponder.panHandlers} style={styles.dragArea}>
          <View
            style={[
              styles.handlePill,
              {
                backgroundColor: isDark
                  ? 'rgba(255,255,255,0.16)'
                  : 'rgba(30,27,24,0.16)',
              },
            ]}
          />

          <View style={styles.headerRow}>
            <View style={styles.titleBlock}>
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                Pick a Mode
              </Text>
              <Text style={[styles.metaSub, { color: theme.textMuted }]}>
                {`${topicCount} topics active · ${language}`}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.closeCircle,
                {
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.06)'
                    : 'rgba(30,27,24,0.06)',
                  borderColor: hairline,
                },
              ]}
              onPress={() => {
                hapticLight();
                animateClose();
              }}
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

        <ScrollView
          style={styles.scrollHost}
          contentContainerStyle={styles.gridHost}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <ModeLaunchGrid
            onSelectMode={handlePickMode}
            theme={theme}
            compact={isCompact}
            liveElo={liveElo}
            blitzLevel={blitzStats?.level}
            blitzBestQpm={blitzStats?.bestQpmOverall}
          />

          <Text style={[styles.footerHint, { color: theme.textMuted }]}>
            Only Ranked PYQ and Mock Tests change your Elo
          </Text>
        </ScrollView>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  modalRoot: {
    justifyContent: 'flex-end',
    zIndex: 800,
    elevation: 14,
  },
  hiddenHost: {
    opacity: 0,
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
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleBlock: {
    gap: 2,
  },
  title: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 24,
    letterSpacing: -0.6,
    lineHeight: 28,
  },
  metaSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  closeCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 20,
  },
  scrollHost: {
    flexShrink: 1,
  },
  gridHost: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 10,
    alignItems: 'center',
    gap: 14,
  },
  footerHint: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
  },
});
