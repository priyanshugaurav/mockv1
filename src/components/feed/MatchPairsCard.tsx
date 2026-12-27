import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Check } from 'lucide-react-native';
import {
  FeedCardCompletion,
  MatchPairsCardData,
} from '../../types/feedCards';
import { ThemePalette } from '../../theme/colors';
import {
  hapticError,
  hapticLight,
  hapticSuccess,
} from '../../utils/haptics';
import {
  deterministicShuffle,
  getGamePalette,
  SNAP_EASE,
  SNAP_MS,
  triggerShakeSequence,
  triggerSnapSequence,
} from './feedGameShared';

interface MatchTileProps {
  label: string;
  isSelected: boolean;
  isMatched: boolean;
  isWrongFlash: boolean;
  shakeKey: number;
  matchKey: number;
  palette: ReturnType<typeof getGamePalette>;
  onPress: () => void;
}

const MatchTile = React.memo(function MatchTile({
  label,
  isSelected,
  isMatched,
  isWrongFlash,
  shakeKey,
  matchKey,
  palette,
  onPress,
}: MatchTileProps) {
  const translateX = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    if (shakeKey > 0) {
      translateX.value = triggerShakeSequence();
    }
  }, [shakeKey, translateX]);

  useEffect(() => {
    if (matchKey > 0) {
      scale.value = triggerSnapSequence();
    }
  }, [matchKey, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { scale: scale.value }],
  }));

  const bg = isMatched
    ? palette.emeraldBg
    : isWrongFlash
      ? palette.errorBg
      : isSelected
        ? palette.activeBg
        : palette.cardBg;

  const border = isMatched
    ? palette.emerald
    : isWrongFlash
      ? palette.error
      : isSelected
        ? palette.activeBorder
        : palette.cardBorder;

  return (
    <Animated.View style={[animStyle, isMatched && styles.matchedOpacity]}>
      <Pressable
        disabled={isMatched}
        onPress={onPress}
        style={({ pressed }) => [
          styles.tile,
          {
            backgroundColor: bg,
            borderColor: border,
            borderWidth: isMatched || isSelected || isWrongFlash ? 1.5 : 1,
            opacity: pressed && !isMatched ? 0.72 : 1,
          },
        ]}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected, disabled: isMatched }}
      >
        <Text
          style={[
            styles.tileText,
            { color: isMatched ? palette.emerald : palette.textPrimary },
          ]}
          numberOfLines={2}
        >
          {label}
        </Text>
        {isMatched ? (
          <Check size={14} color={palette.emerald} strokeWidth={3} />
        ) : null}
      </Pressable>
    </Animated.View>
  );
});

interface MatchPairsCardProps {
  card: MatchPairsCardData;
  theme: ThemePalette;
  isCompleted: boolean;
  onComplete: (result: FeedCardCompletion) => void;
  metaTrailing?: React.ReactNode;
  toolbarSlot?: React.ReactNode;
  interactionHeight?: number;
  pinHeaderTop?: boolean;
}

/**
 * Two-column tap-to-match card (4 pairs max, deterministically shuffled right column).
 * Matches lock with emerald border + haptic success; mismatches briefly shake red.
 */
