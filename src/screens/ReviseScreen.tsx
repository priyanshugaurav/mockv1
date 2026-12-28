import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';
import { ArrowRight, Check, ChevronRight } from 'lucide-react-native';
import { CharacterMascot } from '../components/CharacterMascot';
import { ClearQueueModal } from '../components/revise/ClearQueueModal';
import { SutraFlashcardDeck } from '../components/revise/SutraFlashcardDeck';
import { ThemePalette } from '../theme/colors';
import { hapticLight, hapticMedium } from '../utils/haptics';
import {
  getReviseSnapshot,
  markMistakeCleared,
  ReviseMistakeItem,
  setFormulaMastered,
  toggleMistakeSaved,
} from '../utils/reviseStore';

type ReviseTab = 'mistakes' | 'formulas';
type MistakeFilter = 'All' | 'Wrong' | 'Slow' | 'Saved';

const FILTER_OPTIONS: MistakeFilter[] = ['All', 'Wrong', 'Slow', 'Saved'];

interface ReviseScreenProps {
  theme: ThemePalette;
  onDueCountChange?: (count: number) => void;
}

/**
 * Mistakes / Revise tab matching the exact visual DNA of RankScreen:
 * sits directly on Home's rugged AtmosphericBackground, matte translucent
 * cards, crisp uppercase kickers, tabular numerals, 3-column mini-stats,
 * restrained semantic tones (crimson Wrong, amber Slow, sage-emerald Cleared).
 */
