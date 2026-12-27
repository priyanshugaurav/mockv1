import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import {
  FeedCardCompletion,
  FillBlankCardData,
} from '../../types/feedCards';
import { ThemePalette } from '../../theme/colors';
import {
  hapticError,
  hapticLight,
  hapticSuccess,
} from '../../utils/haptics';
import {
  getGamePalette,
  triggerShakeSequence,
  triggerSnapSequence,
} from './feedGameShared';

interface BlankSlotProps {
  value: string | undefined;
  isActive: boolean;
  grade: 'idle' | 'correct' | 'wrong';
  palette: ReturnType<typeof getGamePalette>;
  onPress: () => void;
}

function BlankSlot({
  value,
  isActive,
  grade,
  palette,
  onPress,
}: BlankSlotProps) {
  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);

  useEffect(() => {
    if (grade === 'correct' || (value && grade === 'idle')) {
      scale.value = triggerSnapSequence();
    } else if (grade === 'wrong') {
      translateX.value = triggerShakeSequence();
    }
  }, [grade, scale, translateX, value]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { scale: scale.value }],
  }));

  const bg =
    grade === 'correct'
      ? palette.emeraldBg
      : grade === 'wrong'
        ? palette.errorBg
        : value
          ? palette.activeBg
          : 'transparent';

  const border =
    grade === 'correct'
      ? palette.emerald
      : grade === 'wrong'
        ? palette.error
        : isActive || value
          ? palette.activeBorder
          : palette.textMuted;

  return (
    <Animated.View style={animStyle}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.slot,
          {
            backgroundColor: bg,
            borderColor: border,
            borderStyle: value || grade !== 'idle' ? 'solid' : 'dashed',
            opacity: pressed ? 0.72 : 1,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={value ? `Filled blank ${value}, tap to clear` : 'Empty blank'}
      >
        <Text
          style={[
            styles.slotText,
            {
              color:
                grade === 'correct'
                  ? palette.emerald
                  : grade === 'wrong'
                    ? palette.error
                    : value
                      ? palette.textPrimary
                      : palette.textMuted,
            },
          ]}
        >
          {value ?? ' ? '}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

interface FillBlankCardProps {
  card: FillBlankCardData;
  theme: ThemePalette;
  isCompleted: boolean;
  onComplete: (result: FeedCardCompletion) => void;
  metaTrailing?: React.ReactNode;
  toolbarSlot?: React.ReactNode;
  interactionHeight?: number;
  pinHeaderTop?: boolean;
}

/**
 * Formula fill-in-the-blank card with inline dashed `[ ? ]` slots and a thumb-zone
 * chip bank (3–4 chips). Auto-grades as soon as every blank is filled.
 */
export const FillBlankCard = React.memo(function FillBlankCard({
  card,
  theme,
  isCompleted,
  onComplete,
  metaTrailing,
  toolbarSlot,
  interactionHeight,
  pinHeaderTop = false,
}: FillBlankCardProps) {
  const palette = useMemo(() => getGamePalette(theme), [theme]);

  const blankIds = useMemo(() => {
    const ids: string[] = [];
    for (const part of card.formulaParts) {
      if (typeof part !== 'string') ids.push(part.blankId);
    }
    return ids;
  }, [card.formulaParts]);

  const [fills, setFills] = useState<Record<string, string>>({});
  const [graded, setGraded] = useState(isCompleted);
  const startMsRef = useRef(0);
  const completedRef = useRef(isCompleted);

  useEffect(() => {
    startMsRef.current = Date.now();
  }, []);

  useEffect(() => {
    completedRef.current = isCompleted;
  }, [isCompleted]);

  const usedChips = useMemo(() => {
    const used = new Set<string>();
    for (const val of Object.values(fills)) used.add(val);
    return used;
  }, [fills]);

  const activeBlankId = useMemo(
    () => blankIds.find((id) => !fills[id]) ?? null,
    [blankIds, fills]
  );

  const handleTapChip = useCallback(
    (chip: string) => {
      if (graded || completedRef.current || usedChips.has(chip)) return;
      if (!activeBlankId) return;

      hapticLight();
      const nextFills = { ...fills, [activeBlankId]: chip };
      setFills(nextFills);

      const allFilled = blankIds.every((id) => Boolean(nextFills[id]));
      if (allFilled) {
        const isCorrect = blankIds.every(
          (id) => nextFills[id] === card.correctMap[id]
        );
        setGraded(true);
        completedRef.current = true;
        if (isCorrect) hapticSuccess();
        else hapticError();

        onComplete({
          isCorrect,
          elapsedMs: Math.max(200, Date.now() - startMsRef.current),
          cardId: card.id,
        });
      }
    },
    [activeBlankId, blankIds, card.correctMap, card.id, fills, graded, onComplete, usedChips]
  );

  const handleTapBlank = useCallback(
    (blankId: string) => {
      if (graded || completedRef.current || !fills[blankId]) return;
      hapticLight();
      setFills((prev) => {
        const next = { ...prev };
        delete next[blankId];
        return next;
      });
    },
    [fills, graded]
  );

  const isAllCorrect =
    graded &&
    blankIds.every((id) => (fills[id] ?? card.correctMap[id]) === card.correctMap[id]);
  const hasWrongSlot =
    graded &&
    blankIds.some((id) => fills[id] !== undefined && fills[id] !== card.correctMap[id]);

  const isSplit = toolbarSlot !== undefined && interactionHeight !== undefined;

  const renderMeta = () => (
    <View style={styles.metaRow}>
      <Text style={[styles.typeBadge, { color: palette.terracotta }]}>
        FILL BLANK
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
      {/* Inline Formula Canvas */}
      <View
        style={[
          styles.formulaBox,
          { backgroundColor: palette.cardBg, borderColor: palette.cardBorder },
        ]}
      >
        <View style={styles.formulaRow}>
          {card.formulaParts.map((part, idx) => {
            if (typeof part === 'string') {
              return (
                <Text
                  key={`txt-${idx}`}
                  style={[styles.formulaText, { color: palette.textPrimary }]}
                >
                  {part}
                </Text>
              );
            }

            const filledVal = fills[part.blankId] ?? (isCompleted ? card.correctMap[part.blankId] : undefined);
            const isSlotRight =
              graded && filledVal === card.correctMap[part.blankId];
            const grade = graded
              ? isSlotRight
                ? 'correct'
                : 'wrong'
              : 'idle';

            return (
              <BlankSlot
                key={part.blankId}
                value={filledVal}
                isActive={!graded && activeBlankId === part.blankId}
                grade={grade}
                palette={palette}
                onPress={() => handleTapBlank(part.blankId)}
              />
            );
          })}
        </View>
      </View>

      {hasWrongSlot ? (
        <View
          style={[
            styles.correctionRow,
            { backgroundColor: palette.emeraldBg, borderColor: palette.emerald },
          ]}
        >
          <Text style={[styles.correctionLabel, { color: palette.emerald }]}>
            Correct:
          </Text>
          <Text style={[styles.correctionValue, { color: palette.textPrimary }]}>
            {card.formulaParts
              .map((p) => (typeof p === 'string' ? p : card.correctMap[p.blankId]))
              .join('')}
          </Text>
        </View>
      ) : null}

      {/* Chip Bank in Thumb Zone */}
      <View style={styles.bankWrap}>
        {card.bank.map((chip) => {
          const isUsed = usedChips.has(chip);
          const isDisabled = graded || isUsed;

          return (
            <Pressable
              key={chip}
              disabled={isDisabled}
              onPress={() => handleTapChip(chip)}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: isUsed ? 'transparent' : palette.cardBg,
                  borderColor: isUsed ? palette.divider : palette.cardBorder,
                  opacity: isUsed ? 0.35 : pressed ? 0.7 : 1,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ disabled: isDisabled }}
            >
              <Text style={[styles.chipText, { color: palette.textPrimary }]}>
                {chip}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text
        style={[
          styles.hintText,
          {
            color: graded
              ? isAllCorrect && !hasWrongSlot
                ? palette.emerald
                : palette.error
              : palette.textMuted,
          },
        ]}
      >
        {graded
          ? hasWrongSlot
            ? 'Review the formula above'
            : 'Formula locked in'
          : 'Tap a chip to fill · tap a filled blank to return it'}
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
    gap: 16,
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
  formulaBox: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formulaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  formulaText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 21,
    lineHeight: 30,
    fontVariant: ['tabular-nums'],
  },
  slot: {
    minWidth: 56,
    height: 38,
    borderRadius: 10,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17,
    fontVariant: ['tabular-nums'],
  },
  correctionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  correctionLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  correctionValue: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  bankWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  chip: {
    minWidth: 74,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 17,
    fontVariant: ['tabular-nums'],
  },
  hintText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
  },
});
