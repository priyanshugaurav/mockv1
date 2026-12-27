import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Check, X } from 'lucide-react-native';
import {
  FeedCardCompletion,
  MistakeStepItem,
  SpotMistakeCardData,
} from '../../types/feedCards';
import { ThemePalette } from '../../theme/colors';
import { hapticError, hapticSuccess } from '../../utils/haptics';
import {
  getGamePalette,
  SNAP_EASE,
  SNAP_MS,
  triggerShakeSequence,
  triggerSnapSequence,
} from './feedGameShared';

interface StepRowProps {
  step: MistakeStepItem;
  index: number;
  state: 'idle' | 'wrong_pick' | 'revealed_bug';
  disabled: boolean;
  shakeKey: number;
  palette: ReturnType<typeof getGamePalette>;
  onPress: () => void;
}

const StepRow = React.memo(function StepRow({
  step,
  index,
  state,
  disabled,
  shakeKey,
  palette,
  onPress,
}: StepRowProps) {
  const translateX = useSharedValue(0);
  const scale = useSharedValue(1);
  const fixOpacity = useSharedValue(state === 'revealed_bug' ? 1 : 0);

  useEffect(() => {
    if (shakeKey > 0) {
      translateX.value = triggerShakeSequence();
    }
  }, [shakeKey, translateX]);

  useEffect(() => {
    if (state === 'revealed_bug') {
      scale.value = triggerSnapSequence();
      fixOpacity.value = withTiming(1, { duration: SNAP_MS, easing: SNAP_EASE });
    }
  }, [fixOpacity, scale, state]);

  const rowAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { scale: scale.value }],
  }));

  const fixAnimStyle = useAnimatedStyle(() => ({
    opacity: fixOpacity.value,
  }));

  const bg =
    state === 'revealed_bug'
      ? palette.emeraldBg
      : state === 'wrong_pick'
        ? palette.errorBg
        : palette.cardBg;

  const border =
    state === 'revealed_bug'
      ? palette.emerald
      : state === 'wrong_pick'
        ? palette.error
        : palette.cardBorder;

  return (
    <Animated.View style={rowAnimStyle}>
      <Pressable
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.stepCard,
          {
            backgroundColor: bg,
            borderColor: border,
            borderWidth: state !== 'idle' ? 1.5 : 1,
            opacity: pressed && !disabled ? 0.75 : 1,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Step ${index + 1}: ${step.text}`}
      >
        <View style={styles.stepTopRow}>
          <View
            style={[
              styles.stepNumBadge,
              {
                backgroundColor:
                  state === 'revealed_bug'
                    ? palette.emerald
                    : state === 'wrong_pick'
                      ? palette.error
                      : palette.divider,
              },
            ]}
          >
            {state === 'revealed_bug' ? (
              <Check size={12} color="#FAF8F4" strokeWidth={3} />
            ) : state === 'wrong_pick' ? (
              <X size={12} color="#FAF8F4" strokeWidth={3} />
            ) : (
              <Text
                style={[styles.stepNumText, { color: palette.textSecondary }]}
              >
                {index + 1}
              </Text>
            )}
          </View>

          <Text style={[styles.stepText, { color: palette.textPrimary }]}>
            {step.text}
          </Text>
        </View>

        {state === 'revealed_bug' && step.fix ? (
          <Animated.View
            style={[
              styles.fixWrap,
              { borderTopColor: palette.divider },
              fixAnimStyle,
            ]}
          >
            <Text style={[styles.fixLabel, { color: palette.emerald }]}>
              FIX
            </Text>
            <Text style={[styles.fixText, { color: palette.textPrimary }]}>
              {step.fix}
            </Text>
          </Animated.View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
});

interface SpotMistakeCardProps {
  card: SpotMistakeCardData;
  theme: ThemePalette;
  isCompleted: boolean;
  onComplete: (result: FeedCardCompletion) => void;
  metaTrailing?: React.ReactNode;
  toolbarSlot?: React.ReactNode;
  interactionHeight?: number;
  pinHeaderTop?: boolean;
}

/**
 * Shows a question + 3–4 numbered solution steps. Tapping the broken step
 * highlights it green and reveals its `fix` inline; tapping a valid step
 * shakes red and grants 1 retry before logging to Mistakes.
 */
export const SpotMistakeCard = React.memo(function SpotMistakeCard({
  card,
  theme,
  isCompleted,
  onComplete,
  metaTrailing,
  toolbarSlot,
  interactionHeight,
  pinHeaderTop = false,
}: SpotMistakeCardProps) {
  const palette = useMemo(() => getGamePalette(theme), [theme]);

  const [wrongPicks, setWrongPicks] = useState<Set<string>>(() => new Set());
  const [resolved, setResolved] = useState(isCompleted);
  const [shakeTicks, setShakeTicks] = useState<Record<string, number>>({});
  const startMsRef = useRef(0);
  const completedRef = useRef(isCompleted);

  useEffect(() => {
    startMsRef.current = Date.now();
  }, []);

  useEffect(() => {
    completedRef.current = isCompleted;
  }, [isCompleted]);

  const handleTapStep = useCallback(
    (step: MistakeStepItem) => {
      if (resolved || completedRef.current || wrongPicks.has(step.id)) return;

      if (step.isWrong) {
        setResolved(true);
        completedRef.current = true;
        hapticSuccess();
        onComplete({
          isCorrect: wrongPicks.size === 0,
          elapsedMs: Math.max(200, Date.now() - startMsRef.current),
          cardId: card.id,
        });
        return;
      }

      const nextWrong = new Set(wrongPicks);
      nextWrong.add(step.id);
      setWrongPicks(nextWrong);
      setShakeTicks((prev) => ({
        ...prev,
        [step.id]: (prev[step.id] ?? 0) + 1,
      }));
      hapticError();

      // Allow 1 retry; second miss reveals the real broken step and logs mistake
      if (nextWrong.size >= 2) {
        setResolved(true);
        completedRef.current = true;
        onComplete({
          isCorrect: false,
          elapsedMs: Math.max(200, Date.now() - startMsRef.current),
          cardId: card.id,
        });
      }
    },
    [card.id, onComplete, resolved, wrongPicks]
  );

  const isSplit = toolbarSlot !== undefined && interactionHeight !== undefined;

  const renderMeta = () => (
    <View style={styles.metaRow}>
      <Text style={[styles.typeBadge, { color: palette.terracotta }]}>
        SPOT MISTAKE
      </Text>
      <Text style={[styles.metaDot, { color: palette.textMuted }]}>·</Text>
      <Text
        style={[styles.tagText, { color: palette.textSecondary }]}
        numberOfLines={1}
      >
        {card.tag}
      </Text>
      {metaTrailing}
    </View>
  );

  const renderBody = () => (
    <>
      <View style={styles.stepsStack}>
        {card.steps.map((step, idx) => {
          const state =
            (resolved || isCompleted) && step.isWrong
              ? 'revealed_bug'
              : wrongPicks.has(step.id)
                ? 'wrong_pick'
                : 'idle';

          return (
            <StepRow
              key={step.id}
              step={step}
              index={idx}
              state={state}
              disabled={resolved || isCompleted || wrongPicks.has(step.id)}
              shakeKey={shakeTicks[step.id] ?? 0}
              palette={palette}
              onPress={() => handleTapStep(step)}
            />
          );
        })}
      </View>

      <Text
        style={[
          styles.hintText,
          {
            color: resolved
              ? wrongPicks.size === 0
                ? palette.emerald
                : palette.textSecondary
              : wrongPicks.size === 1
                ? palette.error
                : palette.textMuted,
          },
        ]}
      >
        {resolved
          ? wrongPicks.size === 0
            ? 'Sharp catch'
            : 'Added to Mistakes for review'
          : wrongPicks.size === 1
            ? 'That step is valid — 1 try left'
            : 'Tap the broken step'}
      </Text>
    </>
  );

  if (pinHeaderTop && !isSplit) {
    return (
      <View style={styles.rootPinned}>
        {renderMeta()}
        <View style={styles.pinnedBody}>
          <Text style={[styles.question, { color: palette.textPrimary }]}>
            {card.question}
          </Text>
          {renderBody()}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, isSplit && styles.rootSplit]}>
      <View style={isSplit ? styles.promptStage : styles.inlineStage}>
        {renderMeta()}

        <Text style={[styles.question, { color: palette.textPrimary }]}>
          {card.question}
        </Text>
      </View>

      {toolbarSlot}

      <View
        style={
          isSplit
            ? [styles.interactionZone, { height: interactionHeight }]
            : styles.inlineBody
        }
      >
        {renderBody()}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    width: '100%',
    gap: 14,
  },
  rootSplit: {
    flex: 1,
    gap: 0,
    justifyContent: 'space-between',
  },
  rootPinned: {
    flex: 1,
    width: '100%',
  },
  pinnedBody: {
    flex: 1,
    justifyContent: 'center',
    gap: 12,
  },
  inlineStage: {
    gap: 12,
  },
  promptStage: {
    flex: 1,
    justifyContent: 'center',
    gap: 12,
    paddingBottom: 10,
  },
  inlineBody: {
    gap: 12,
  },
  interactionZone: {
    width: '100%',
    justifyContent: 'center',
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  typeBadge: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: 1.2,
  },
  metaDot: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  tagText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    letterSpacing: 0.9,
    flex: 1,
  },
  question: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 19.5,
    lineHeight: 27,
    letterSpacing: -0.3,
  },
  stepsStack: {
    gap: 7,
  },
  stepCard: {
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 10.5,
    gap: 7,
  },
  stepTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  stepNumBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  stepText: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14.5,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },
  fixWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 9,
    paddingLeft: 33,
    gap: 2,
  },
  fixLabel: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10,
    letterSpacing: 1.1,
  },
  fixText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
    lineHeight: 18,
    fontVariant: ['tabular-nums'],
  },
  hintText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
  },
});
