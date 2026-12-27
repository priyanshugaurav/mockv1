import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Link2 } from 'lucide-react-native';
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
} from './feedGameShared';

interface MatchTileProps {
  side: 'left' | 'right';
  label: string;
  pairNumber: number | null;
  isSelected: boolean;
  isMatched: boolean;
  isWrongFlash: boolean;
  shakeKey: number;
  matchKey: number;
  palette: ReturnType<typeof getGamePalette>;
  onPress: () => void;
}

const MatchTile = React.memo(function MatchTile({
  side,
  label,
  pairNumber,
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
      translateX.value = withSequence(
        withTiming(-5, { duration: 48, easing: Easing.inOut(Easing.sin) }),
        withTiming(5, { duration: 58, easing: Easing.inOut(Easing.sin) }),
        withTiming(-2, { duration: 48, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 44, easing: Easing.out(Easing.cubic) })
      );
    }
  }, [shakeKey, translateX]);

  useEffect(() => {
    if (matchKey > 0) {
      scale.value = withSequence(
        withTiming(0.96, { duration: 50, easing: SNAP_EASE }),
        withTiming(1, { duration: 95, easing: SNAP_EASE })
      );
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

  const dotColor = isMatched
    ? palette.emerald
    : isWrongFlash
      ? palette.error
      : isSelected
        ? palette.activeBorder
        : palette.divider;

  const pinBadge = isMatched && pairNumber !== null ? (
    <View style={[styles.pairIndexBadge, { backgroundColor: palette.emerald }]}>
      <Text style={styles.pairIndexText}>{pairNumber}</Text>
    </View>
  ) : (
    <View
      style={[
        styles.connectorDot,
        {
          backgroundColor: isSelected || isWrongFlash ? dotColor : 'transparent',
          borderColor: dotColor,
        },
      ]}
    />
  );

  return (
    <Animated.View style={[animStyle, isMatched && styles.matchedOpacity]}>
      <Pressable
        disabled={isMatched}
        onPress={onPress}
        style={({ pressed }) => [
          styles.tile,
          side === 'right' && styles.tileRight,
          {
            backgroundColor: bg,
            borderColor: border,
            borderWidth: isMatched || isSelected || isWrongFlash ? 1.5 : 1,
            transform: [{ scale: pressed && !isMatched ? 0.97 : 1 }],
            opacity: pressed && !isMatched ? 0.8 : 1,
          },
        ]}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected, disabled: isMatched }}
      >
        {side === 'right' ? pinBadge : null}

        <Text
          style={[
            styles.tileText,
            { color: isMatched ? palette.emerald : palette.textPrimary },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.82}
        >
          {label}
        </Text>

        {side === 'left' ? pinBadge : null}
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
}

/**
 * Symmetric two-column tap-to-match drill card with column labels, center
 * connector dots, and numbered emerald pair badges so matched links read at a glance.
 */
export const MatchPairsCard = React.memo(function MatchPairsCard({
  card,
  theme,
  isCompleted,
  onComplete,
  metaTrailing,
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
  const [trackWidth, setTrackWidth] = useState(0);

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

  const handleTrackLayout = useCallback((e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setTrackWidth(w);
  }, []);

  const progressStyle = useAnimatedStyle(() => ({
    width: trackWidth > 0 ? trackWidth * progress.value : '0%',
  }));

  const pairIndexById = useMemo(() => {
    const map: Record<string, number> = {};
    pairs.forEach((p, idx) => {
      map[p.id] = idx + 1;
    });
    return map;
  }, [pairs]);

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
          duration: SNAP_MS + 60,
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
        }, 250);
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

  const matchedCount = isCompleted ? pairs.length : matchedIds.size;

  return (
    <View style={styles.root}>
      {/* Clean Header Row */}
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
            {matchedCount}/{pairs.length}
          </Text>
        )}
      </View>

      <Text style={[styles.prompt, { color: palette.textPrimary }]}>
        {card.prompt}
      </Text>

      {/* Thin Hairline Progress Rail */}
      <View
        style={[styles.progressTrack, { backgroundColor: palette.divider }]}
        onLayout={handleTrackLayout}
      >
        <Animated.View
          style={[
            styles.progressFill,
            { backgroundColor: palette.emerald },
            progressStyle,
          ]}
        />
      </View>

      {/* Subtle Column Role Header */}
      <View style={styles.colHeaderRow}>
        <Text style={[styles.colHeaderText, { color: palette.textMuted }]}>
          TERM
        </Text>
        <Link2 size={12} color={palette.textMuted} strokeWidth={2.2} />
        <Text
          style={[
            styles.colHeaderText,
            styles.colHeaderRight,
            { color: palette.textMuted },
          ]}
        >
          VALUE
        </Text>
      </View>

      {/* Symmetric Two-Column Tap Grid */}
      <View style={styles.columnsWrap}>
        <View style={styles.col}>
          {pairs.map((p) => {
            const matched = isCompleted || matchedIds.has(p.id);
            return (
              <MatchTile
                key={`L-${p.id}`}
                side="left"
                label={p.left}
                pairNumber={matched ? pairIndexById[p.id] : null}
                isSelected={selectedLeft === p.id}
                isMatched={matched}
                isWrongFlash={wrongPair?.leftId === p.id}
                shakeKey={shakeTicks[`L-${p.id}`] ?? 0}
                matchKey={matchTicks[`L-${p.id}`] ?? 0}
                palette={palette}
                onPress={() => handleTapLeft(p.id)}
              />
            );
          })}
        </View>

        <View style={styles.col}>
          {shuffledRight.map((p) => {
            const matched = isCompleted || matchedIds.has(p.id);
            return (
              <MatchTile
                key={`R-${p.id}`}
                side="right"
                label={p.right}
                pairNumber={matched ? pairIndexById[p.id] : null}
                isSelected={selectedRight === p.id}
                isMatched={matched}
                isWrongFlash={wrongPair?.rightId === p.id}
                shakeKey={shakeTicks[`R-${p.id}`] ?? 0}
                matchKey={matchTicks[`R-${p.id}`] ?? 0}
                palette={palette}
                onPress={() => handleTapRight(p.id)}
              />
            );
          })}
        </View>
      </View>

      <View style={styles.footerRow}>
        <Text style={[styles.hintText, { color: palette.textMuted }]}>
          {isCompleted
            ? 'All pairs linked'
            : selectedLeft || selectedRight
              ? 'Tap its match across'
              : 'Tap one from each column'}
        </Text>
        <Text style={[styles.counterText, { color: palette.textSecondary }]}>
          {matchedCount}/{pairs.length}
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
    height: 2.5,
    borderRadius: 1.5,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 1.5,
  },
  colHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginTop: 2,
    marginBottom: -4,
  },
  colHeaderText: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.3,
  },
  colHeaderRight: {
    textAlign: 'right',
  },
  columnsWrap: {
    flexDirection: 'row',
    gap: 14,
  },
  col: {
    flex: 1,
    gap: 10,
  },
  matchedOpacity: {
    opacity: 0.72,
  },
  tile: {
    height: 60,
    borderRadius: 16,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tileRight: {
    justifyContent: 'space-between',
  },
  tileText: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 16.5,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  connectorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  pairIndexBadge: {
    width: 19,
    height: 19,
    borderRadius: 9.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pairIndexText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10.5,
    color: '#FAF8F4',
    fontVariant: ['tabular-nums'],
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  hintText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
  },
});
