import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import {
  FeedCardCompletion,
  OrderAscCardData,
  OrderAscItem,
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

interface OrderTileProps {
  item: OrderAscItem;
  rank: number | null;
  grade: 'idle' | 'correct' | 'wrong';
  disabled: boolean;
  shakeKey: number;
  palette: ReturnType<typeof getGamePalette>;
  onPress: () => void;
}

const OrderTile = React.memo(function OrderTile({
  item,
  rank,
  grade,
  disabled,
  shakeKey,
  palette,
  onPress,
}: OrderTileProps) {
  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);

  useEffect(() => {
    if (rank !== null && grade === 'idle') {
      scale.value = triggerSnapSequence();
    }
  }, [grade, rank, scale]);

  useEffect(() => {
    if (shakeKey > 0) {
      translateX.value = triggerShakeSequence();
    }
  }, [shakeKey, translateX]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { scale: scale.value }],
  }));

  const bg =
    grade === 'correct'
      ? palette.emeraldBg
      : grade === 'wrong'
        ? palette.errorBg
        : rank !== null
          ? palette.activeBg
          : palette.cardBg;

  const border =
    grade === 'correct'
      ? palette.emerald
      : grade === 'wrong'
        ? palette.error
        : rank !== null
          ? palette.activeBorder
          : palette.cardBorder;

  const badgeBg =
    grade === 'correct'
      ? palette.emerald
      : grade === 'wrong'
        ? palette.error
        : palette.terracotta;

  return (
    <Animated.View style={[styles.tileHost, animStyle]}>
      <Pressable
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.tile,
          {
            backgroundColor: bg,
            borderColor: border,
            borderWidth: rank !== null || grade !== 'idle' ? 1.5 : 1,
            opacity: pressed && !disabled ? 0.72 : 1,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${item.label}${rank ? `, position ${rank}` : ''}`}
      >
        <View style={styles.badgeSlot}>
          {rank !== null ? (
            <View style={[styles.rankBadge, { backgroundColor: badgeBg }]}>
              <Text style={styles.rankText}>{rank}</Text>
            </View>
          ) : (
            <View
              style={[styles.emptyBadge, { borderColor: palette.cardBorder }]}
            />
          )}
        </View>

        <Text style={[styles.tileLabel, { color: palette.textPrimary }]}>
          {item.label}
        </Text>
      </Pressable>
    </Animated.View>
  );
});

interface OrderAscCardProps {
  card: OrderAscCardData;
  theme: ThemePalette;
  isCompleted: boolean;
  onComplete: (result: FeedCardCompletion) => void;
  metaTrailing?: React.ReactNode;
  toolbarSlot?: React.ReactNode;
  interactionHeight?: number;
  pinHeaderTop?: boolean;
}

/**
 * 2×2 ascending-order tap card. Tapping assigns 1→4 badges (tapping again
 * unselects & renumbers); auto-grades when all 4 are numbered.
 */
export const OrderAscCard = React.memo(function OrderAscCard({
  card,
  theme,
  isCompleted,
  onComplete,
  metaTrailing,
  toolbarSlot,
  interactionHeight,
  pinHeaderTop = false,
}: OrderAscCardProps) {
  const palette = useMemo(() => getGamePalette(theme), [theme]);
  const items = useMemo(() => card.items.slice(0, 4), [card.items]);

  const correctOrderIds = useMemo(
    () =>
      [...items]
        .sort((a, b) => a.value - b.value)
        .map((it) => it.id),
    [items]
  );

  const [pickedOrder, setPickedOrder] = useState<string[]>([]);
  const [graded, setGraded] = useState(isCompleted);
  const [shakeTicks, setShakeTicks] = useState<Record<string, number>>({});
  const startMsRef = useRef(0);
  const completedRef = useRef(isCompleted);

  useEffect(() => {
    startMsRef.current = Date.now();
  }, []);

  useEffect(() => {
    completedRef.current = isCompleted;
  }, [isCompleted]);

  const handleTapTile = useCallback(
    (itemId: string) => {
      if (graded || completedRef.current) return;
      hapticLight();

      const existingIdx = pickedOrder.indexOf(itemId);
      if (existingIdx >= 0) {
        setPickedOrder((prev) => prev.filter((id) => id !== itemId));
        return;
      }

      const nextOrder = [...pickedOrder, itemId];
      setPickedOrder(nextOrder);

      if (nextOrder.length === items.length) {
        const wrongIds: Record<string, number> = {};
        let allCorrect = true;
        nextOrder.forEach((id, idx) => {
          if (id !== correctOrderIds[idx]) {
            allCorrect = false;
            wrongIds[id] = (shakeTicks[id] ?? 0) + 1;
          }
        });

        setGraded(true);
        completedRef.current = true;
        if (allCorrect) {
          hapticSuccess();
        } else {
          setShakeTicks((prev) => ({ ...prev, ...wrongIds }));
          hapticError();
        }

        onComplete({
          isCorrect: allCorrect,
          elapsedMs: Math.max(200, Date.now() - startMsRef.current),
          cardId: card.id,
        });
      }
    },
    [card.id, correctOrderIds, graded, items.length, onComplete, pickedOrder, shakeTicks]
  );

  const correctSequenceText = useMemo(
    () =>
      correctOrderIds
        .map((id) => items.find((it) => it.id === id)?.label ?? '')
        .join('  <  '),
    [correctOrderIds, items]
  );

  const hasWrong =
    graded &&
    pickedOrder.some((id, idx) => id !== correctOrderIds[idx]);

  const isSplit = toolbarSlot !== undefined && interactionHeight !== undefined;

  const renderMeta = () => (
    <View style={styles.metaRow}>
      <Text style={[styles.typeBadge, { color: palette.terracotta }]}>
        ORDER ASC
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
      {/* 2x2 Tap Grid */}
      <View style={styles.grid}>
        {[0, 2].map((rowStart) => (
          <View key={`row-${rowStart}`} style={styles.gridRow}>
            {items.slice(rowStart, rowStart + 2).map((item) => {
              const pickedIdx = pickedOrder.indexOf(item.id);
              const displayRank =
                pickedIdx >= 0
                  ? pickedIdx + 1
                  : isCompleted
                    ? correctOrderIds.indexOf(item.id) + 1
                    : null;
              const isTileRight =
                graded &&
                (isCompleted && pickedOrder.length === 0
                  ? true
                  : pickedIdx === correctOrderIds.indexOf(item.id));
              const grade = graded ? (isTileRight ? 'correct' : 'wrong') : 'idle';

              return (
                <OrderTile
                  key={item.id}
                  item={item}
                  rank={displayRank}
                  grade={grade}
                  disabled={graded}
                  shakeKey={shakeTicks[item.id] ?? 0}
                  palette={palette}
                  onPress={() => handleTapTile(item.id)}
                />
              );
            })}
          </View>
        ))}
      </View>

      {hasWrong ? (
        <View
          style={[
            styles.answerBanner,
            { backgroundColor: palette.emeraldBg, borderColor: palette.emerald },
          ]}
        >
          <Text style={[styles.answerLabel, { color: palette.emerald }]}>
            ORDER
          </Text>
          <Text style={[styles.answerText, { color: palette.textPrimary }]}>
            {correctSequenceText}
          </Text>
        </View>
      ) : null}

      <Text style={[styles.hintText, { color: palette.textMuted }]}>
        {graded
          ? hasWrong
            ? 'Compare the ascending sequence above'
            : 'Perfect ascending order'
          : 'Tap tiles in order · tap again to unselect'}
      </Text>
    </>
  );

  if (pinHeaderTop && !isSplit) {
    return (
      <View style={styles.rootPinned}>
        {renderMeta()}
        <View style={styles.pinnedBody}>
          <Text style={[styles.prompt, { color: palette.textPrimary }]}>
            {card.prompt}
          </Text>
          {renderInteractive()}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, isSplit && styles.rootSplit]}>
      <View style={isSplit ? styles.promptStage : styles.inlineStage}>
        {renderMeta()}

        <Text style={[styles.prompt, { color: palette.textPrimary }]}>
          {card.prompt}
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
    gap: 12,
  },
  interactionZone: {
    width: '100%',
    justifyContent: 'center',
    gap: 10,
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
    fontSize: 20.5,
    lineHeight: 28,
    letterSpacing: -0.35,
  },
  grid: {
    gap: 10,
    marginTop: 4,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tileHost: {
    flex: 1,
  },
  tile: {
    height: 116,
    borderRadius: 18,
    padding: 15,
    justifyContent: 'space-between',
  },
  badgeSlot: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    color: '#FAF8F4',
    fontVariant: ['tabular-nums'],
  },
  emptyBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.25,
    borderStyle: 'dashed',
  },
  tileLabel: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 25,
    fontVariant: ['tabular-nums'],
  },
  answerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  answerLabel: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10,
    letterSpacing: 1,
  },
  answerText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  hintText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
  },
});
