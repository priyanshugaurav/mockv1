import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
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
import { getGamePalette, triggerSnapSequence } from './feedGameShared';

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
      translateX.value = withSequence(
        withTiming(-5, { duration: 48, easing: Easing.inOut(Easing.sin) }),
        withTiming(5, { duration: 58, easing: Easing.inOut(Easing.sin) }),
        withTiming(-2, { duration: 48, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 44, easing: Easing.out(Easing.cubic) })
      );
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
          : isActive
            ? 'rgba(168, 88, 79, 0.08)'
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
        accessibilityLabel={
          value ? `Filled blank ${value}, tap to clear` : 'Empty blank'
        }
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
                      : isActive
                        ? palette.terracotta
                        : palette.textMuted,
            },
          ]}
        >
          {value ?? '?'}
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
}

/**
 * Formula fill-in-the-blank card with centered inline slots and a perfectly
 * symmetric 2×2 (for 4 chips) or 1×3 (for 3 chips) option bank.
 */
export const FillBlankCard = React.memo(function FillBlankCard({
  card,
  theme,
  isCompleted,
  onComplete,
  metaTrailing,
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
    [
      activeBlankId,
      blankIds,
      card.correctMap,
      card.id,
      fills,
      graded,
      onComplete,
      usedChips,
    ]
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
    blankIds.every(
      (id) => (fills[id] ?? card.correctMap[id]) === card.correctMap[id]
    );
  const hasWrongSlot =
    graded &&
    blankIds.some(
      (id) => fills[id] !== undefined && fills[id] !== card.correctMap[id]
    );

  // Build symmetric rows: 2x2 for 4 chips, single 1xN row for <=3 chips
  const chipRows = useMemo(() => {
    if (card.bank.length === 4) {
      return [card.bank.slice(0, 2), card.bank.slice(2, 4)];
    }
    return [card.bank];
  }, [card.bank]);

  return (
    <View style={styles.root}>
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

      {card.prompt ? (
        <Text style={[styles.prompt, { color: palette.textPrimary }]}>
          {card.prompt}
        </Text>
      ) : null}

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

            const filledVal =
              fills[part.blankId] ??
              (isCompleted ? card.correctMap[part.blankId] : undefined);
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
            CORRECT
          </Text>
          <Text style={[styles.correctionValue, { color: palette.textPrimary }]}>
            {card.formulaParts
              .map((p) =>
                typeof p === 'string' ? p : card.correctMap[p.blankId]
              )
              .join('')}
          </Text>
        </View>
      ) : null}

      {/* Symmetric Equal-Width Option Bank */}
      <View style={styles.bankSection}>
        <Text style={[styles.bankEyebrow, { color: palette.textMuted }]}>
          OPTIONS
        </Text>

        <View style={styles.bankGrid}>
          {chipRows.map((row, rIdx) => (
            <View key={`row-${rIdx}`} style={styles.bankRow}>
              {row.map((chip) => {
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
                        backgroundColor: isUsed
                          ? 'transparent'
                          : palette.cardBg,
                        borderColor: isUsed
                          ? palette.divider
                          : palette.cardBorder,
                        borderStyle: isUsed ? 'dashed' : 'solid',
                        opacity: isUsed ? 0.35 : pressed ? 0.72 : 1,
                        transform: [{ scale: pressed && !isDisabled ? 0.97 : 1 }],
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: isDisabled }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: palette.textPrimary },
                      ]}
                      numberOfLines={1}
                    >
                      {chip}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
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
          : 'Tap an option to fill · tap a filled slot to clear'}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    width: '100%',
    gap: 16,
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
    paddingVertical: 26,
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
    lineHeight: 32,
    fontVariant: ['tabular-nums'],
  },
  slot: {
    minWidth: 58,
    height: 40,
    borderRadius: 11,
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
    paddingVertical: 10,
  },
  correctionLabel: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10,
    letterSpacing: 1,
  },
  correctionValue: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  bankSection: {
    gap: 8,
  },
  bankEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.3,
    paddingHorizontal: 2,
  },
  bankGrid: {
    gap: 10,
  },
  bankRow: {
    flexDirection: 'row',
    gap: 10,
  },
  chip: {
    flex: 1,
    height: 54,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 18,
    fontVariant: ['tabular-nums'],
  },
  hintText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
  },
});
