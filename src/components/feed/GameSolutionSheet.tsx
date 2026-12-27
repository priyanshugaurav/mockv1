import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bookmark, Check, Sparkles } from 'lucide-react-native';
import { CharacterMascot } from '../CharacterMascot';
import { ArrowLeftIcon } from '../icons/NavIcons';
import { ScaleButton } from '../ScaleButton';
import { ThemePalette } from '../../theme/colors';
import { GameFeedCard } from '../../types/feedCards';
import {
  getGameCardAnswerSummary,
  getGameCardPromptText,
  getGameCardTypeLabel,
} from '../../utils/feedCardAdapter';
import { getGamePalette, SNAP_EASE, SNAP_MS } from './feedGameShared';

type GameSolutionMode = 'shortcut' | 'visual';

interface GameSolutionSheetProps {
  card: GameFeedCard;
  theme: ThemePalette;
  saved: boolean;
  width: number;
  onToggleSave: (cardId: string) => void;
  onClose: () => void;
}

/**
 * Minimal editorial solution sheet for interactive FEED game cards, matching
 * `SolutionSheet` styling with a crisp Reanimated 2-pill `Shortcut | Visual` toggle.
 */
export const GameSolutionSheet = React.memo(function GameSolutionSheet({
  card,
  theme,
  saved,
  width,
  onToggleSave,
  onClose,
}: GameSolutionSheetProps) {
  const insets = useSafeAreaInsets();
  const palette = useMemo(() => getGamePalette(theme), [theme]);
  const [mode, setMode] = useState<GameSolutionMode>('shortcut');

  const switchWidth = Math.min(300, width - 40);
  const segWidth = (switchWidth - 8) / 2;
  const thumbX = useSharedValue(0);

  useEffect(() => {
    thumbX.value = withTiming(mode === 'shortcut' ? 0 : segWidth, {
      duration: SNAP_MS,
      easing: SNAP_EASE,
    });
  }, [mode, segWidth, thumbX]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: thumbX.value }],
  }));

  const typeLabel = getGameCardTypeLabel(card.type);
  const promptText = getGameCardPromptText(card);
  const answerSummary = getGameCardAnswerSummary(card);

  return (
    <View
      style={[
        styles.container,
        {
          width,
          paddingTop: Math.max(insets.top, 10) + 2,
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
    >
      {/* Minimal Header */}
      <View style={styles.topBar}>
        <ScaleButton
          style={[
            styles.iconButton,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
          onPress={onClose}
          accessibilityLabel="Back to drill"
        >
          <ArrowLeftIcon size={18} color={theme.textPrimary} />
        </ScaleButton>

        <View style={styles.titleCenter}>
          <Text style={[styles.headerTopic, { color: palette.terracotta }]}>
            {card.tag}
          </Text>
          <View style={styles.subRow}>
            <Sparkles size={12} color={theme.accentWarm} />
            <Text style={[styles.subText, { color: theme.textSecondary }]}>
              {typeLabel}
            </Text>
          </View>
        </View>

        <ScaleButton
          style={[
            styles.iconButton,
            {
              backgroundColor: saved ? theme.activePillBg : theme.surface,
              borderColor: saved ? theme.activePillBg : theme.border,
            },
          ]}
          onPress={() => onToggleSave(card.id)}
          accessibilityLabel={saved ? 'Remove bookmark' : 'Save drill'}
        >
          <Bookmark
            size={17}
            color={saved ? theme.activePillText : theme.textPrimary}
            fill={saved ? theme.activePillText : 'none'}
          />
        </ScaleButton>
      </View>

      <ScrollView
        nestedScrollEnabled
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Prompt Lead */}
        <Text style={[styles.promptLead, { color: theme.textPrimary }]}>
          {promptText}
        </Text>

        {/* Open-Canvas Knight Companion + Answer Summary */}
        <View style={styles.coachRow}>
          <View style={styles.mascotWrap}>
            <CharacterMascot size={74} mood="correct" />
          </View>

          <View style={styles.coachCol}>
            <View style={styles.answerRow}>
              <View
                style={[styles.checkDot, { backgroundColor: palette.emerald }]}
              >
                <Check size={12} color="#FAF8F4" strokeWidth={3} />
              </View>
              <Text
                style={[styles.answerText, { color: theme.textPrimary }]}
                numberOfLines={2}
              >
                {answerSummary}
              </Text>
            </View>
            <Text style={[styles.coachSub, { color: theme.textSecondary }]}>
              {mode === 'shortcut'
                ? 'Fast mental shortcut'
                : `${card.visualSteps.length}-step breakdown`}
            </Text>
          </View>
        </View>

        {/* 2-Pill Shortcut | Visual Toggle */}
        <View style={styles.switchHost}>
          <View
            style={[
              styles.switchTrack,
              {
                width: switchWidth,
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <Animated.View
              pointerEvents="none"
              style={[
                styles.switchThumb,
                {
                  width: segWidth,
                  backgroundColor: palette.terracotta,
                },
                thumbStyle,
              ]}
            />

            <Pressable
              style={[styles.switchSeg, { width: segWidth }]}
              onPress={() => setMode('shortcut')}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === 'shortcut' }}
            >
              <Text
                style={[
                  styles.switchLabel,
                  {
                    color:
                      mode === 'shortcut'
                        ? palette.terracottaText
                        : theme.textSecondary,
                  },
                ]}
              >
                Shortcut
              </Text>
            </Pressable>

            <Pressable
              style={[styles.switchSeg, { width: segWidth }]}
              onPress={() => setMode('visual')}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === 'visual' }}
            >
              <Text
                style={[
                  styles.switchLabel,
                  {
                    color:
                      mode === 'visual'
                        ? palette.terracottaText
                        : theme.textSecondary,
                  },
                ]}
              >
                Visual
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Open Body */}
        {mode === 'shortcut' ? (
          <View
            style={[
              styles.shortcutRail,
              { borderLeftColor: palette.terracotta },
            ]}
          >
            <Text style={[styles.eyebrow, { color: palette.terracotta }]}>
              EXAM SHORTCUT
            </Text>
            <Text style={[styles.shortcutText, { color: theme.textPrimary }]}>
              {card.shortcutNote}
            </Text>
          </View>
        ) : (
          <View style={styles.timelineWrap}>
            {card.visualSteps.map((step, idx) => {
              const isLast = idx === card.visualSteps.length - 1;
              return (
                <View key={`${card.id}-vs-${idx}`} style={styles.timelineItem}>
                  <View style={styles.railCol}>
                    <View
                      style={[
                        styles.stepCircle,
                        {
                          backgroundColor: isLast
                            ? palette.emerald
                            : theme.surface,
                          borderColor: isLast
                            ? palette.emerald
                            : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.stepNum,
                          {
                            color: isLast ? '#FAF8F4' : theme.textPrimary,
                          },
                        ]}
                      >
                        {idx + 1}
                      </Text>
                    </View>
                    {!isLast ? (
                      <View
                        style={[
                          styles.railStem,
                          { backgroundColor: palette.divider },
                        ]}
                      />
                    ) : null}
                  </View>

                  <View style={styles.stepContent}>
                    <Text
                      style={[styles.stepTitle, { color: theme.textPrimary }]}
                    >
                      {step.title}
                    </Text>
                    <Text
                      style={[
                        styles.stepDetail,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {step.detail}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCenter: {
    alignItems: 'center',
    gap: 2,
  },
  headerTopic: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    letterSpacing: 1.4,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  subText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    letterSpacing: 0.7,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 42,
    gap: 22,
  },
  promptLead: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 21,
    lineHeight: 29,
    letterSpacing: -0.35,
  },
  coachRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  mascotWrap: {
    marginLeft: -4,
  },
  coachCol: {
    flex: 1,
    gap: 4,
  },
  answerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  answerText: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 16,
    lineHeight: 21,
    fontVariant: ['tabular-nums'],
  },
  coachSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
  },
  switchHost: {
    alignItems: 'flex-start',
  },
  switchTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: 16,
    borderWidth: 1,
    position: 'relative',
  },
  switchThumb: {
    position: 'absolute',
    left: 4,
    top: 4,
    bottom: 4,
    borderRadius: 12,
  },
  switchSeg: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    zIndex: 1,
  },
  switchLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
  },
  shortcutRail: {
    borderLeftWidth: 2.5,
    paddingLeft: 18,
    paddingVertical: 6,
    gap: 10,
  },
  eyebrow: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: 1.3,
  },
  shortcutText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 18,
    lineHeight: 27,
    fontVariant: ['tabular-nums'],
  },
  timelineWrap: {
    gap: 4,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 14,
  },
  railCol: {
    alignItems: 'center',
    width: 27,
  },
  stepCircle: {
    width: 27,
    height: 27,
    borderRadius: 13.5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  railStem: {
    width: 1.5,
    flex: 1,
    marginVertical: 4,
    borderRadius: 1,
  },
  stepContent: {
    flex: 1,
    paddingBottom: 22,
    gap: 5,
  },
  stepTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15.5,
    paddingTop: 2,
  },
  stepDetail: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 14.5,
    lineHeight: 21,
    fontVariant: ['tabular-nums'],
  },
});
