import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import {
  CompareCardData,
  CompareOperator,
  FeedCardCompletion,
} from '../../types/feedCards';
import { ThemePalette } from '../../theme/colors';
import { hapticError, hapticSuccess } from '../../utils/haptics';
import {
  getGamePalette,
  triggerShakeSequence,
  triggerSnapSequence,
} from './feedGameShared';

const OPERATORS: CompareOperator[] = ['<', '=', '>'];

interface OpButtonProps {
  op: CompareOperator;
  state: 'idle' | 'correct' | 'wrong' | 'dim';
  disabled: boolean;
  shakeKey: number;
  snapKey: number;
  palette: ReturnType<typeof getGamePalette>;
  onPress: () => void;
}

const OpButton = React.memo(function OpButton({
  op,
  state,
  disabled,
  shakeKey,
  snapKey,
  palette,
  onPress,
}: OpButtonProps) {
  const translateX = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    if (shakeKey > 0) translateX.value = triggerShakeSequence();
  }, [shakeKey, translateX]);

  useEffect(() => {
    if (snapKey > 0) scale.value = triggerSnapSequence();
  }, [snapKey, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { scale: scale.value }],
  }));

  const bg =
    state === 'correct'
      ? palette.emeraldBg
      : state === 'wrong'
        ? palette.errorBg
        : palette.cardBg;
  const border =
    state === 'correct'
      ? palette.emerald
      : state === 'wrong'
        ? palette.error
        : palette.cardBorder;
  const color =
    state === 'correct'
      ? palette.emerald
      : state === 'wrong'
        ? palette.error
        : palette.textPrimary;

  return (
    <Animated.View style={[styles.opBtnHost, animStyle]}>
      <Pressable
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.opBtn,
          {
            backgroundColor: bg,
            borderColor: border,
            borderWidth: state === 'correct' || state === 'wrong' ? 1.5 : 1,
            opacity: state === 'dim' ? 0.36 : pressed && !disabled ? 0.7 : 1,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Compare operator ${op}`}
      >
        <Text style={[styles.opSymbol, { color }]}>{op}</Text>
      </Pressable>
    </Animated.View>
  );
});

interface CompareCardProps {
  card: CompareCardData;
  theme: ThemePalette;
  isCompleted: boolean;
  onComplete: (result: FeedCardCompletion) => void;
  metaTrailing?: React.ReactNode;
  toolbarSlot?: React.ReactNode;
  interactionHeight?: number;
  pinHeaderTop?: boolean;
}

/**
 * Side-by-side math comparison card with 3 oversized thumb operator buttons
 * (`<`, `=`, `>`). Instant grade on tap.
 */
export const CompareCard = React.memo(function CompareCard({
  card,
  theme,
  isCompleted,
  onComplete,
  metaTrailing,
  toolbarSlot,
  interactionHeight,
  pinHeaderTop = false,
}: CompareCardProps) {
  const palette = useMemo(() => getGamePalette(theme), [theme]);

  const [picked, setPicked] = useState<CompareOperator | null>(null);
  const [shakeTicks, setShakeTicks] = useState<Record<string, number>>({});
  const [snapTicks, setSnapTicks] = useState<Record<string, number>>({});
  const startMsRef = useRef(0);
  const completedRef = useRef(isCompleted);

  useEffect(() => {
    startMsRef.current = Date.now();
  }, []);

  useEffect(() => {
    completedRef.current = isCompleted;
  }, [isCompleted]);

  const graded = picked !== null || isCompleted;

  const handlePick = useCallback(
    (op: CompareOperator) => {
      if (graded || completedRef.current) return;
      const isCorrect = op === card.answer;
      setPicked(op);
      completedRef.current = true;

      if (isCorrect) {
        setSnapTicks((prev) => ({ ...prev, [op]: (prev[op] ?? 0) + 1 }));
        hapticSuccess();
      } else {
        setShakeTicks((prev) => ({ ...prev, [op]: (prev[op] ?? 0) + 1 }));
        hapticError();
      }

      onComplete({
        isCorrect,
        elapsedMs: Math.max(200, Date.now() - startMsRef.current),
        cardId: card.id,
      });
    },
    [card.answer, card.id, graded, onComplete]
  );

  const isSplit = toolbarSlot !== undefined && interactionHeight !== undefined;

  const renderMeta = () => (
    <View style={styles.metaRow}>
      <Text style={[styles.typeBadge, { color: palette.terracotta }]}>
        COMPARE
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

  const renderInteractive = () => (
    <>
      {/* Side-by-Side Expression Cards */}
      <View style={styles.compareRow}>
        <View
          style={[
            styles.exprCard,
            { backgroundColor: palette.cardBg, borderColor: palette.cardBorder },
          ]}
        >
          <Text style={[styles.exprEyebrow, { color: palette.textMuted }]}>
            LEFT
          </Text>
          <Text
            style={[styles.exprValue, { color: palette.textPrimary }]}
            adjustsFontSizeToFit
            numberOfLines={2}
          >
            {card.leftExpr}
          </Text>
        </View>

        <View
          style={[
            styles.centerSymbol,
            {
              backgroundColor: graded
                ? picked === card.answer || isCompleted
                  ? palette.emeraldBg
                  : palette.errorBg
                : palette.cardBg,
              borderColor: graded
                ? picked === card.answer || isCompleted
                  ? palette.emerald
                  : palette.error
                : palette.cardBorder,
            },
          ]}
        >
          <Text
            style={[
              styles.centerSymbolText,
              {
                color: graded
                  ? picked === card.answer || isCompleted
                    ? palette.emerald
                    : palette.error
                  : palette.textMuted,
              },
            ]}
          >
            {graded ? card.answer : '?'}
          </Text>
        </View>

        <View
          style={[
            styles.exprCard,
            { backgroundColor: palette.cardBg, borderColor: palette.cardBorder },
          ]}
        >
          <Text style={[styles.exprEyebrow, { color: palette.textMuted }]}>
            RIGHT
          </Text>
          <Text
            style={[styles.exprValue, { color: palette.textPrimary }]}
            adjustsFontSizeToFit
            numberOfLines={2}
          >
            {card.rightExpr}
          </Text>
        </View>
      </View>

      {/* 3 Oversized Thumb Buttons */}
      <View style={styles.operatorsRow}>
        {OPERATORS.map((op) => {
          const state = !graded
            ? 'idle'
            : op === card.answer
              ? 'correct'
              : picked === op
                ? 'wrong'
                : 'dim';

          return (
            <OpButton
              key={op}
              op={op}
              state={state}
              disabled={graded}
              shakeKey={shakeTicks[op] ?? 0}
              snapKey={snapTicks[op] ?? 0}
              palette={palette}
              onPress={() => handlePick(op)}
            />
          );
        })}
      </View>

      <Text style={[styles.hintText, { color: palette.textMuted }]}>
        {graded
          ? `${card.leftExpr}  ${card.answer}  ${card.rightExpr}`
          : 'Tap the true relation'}
      </Text>
    </>
  );

  if (pinHeaderTop && !isSplit) {
    return (
      <View style={styles.rootPinned}>
        {renderMeta()}
        <View style={styles.pinnedBody}>
          {card.prompt ? (
            <Text style={[styles.prompt, { color: palette.textPrimary }]}>
              {card.prompt}
            </Text>
          ) : null}
          {renderInteractive()}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, isSplit && styles.rootSplit]}>
      <View style={isSplit ? styles.promptStage : styles.inlineStage}>
        {renderMeta()}

        {card.prompt ? (
          <Text style={[styles.prompt, { color: palette.textPrimary }]}>
            {card.prompt}
          </Text>
        ) : null}
      </View>

      {toolbarSlot}

      <View
        style={
          isSplit
            ? [styles.interactionZone, { height: interactionHeight }]
            : styles.inlineBody
        }
      >
        {renderInteractive()}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    width: '100%',
    gap: 18,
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
    gap: 14,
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
    gap: 14,
  },
  interactionZone: {
    width: '100%',
    justifyContent: 'center',
    gap: 14,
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
  prompt: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 20,
    lineHeight: 27,
    letterSpacing: -0.3,
  },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  exprCard: {
    flex: 1,
    minHeight: 136,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  exprEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.3,
  },
  exprValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 21,
    lineHeight: 28,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  centerSymbol: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerSymbolText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17,
  },
  operatorsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  opBtnHost: {
    flex: 1,
  },
  opBtn: {
    height: 68,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  opSymbol: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 30,
    lineHeight: 34,
  },
  hintText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
});