export function ReviseScreen({ theme, onDueCountChange }: ReviseScreenProps) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const isCompact = screenHeight < 740;
  const isDark = theme.isDark;

  const [subTab, setSubTab] = useState<ReviseTab>('mistakes');
  const [filter, setFilter] = useState<MistakeFilter>('All');
  const [snapshot, setSnapshot] = useState(() => getReviseSnapshot());
  const [reviewState, setReviewState] = useState<{
    open: boolean;
    items: ReviseMistakeItem[];
    initialIndex: number;
    initialShowSolution: boolean;
  }>({ open: false, items: [], initialIndex: 0, initialShowSolution: false });
  const [mascotFloat] = useState(() => new Animated.Value(0));

  const refreshSnapshot = useCallback(() => {
    const next = getReviseSnapshot();
    setSnapshot(next);
    onDueCountChange?.(next.dueItems.length);
  }, [onDueCountChange]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(mascotFloat, {
          toValue: -4,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(mascotFloat, {
          toValue: 0,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [mascotFloat]);

  const dueCount = snapshot.dueItems.length;
  const estMin = Math.max(1, Math.ceil(dueCount * 0.7));

  const filteredItems = useMemo(() => {
    if (filter === 'Wrong') {
      return snapshot.dueItems.filter((i) => i.reason === 'wrong');
    }
    if (filter === 'Slow') {
      return snapshot.dueItems.filter((i) => i.reason === 'slow');
    }
    if (filter === 'Saved') {
      return snapshot.dueItems.filter((i) => i.saved);
    }
    return snapshot.dueItems;
  }, [filter, snapshot.dueItems]);

  const surface = isDark
    ? 'rgba(20, 20, 24, 0.78)'
    : 'rgba(250, 248, 244, 0.88)';
  const heroSurface = isDark
    ? 'rgba(22, 20, 24, 0.84)'
    : 'rgba(250, 248, 244, 0.92)';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(30,27,24,0.09)';
  const divider = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(30,27,24,0.07)';
  const crimson = isDark ? '#C86D63' : '#9E473D';
  const amber = isDark ? '#D9A441' : '#B47A16';
  const emerald = isDark ? '#4C9A7A' : '#2D6E52';

  const heroBorder =
    dueCount === 0
      ? isDark
        ? 'rgba(76, 154, 122, 0.28)'
        : 'rgba(45, 110, 82, 0.22)'
      : isDark
        ? 'rgba(200, 109, 99, 0.24)'
        : 'rgba(158, 71, 61, 0.2)';

  const handleOpenQueue = (
    items: ReviseMistakeItem[],
    initialIndex: number,
    initialShowSolution: boolean
  ) => {
    if (items.length === 0) return;
    hapticMedium();
    setReviewState({
      open: true,
      items,
      initialIndex,
      initialShowSolution,
    });
  };

  const handleMarkCleared = useCallback(
    (questionId: string) => {
      markMistakeCleared(questionId);
      refreshSnapshot();
    },
    [refreshSnapshot]
  );

  const handleToggleSave = useCallback(
    (questionId: string) => {
      toggleMistakeSaved(questionId);
      refreshSnapshot();
      setReviewState((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.question.id === questionId
            ? { ...item, saved: !item.saved }
            : item
        ),
      }));
    },
    [refreshSnapshot]
  );

  const handleSetMastered = useCallback(
    (formulaId: string, mastered: boolean) => {
      setFormulaMastered(formulaId, mastered);
      refreshSnapshot();
    },
    [refreshSnapshot]
  );

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: Math.max(insets.top, 14) + 6,
          paddingBottom: 10,
        },
      ]}
    >
      {/* 1. Header: Revise + cleared pill */}
      <View style={styles.headerRow}>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
          Revise
        </Text>
        <View
          style={[
            styles.clearedPill,
            { backgroundColor: surface, borderColor: border },
          ]}
        >
          <Text style={[styles.clearedText, { color: theme.textSecondary }]}>
            {`${snapshot.clearedTotal} cleared`}
          </Text>
        </View>
      </View>

      {/* 2. 2-way segmented toggle */}
      <View
        style={[
          styles.segmentedTrack,
          { backgroundColor: surface, borderColor: border },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            hapticLight();
            setSubTab('mistakes');
          }}
          style={[
            styles.segmentBtn,
            subTab === 'mistakes' && {
              backgroundColor: isDark ? '#F4F0E8' : '#1E1B18',
            },
          ]}
        >
          <Text
            style={[
              styles.segmentText,
              {
                color:
                  subTab === 'mistakes'
                    ? isDark
                      ? '#141215'
                      : '#FAF8F4'
                    : theme.textSecondary,
              },
            ]}
          >
            {`Mistakes (${dueCount})`}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            hapticLight();
            setSubTab('formulas');
          }}
          style={[
            styles.segmentBtn,
            subTab === 'formulas' && {
              backgroundColor: isDark ? '#F4F0E8' : '#1E1B18',
            },
          ]}
        >
          <Text
            style={[
              styles.segmentText,
              {
                color:
                  subTab === 'formulas'
                    ? isDark
                      ? '#141215'
                      : '#FAF8F4'
                    : theme.textSecondary,
              },
            ]}
          >
            Formulas
          </Text>
        </TouchableOpacity>
      </View>

      {subTab === 'mistakes' ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* 3a. Hero Card */}
          <View
            style={[
              styles.heroCard,
              isCompact && styles.heroCardCompact,
              { backgroundColor: heroSurface, borderColor: heroBorder },
            ]}
          >
            <Svg
              width={168}
              height={168}
              viewBox="0 0 168 168"
              style={styles.heroSpot}
              pointerEvents="none"
            >
              <Defs>
                <RadialGradient id="rv-spot" cx="56%" cy="56%" rx="50%" ry="50%">
                  <Stop
                    offset="0%"
                    stopColor={dueCount === 0 ? emerald : crimson}
                    stopOpacity={isDark ? '0.14' : '0.08'}
                  />
                  <Stop
                    offset="100%"
                    stopColor={dueCount === 0 ? emerald : crimson}
                    stopOpacity="0"
                  />
                </RadialGradient>
              </Defs>
              <Rect x="0" y="0" width="168" height="168" fill="url(#rv-spot)" />
              <Ellipse
                cx="98"
                cy="144"
                rx="36"
                ry="6"
                fill={isDark ? '#050507' : '#C8C1B8'}
                fillOpacity={isDark ? 0.56 : 0.34}
              />
            </Svg>

            <View style={styles.heroLeft}>
              <Text
                style={[
                  styles.heroKicker,
                  { color: dueCount === 0 ? emerald : crimson },
                ]}
              >
                {dueCount === 0
                  ? 'INBOX ZERO · ALL CAUGHT UP'
                  : 'DUE TODAY · D1 → D3 → D7'}
              </Text>
              <Text
                style={[
                  styles.heroCount,
                  isCompact && styles.heroCountCompact,
                  { color: theme.textPrimary },
                ]}
              >
                {dueCount === 0 ? '0 Left' : `${dueCount} to Clear`}
              </Text>
              <Text style={[styles.heroSub, { color: theme.textSecondary }]}>
                {dueCount === 0
                  ? 'All leaks patched · review sutras'
                  : `~${estMin} min · No Elo penalty`}
              </Text>

              <TouchableOpacity
                activeOpacity={0.84}
                onPress={() => {
                  if (dueCount === 0) {
                    hapticLight();
                    setSubTab('formulas');
                  } else {
                    handleOpenQueue(filteredItems.length > 0 ? filteredItems : snapshot.dueItems, 0, false);
                  }
                }}
                style={[
                  styles.ctaBtn,
                  {
                    backgroundColor:
                      dueCount === 0
                        ? isDark
                          ? '#275944'
                          : '#2D6E52'
                        : isDark
                          ? '#F4F0E8'
                          : '#1E1B18',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.ctaText,
                    {
                      color:
                        dueCount === 0
                          ? '#F2F5F3'
                          : isDark
                            ? '#141215'
                            : '#FAF8F4',
                    },
                  ]}
                >
                  {dueCount === 0 ? 'Open Formulas' : 'Clear Queue'}
                </Text>
                <ArrowRight
                  size={14}
                  color={
                    dueCount === 0
                      ? '#F2F5F3'
                      : isDark
                        ? '#141215'
                        : '#FAF8F4'
                  }
                  strokeWidth={2.5}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.heroRight} pointerEvents="none">
              <Animated.View style={{ transform: [{ translateY: mascotFloat }] }}>
                <CharacterMascot size={isCompact ? 104 : 118} />
              </Animated.View>
            </View>
          </View>

          {/* 3b. 3-column stat row */}
          <View style={styles.statsRow}>
            <View
              style={[
                styles.statTile,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.statLabel, { color: crimson }]}>WRONG</Text>
              <Text style={[styles.statValue, { color: theme.textPrimary }]}>
                {snapshot.wrongCount}
              </Text>
              <Text style={[styles.statSub, { color: theme.textMuted }]}>
                High priority
              </Text>
            </View>

            <View
              style={[
                styles.statTile,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.statLabel, { color: amber }]}>
                {'SLOW >45s'}
              </Text>
              <Text style={[styles.statValue, { color: theme.textPrimary }]}>
                {snapshot.slowCount}
              </Text>
              <Text style={[styles.statSub, { color: theme.textMuted }]}>
                Speed leaks
              </Text>
            </View>

            <View
              style={[
                styles.statTile,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.statLabel, { color: emerald }]}>
                CLEARED
              </Text>
              <Text style={[styles.statValue, { color: theme.textPrimary }]}>
                {snapshot.clearedTotal}
              </Text>
              <Text style={[styles.statSub, { color: theme.textMuted }]}>
                Patched
              </Text>
            </View>
          </View>

          {/* 3c. Filter chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = opt === filter;
              return (
                <TouchableOpacity
                  key={opt}
                  onPress={() => {
                    hapticLight();
                    setFilter(opt);
                  }}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active
                        ? isDark
                          ? '#26262C'
                          : '#1E1B18'
                        : surface,
                      borderColor: active
                        ? isDark
                          ? 'rgba(255,255,255,0.22)'
                          : 'transparent'
                        : border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      {
                        color: active
                          ? '#FAF8F4'
                          : theme.textSecondary,
                      },
                    ]}
                  >
                    {opt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* 3d. Due mistakes list or Inbox Zero empty state */}
          {dueCount === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <View
                style={[
                  styles.emptyCheckCircle,
                  {
                    backgroundColor: isDark
                      ? 'rgba(76, 154, 122, 0.16)'
                      : 'rgba(45, 110, 82, 0.12)',
                  },
                ]}
              >
                <Check size={24} color={emerald} strokeWidth={2.6} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                Inbox Zero · All leaks patched
              </Text>
              <Text style={[styles.emptySub, { color: theme.textMuted }]}>
                New wrong or slow questions from Mini Mocks land here automatically.
              </Text>
            </View>
          ) : filteredItems.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                {`No ${filter.toLowerCase()} mistakes`}
              </Text>
              <Text style={[styles.emptySub, { color: theme.textMuted }]}>
                Switch to All to see your remaining due items.
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.listCard,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              {filteredItems.map((item, idx) => {
                const isWrong = item.reason === 'wrong';
                return (
                  <Pressable
                    key={item.question.id}
                    onPress={() => handleOpenQueue(filteredItems, idx, true)}
                    style={({ pressed }) => [
                      styles.listRow,
                      idx < filteredItems.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: divider,
                      },
                      pressed && { opacity: 0.72 },
                    ]}
                  >
                    <View
                      style={[
                        styles.glyphBox,
                        {
                          backgroundColor: isDark
                            ? 'rgba(255,255,255,0.05)'
                            : 'rgba(30,27,24,0.05)',
                          borderColor: border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.glyphText,
                          { color: isWrong ? crimson : amber },
                        ]}
                      >
                        {item.glyph}
                      </Text>
                    </View>

                    <View style={styles.rowBody}>
                      <Text
                        style={[styles.rowTopic, { color: theme.textPrimary }]}
                        numberOfLines={1}
                      >
                        {item.question.topic}
                      </Text>
                      <Text
                        style={[styles.rowPattern, { color: theme.textMuted }]}
                        numberOfLines={1}
                      >
                        {item.patternTag}
                      </Text>
                      <View style={styles.tagRow}>
                        <View
                          style={[
                            styles.miniTag,
                            {
                              backgroundColor: isWrong
                                ? 'rgba(200, 109, 99, 0.14)'
                                : 'rgba(217, 164, 65, 0.14)',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.miniTagText,
                              { color: isWrong ? crimson : amber },
                            ]}
                          >
                            {isWrong ? 'Wrong' : `Slow ${item.timeSpentSec}s`}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.miniTag,
                            {
                              backgroundColor: isDark
                                ? 'rgba(255,255,255,0.06)'
                                : 'rgba(30,27,24,0.06)',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.miniTagText,
                              { color: theme.textSecondary },
                            ]}
                          >
                            {item.stage}
                          </Text>
                        </View>
                        {item.saved ? (
                          <View
                            style={[
                              styles.miniTag,
                              {
                                backgroundColor: isDark
                                  ? 'rgba(76, 154, 122, 0.14)'
                                  : 'rgba(45, 110, 82, 0.12)',
                              },
                            ]}
                          >
                            <Text style={[styles.miniTagText, { color: emerald }]}>
                              Saved
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </View>

                    <ChevronRight
                      size={15}
                      color={theme.textMuted}
                      strokeWidth={2.2}
                    />
                  </Pressable>
                );
              })}
            </View>
          )}
        </ScrollView>
      ) : (
        <View style={styles.formulasHost}>
          <SutraFlashcardDeck
            theme={theme}
            masteredIds={snapshot.masteredFormulaIds}
            onSetMastered={handleSetMastered}
          />
        </View>
      )}

      <ClearQueueModal
        key={`${reviewState.open}-${reviewState.initialIndex}-${reviewState.initialShowSolution}`}
        visible={reviewState.open}
        items={reviewState.items}
        initialIndex={reviewState.initialIndex}
        initialShowSolution={reviewState.initialShowSolution}
        theme={theme}
        onMarkCleared={handleMarkCleared}
        onToggleSave={handleToggleSave}
        onClose={() =>
          setReviewState((prev) => ({ ...prev, open: false }))
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 18,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 27,
    letterSpacing: -0.7,
    lineHeight: 32,
  },
  clearedPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  clearedText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  segmentedTrack: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  scrollContent: {
    gap: 12,
    paddingBottom: 8,
  },
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
    minHeight: 164,
  },
  heroCardCompact: {
    paddingVertical: 13,
    minHeight: 148,
  },
  heroSpot: {
    position: 'absolute',
    top: 0,
    right: -8,
  },
  heroLeft: {
    flex: 1,
    gap: 4,
    zIndex: 2,
  },
  heroKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  heroCount: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.9,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  heroCountCompact: {
    fontSize: 26,
    lineHeight: 30,
  },
  heroSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    marginBottom: 8,
  },
  ctaBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
  },
  ctaText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
  },
  heroRight: {
    width: 114,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statTile: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 3,
  },
  statLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.0,
  },
  statValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  statSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  listCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  glyphBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyphText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14.5,
  },
  rowBody: {
    flex: 1,
    gap: 3,
  },
  rowTopic: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
    letterSpacing: 0.2,
  },
  rowPattern: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  miniTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  miniTagText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.3,
    fontVariant: ['tabular-nums'],
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingVertical: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyCheckCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
  },
  formulasHost: {
    flex: 1,
  },
});