export const MatchPairsCard = React.memo(function MatchPairsCard({
  card,
  theme,
  isCompleted,
  onComplete,
  metaTrailing,
  toolbarSlot,
  interactionHeight,
  pinHeaderTop = false,
}: MatchPairsCardProps) {
  const palette = useMemo(() => getGamePalette(theme), [theme]);
  const pairs = useMemo(() => card.pairs.slice(0, 4), [card.pairs]);
  const shuffledRight = useMemo(
    () => deterministicShuffle(pairs, `${card.id}-right`),
    [card.id, pairs]
  );

  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(() => new Set());
  const [wrongPair, setWrongPair] = useState<{
    leftId: string;
    rightId: string;
  } | null>(null);
  const [shakeTicks, setShakeTicks] = useState<Record<string, number>>({});
  const [matchTicks, setMatchTicks] = useState<Record<string, number>>({});

  const mistakesRef = useRef(0);
  const startMsRef = useRef(0);
  const completedRef = useRef(isCompleted);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progress = useSharedValue(isCompleted ? 1 : 0);

  useEffect(() => {
    startMsRef.current = Date.now();
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  useEffect(() => {
    completedRef.current = isCompleted;
  }, [isCompleted]);

  const progressStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.value }],
    transformOrigin: 'left',
  }));

  const evaluatePair = useCallback(
    (leftId: string, rightId: string) => {
      if (completedRef.current) return;

      if (leftId === rightId) {
        const nextMatched = new Set(matchedIds);
        nextMatched.add(leftId);
        setMatchedIds(nextMatched);
        setSelectedLeft(null);
        setSelectedRight(null);
        setWrongPair(null);
        setMatchTicks((prev) => ({
          ...prev,
          [`L-${leftId}`]: (prev[`L-${leftId}`] ?? 0) + 1,
          [`R-${rightId}`]: (prev[`R-${rightId}`] ?? 0) + 1,
        }));
        progress.value = withTiming(nextMatched.size / pairs.length, {
          duration: SNAP_MS,
          easing: SNAP_EASE,
        });
        hapticSuccess();

        if (nextMatched.size === pairs.length) {
          completedRef.current = true;
          onComplete({
            isCorrect: mistakesRef.current === 0,
            elapsedMs: Math.max(200, Date.now() - startMsRef.current),
            cardId: card.id,
          });
        }
      } else {
        mistakesRef.current += 1;
        setWrongPair({ leftId, rightId });
        setShakeTicks((prev) => ({
          ...prev,
          [`L-${leftId}`]: (prev[`L-${leftId}`] ?? 0) + 1,
          [`R-${rightId}`]: (prev[`R-${rightId}`] ?? 0) + 1,
        }));
        hapticError();

        if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
        flashTimerRef.current = setTimeout(() => {
          setWrongPair(null);
          setSelectedLeft(null);
          setSelectedRight(null);
        }, 220);
      }
    },
    [card.id, matchedIds, onComplete, pairs.length, progress]
  );

  const handleTapLeft = useCallback(
    (id: string) => {
      if (matchedIds.has(id) || wrongPair || completedRef.current) return;
      hapticLight();
      if (selectedLeft === id) {
        setSelectedLeft(null);
        return;
      }
      setSelectedLeft(id);
      if (selectedRight) {
        evaluatePair(id, selectedRight);
      }
    },
    [evaluatePair, matchedIds, selectedLeft, selectedRight, wrongPair]
  );

  const handleTapRight = useCallback(
    (id: string) => {
      if (matchedIds.has(id) || wrongPair || completedRef.current) return;
      hapticLight();
      if (selectedRight === id) {
        setSelectedRight(null);
        return;
      }
      setSelectedRight(id);
      if (selectedLeft) {
        evaluatePair(selectedLeft, id);
      }
    },
    [evaluatePair, matchedIds, selectedLeft, selectedRight, wrongPair]
  );

  const isSplit = toolbarSlot !== undefined && interactionHeight !== undefined;

  if (pinHeaderTop && !isSplit) {
    return (
      <View style={styles.rootPinned}>
        <View style={styles.metaRow}>
          <Text style={[styles.typeBadge, { color: palette.terracotta }]}>
            MATCH PAIRS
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

        <View style={styles.pinnedBody}>
          <Text style={[styles.prompt, { color: palette.textPrimary }]}>
            {card.prompt}
          </Text>

          <View style={[styles.progressTrack, { backgroundColor: palette.divider }]}>
            <Animated.View
              style={[
                styles.progressFill,
                { backgroundColor: palette.emerald },
                progressStyle,
              ]}
            />
          </View>

          <View style={styles.columnsWrap}>
            <View style={styles.col}>
              {pairs.map((p) => (
                <MatchTile
                  key={`L-${p.id}`}
                  label={p.left}
                  isSelected={selectedLeft === p.id}
                  isMatched={isCompleted || matchedIds.has(p.id)}
                  isWrongFlash={wrongPair?.leftId === p.id}
                  shakeKey={shakeTicks[`L-${p.id}`] ?? 0}
                  matchKey={matchTicks[`L-${p.id}`] ?? 0}
                  palette={palette}
                  onPress={() => handleTapLeft(p.id)}
                />
              ))}
            </View>

            <View style={styles.col}>
              {shuffledRight.map((p) => (
                <MatchTile
                  key={`R-${p.id}`}
                  label={p.right}
                  isSelected={selectedRight === p.id}
                  isMatched={isCompleted || matchedIds.has(p.id)}
                  isWrongFlash={wrongPair?.rightId === p.id}
                  shakeKey={shakeTicks[`R-${p.id}`] ?? 0}
                  matchKey={matchTicks[`R-${p.id}`] ?? 0}
                  palette={palette}
                  onPress={() => handleTapRight(p.id)}
                />
              ))}
            </View>
          </View>

          <Text style={[styles.hintText, { color: palette.textMuted }]}>
            {isCompleted
              ? 'All pairs matched'
              : selectedLeft || selectedRight
                ? `Tap the matching tile across · ${matchedIds.size}/${pairs.length}`
                : `Tap left, then tap its match · ${matchedIds.size}/${pairs.length}`}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, isSplit && styles.rootSplit]}>
      <View style={isSplit ? styles.promptStage : styles.inlineStage}>
        {/* Compact Header Metadata */}
        <View style={styles.metaRow}>
          <Text style={[styles.typeBadge, { color: palette.terracotta }]}>
            MATCH PAIRS
          </Text>
          <Text style={[styles.metaDot, { color: palette.textMuted }]}>·</Text>
          <Text
            style={[styles.tagText, { color: palette.textSecondary }]}
            numberOfLines={1}
          >
            {card.tag}
          </Text>
          {metaTrailing ?? (
            <Text style={[styles.counterText, { color: palette.textSecondary }]}>
              {isCompleted ? pairs.length : matchedIds.size}/{pairs.length}
            </Text>
          )}
        </View>

        <Text style={[styles.prompt, { color: palette.textPrimary }]}>
          {card.prompt}
        </Text>

        {/* Thin Hairline Progress Rail */}
        <View style={[styles.progressTrack, { backgroundColor: palette.divider }]}>
          <Animated.View
            style={[
              styles.progressFill,
              { backgroundColor: palette.emerald },
              progressStyle,
            ]}
          />
        </View>
      </View>

      {toolbarSlot}

      <View
        style={
          isSplit
            ? [styles.interactionZone, { height: interactionHeight }]
            : styles.inlineBody
        }
      >
        {/* Two-Column Tap Grid */}
        <View style={styles.columnsWrap}>
          <View style={styles.col}>
            {pairs.map((p) => (
              <MatchTile
                key={`L-${p.id}`}
                label={p.left}
                isSelected={selectedLeft === p.id}
                isMatched={isCompleted || matchedIds.has(p.id)}
                isWrongFlash={wrongPair?.leftId === p.id}
                shakeKey={shakeTicks[`L-${p.id}`] ?? 0}
                matchKey={matchTicks[`L-${p.id}`] ?? 0}
                palette={palette}
                onPress={() => handleTapLeft(p.id)}
              />
            ))}
          </View>

          <View style={styles.col}>
            {shuffledRight.map((p) => (
              <MatchTile
                key={`R-${p.id}`}
                label={p.right}
                isSelected={selectedRight === p.id}
                isMatched={isCompleted || matchedIds.has(p.id)}
                isWrongFlash={wrongPair?.rightId === p.id}
                shakeKey={shakeTicks[`R-${p.id}`] ?? 0}
                matchKey={matchTicks[`R-${p.id}`] ?? 0}
                palette={palette}
                onPress={() => handleTapRight(p.id)}
              />
            ))}
          </View>
        </View>

        <Text style={[styles.hintText, { color: palette.textMuted }]}>
          {isCompleted
            ? 'All pairs matched'
            : selectedLeft || selectedRight
              ? `Tap the matching tile across · ${matchedIds.size}/${pairs.length}`
              : `Tap left, then tap its match · ${matchedIds.size}/${pairs.length}`}
        </Text>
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
  counterText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  prompt: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 21,
    lineHeight: 28,
    letterSpacing: -0.35,
  },
  progressTrack: {
    width: '100%',
    height: 2,
    borderRadius: 1,
    overflow: 'hidden',
  },
  progressFill: {
    width: '100%',
    height: '100%',
    borderRadius: 1,
  },
  columnsWrap: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  col: {
    flex: 1,
    gap: 10,
  },
  matchedOpacity: {
    opacity: 0.56,
  },
  tile: {
    minHeight: 58,
    borderRadius: 15,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tileText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 16,
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  hintText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
  },
});
