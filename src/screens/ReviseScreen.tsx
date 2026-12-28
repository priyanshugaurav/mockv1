import React, { useCallback, useId, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  Play,
  X,
} from 'lucide-react-native';
import { CharacterMascot } from '../components/CharacterMascot';
import { MathText } from '../components/MathText';
import { ClearQueueModal } from '../components/revise/ClearQueueModal';
import { SavedCollectionModal } from '../components/revise/SavedCollectionModal';
import { SimilarReelModal } from '../components/revise/SimilarReelModal';
import { ThemePalette } from '../theme/colors';
import { hapticLight, hapticMedium } from '../utils/haptics';
import {
  getReviseSnapshot,
  markMistakeCleared,
  resetClearedMistakes,
  ReviseMistakeItem,
  toggleMistakeSaved,
} from '../utils/reviseStore';
import {
  buildPlayAllSimilarQueue,
  buildSimilarSetForMistake,
  SimilarReelItem,
} from '../utils/similarQuestionGenerator';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

type ReasonFilter = 'all' | 'wrong' | 'slow';

interface ReviseScreenProps {
  theme: ThemePalette;
  onDueCountChange?: (count: number) => void;
}

interface WeakChapterRow {
  topic: string;
  count: number;
  wrong: number;
  slow: number;
}

function titleCase(str: string): string {
  return str
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .replace(/\bSi\b/g, 'SI')
    .replace(/\bCi\b/g, 'CI')
    .replace(/\bDi\b/g, 'DI');
}

function formatDuration(sec: number): string {
  const safe = Math.max(0, Math.round(sec));
  if (safe < 60) return `${safe}s`;
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

/**
 * Ultra-minimal Mistakes screen:
 * - Clean editorial header ("Mistakes" + quiet count subtitle + "Saved" pill)
 * - Single sleek Chapter dropdown + subtle All/Wrong/Slow switcher (no pill soup)
 * - Calm, flat numbered cards with pure typographic hierarchy and zero box-soup
 * - Tactile inverted cream "Fix All" button floating over a soft bottom fade
 * - Knight mascot reserved intentionally for the "All clear" empty state
 */
export function ReviseScreen({ theme, onDueCountChange }: ReviseScreenProps) {
  const insets = useSafeAreaInsets();
  const isDark = theme.isDark;

  const [selectedTopic, setSelectedTopic] = useState<string>('ALL');
  const [reasonFilter, setReasonFilter] = useState<ReasonFilter>('all');
  const [chapterSheetOpen, setChapterSheetOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [snapshot, setSnapshot] = useState(() => getReviseSnapshot());
  const [ctaPress] = useState(() => new Animated.Value(0));
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const ctaGradId = `rv-cta-g-${uid}`;

  const [reviewState, setReviewState] = useState<{
    open: boolean;
    items: ReviseMistakeItem[];
    initialIndex: number;
  }>({ open: false, items: [], initialIndex: 0 });

  const [reelItems, setReelItems] = useState<SimilarReelItem[]>([]);
  const [reelOpen, setReelOpen] = useState(false);

  const refreshSnapshot = useCallback(() => {
    const next = getReviseSnapshot();
    setSnapshot(next);
    onDueCountChange?.(next.dueItems.length);
  }, [onDueCountChange]);

  const dueCount = snapshot.dueItems.length;
  const savedCount = snapshot.savedItems.length;

  const weakChapters = useMemo<WeakChapterRow[]>(() => {
    const map = new Map<string, WeakChapterRow>();
    for (const item of snapshot.dueItems) {
      const t = item.question.topic;
      const cur = map.get(t) ?? { topic: t, count: 0, wrong: 0, slow: 0 };
      cur.count += 1;
      if (item.reason === 'wrong') cur.wrong += 1;
      else cur.slow += 1;
      map.set(t, cur);
    }
    return Array.from(map.values()).sort(
      (a, b) => b.wrong * 2 + b.slow - (a.wrong * 2 + a.slow)
    );
  }, [snapshot.dueItems]);

  const filteredItems = useMemo(() => {
    return snapshot.dueItems.filter((item) => {
      if (selectedTopic !== 'ALL' && item.question.topic !== selectedTopic) {
        return false;
      }
      if (reasonFilter !== 'all' && item.reason !== reasonFilter) {
        return false;
      }
      return true;
    });
  }, [reasonFilter, selectedTopic, snapshot.dueItems]);

  const handleOpenWalkthrough = (
    items: ReviseMistakeItem[],
    initialIndex: number
  ) => {
    if (items.length === 0) return;
    hapticLight();
    setReviewState({ open: true, items, initialIndex });
  };

  const handleSolveSimilarFive = (item: ReviseMistakeItem) => {
    hapticMedium();
    setReelItems(buildSimilarSetForMistake(item));
    setReelOpen(true);
  };

  const handlePlayAll = () => {
    const source =
      filteredItems.length > 0 ? filteredItems : snapshot.dueItems;
    if (source.length === 0) return;
    hapticMedium();
    setReelItems(buildPlayAllSimilarQueue(source));
    setReelOpen(true);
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

  const surface = isDark
    ? 'rgba(20, 19, 24, 0.72)'
    : 'rgba(250, 248, 244, 0.88)';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(30,27,24,0.09)';
  const divider = isDark ? 'rgba(255,255,255,0.065)' : 'rgba(30,27,24,0.075)';
  const crimson = isDark ? '#C86D63' : '#944C44';
  const amber = isDark ? '#C99B52' : '#9E7126';
  const emerald = isDark ? '#589D7E' : '#2D6E52';
  const ctaBg = isDark ? '#EFECE6' : '#1E1B18';
  const ctaLedge = isDark ? '#ACA293' : '#090807';
  const ctaBorder = isDark ? '#E1D9CC' : '#312C29';
  const ctaBevel = isDark ? '#FFFFFF' : '#4E4743';
  const ctaInk = isDark ? '#141215' : '#FAF8F4';
  const cardSurface = isDark
    ? 'rgba(20, 19, 24, 0.56)'
    : 'rgba(255, 253, 250, 0.86)';
  const cardSurfacePressed = isDark
    ? 'rgba(28, 27, 34, 0.72)'
    : 'rgba(255, 255, 255, 0.96)';
  const cardBorder = isDark
    ? 'rgba(255, 255, 255, 0.068)'
    : 'rgba(30, 27, 24, 0.085)';
  const savedTint = isDark ? '#B99259' : '#946B2E';
  const unsavedTint = isDark
    ? 'rgba(247, 245, 242, 0.24)'
    : 'rgba(30, 27, 24, 0.24)';
  const simBg = isDark
    ? 'rgba(247, 245, 242, 0.045)'
    : 'rgba(30, 27, 24, 0.04)';
  const simBgPressed = isDark
    ? 'rgba(247, 245, 242, 0.1)'
    : 'rgba(30, 27, 24, 0.08)';
  const simBorder = isDark
    ? 'rgba(247, 245, 242, 0.12)'
    : 'rgba(30, 27, 24, 0.12)';
  const ctaTranslateY = ctaPress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });
  const ctaScale = ctaPress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.988],
  });

  const chapterLabel =
    selectedTopic === 'ALL'
      ? `All chapters (${dueCount})`
      : `${titleCase(selectedTopic)}`;
  const mistakeCount = filteredItems.length;
  const totalSimilar = mistakeCount * 5;

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: Math.max(insets.top, 14) + 10,
        },
      ]}
    >
      {/* 1. Minimal Editorial Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
            Mistakes
          </Text>
          <Text style={[styles.headerSub, { color: theme.textMuted }]}>
            {dueCount === 0
              ? `${snapshot.clearedTotal} fixed`
              : `${snapshot.wrongCount} wrong · ${snapshot.slowCount} slow · ${snapshot.clearedTotal} fixed`}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.78}
          onPress={() => {
            hapticLight();
            setSavedOpen(true);
          }}
          style={[
            styles.savedBtn,
            { backgroundColor: surface, borderColor: border },
          ]}
        >
          <Bookmark
            size={13}
            color={savedCount > 0 ? theme.accentWarm : theme.textMuted}
            fill={savedCount > 0 ? theme.accentWarm : 'none'}
            strokeWidth={2.2}
          />
          <Text style={[styles.savedText, { color: theme.textPrimary }]}>
            {`Saved · ${savedCount}`}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 2. Quiet Control Bar: Chapter Dropdown + Inline Reason Switcher */}
      {dueCount > 0 ? (
        <View style={styles.controlBar}>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => {
              hapticLight();
              setChapterSheetOpen(true);
            }}
            style={[
              styles.chapterTrigger,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <Text
              style={[styles.chapterTriggerText, { color: theme.textPrimary }]}
              numberOfLines={1}
            >
              {chapterLabel}
            </Text>
            <ChevronDown size={14} color={theme.textMuted} strokeWidth={2.2} />
          </TouchableOpacity>

          <View style={styles.reasonSwitch}>
            {(['all', 'wrong', 'slow'] as ReasonFilter[]).map((key) => {
              const active = reasonFilter === key;
              return (
                <TouchableOpacity
                  key={key}
                  onPress={() => {
                    hapticLight();
                    setReasonFilter(key);
                  }}
                  hitSlop={6}
                  style={styles.reasonTab}
                >
                  <Text
                    style={[
                      styles.reasonTabText,
                      {
                        color: active ? theme.textPrimary : theme.textMuted,
                      },
                    ]}
                  >
                    {key === 'all' ? 'All' : key === 'wrong' ? 'Wrong' : 'Slow'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* 3. Calm Grouped Single-Surface List (no brick wall of cards) */}
      <ScrollView
        style={styles.listScroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          dueCount === 0 && styles.listContentEmpty,
        ]}
      >
        {dueCount === 0 ? (
          <View style={styles.emptyStage}>
            <CharacterMascot size={118} />
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
              All clear
            </Text>
            <Text style={[styles.emptySub, { color: theme.textMuted }]}>
              Wrong or slow questions from tests will appear here automatically.
            </Text>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                hapticLight();
                resetClearedMistakes();
                setSelectedTopic('ALL');
                setReasonFilter('all');
                refreshSnapshot();
              }}
              style={[
                styles.reloadBtn,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.reloadText, { color: theme.textPrimary }]}>
                Reload samples
              </Text>
            </TouchableOpacity>
          </View>
        ) : filteredItems.length === 0 ? (
          <View
            style={[
              styles.groupSurface,
              styles.emptyFilterBox,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <Text style={[styles.emptyFilterText, { color: theme.textSecondary }]}>
              No matching mistakes
            </Text>
            <TouchableOpacity
              onPress={() => {
                hapticLight();
                setSelectedTopic('ALL');
                setReasonFilter('all');
              }}
            >
              <Text style={[styles.resetLink, { color: theme.textPrimary }]}>
                Clear filters
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.cardsList}>
            {filteredItems.map((item, idx) => {
              const q = item.question;
              const isWrong = item.reason === 'wrong';
              const pickedIdx =
                typeof item.pickedOptionIndex === 'number' &&
                item.pickedOptionIndex !== q.correctIndex
                  ? item.pickedOptionIndex
                  : (q.correctIndex + 1) % 4;
              const numLabel = String(idx + 1).padStart(2, '0');

              return (
                <Pressable
                  key={item.question.id}
                  onPress={() => handleOpenWalkthrough(filteredItems, idx)}
                  style={({ pressed }) => [
                    styles.itemCard,
                    {
                      backgroundColor: pressed ? cardSurfacePressed : cardSurface,
                      borderColor: cardBorder,
                    },
                  ]}
                >
                  {/* Line 1: Pure typographic index + Topic | quiet metadata + Bookmark */}
                  <View style={styles.rowTop}>
                    <View style={styles.rowTopLeft}>
                      <Text
                        style={[styles.indexNum, { color: theme.textMuted }]}
                      >
                        {numLabel}
                      </Text>
                      <Text
                        style={[styles.rowTopic, { color: theme.textSecondary }]}
                        numberOfLines={1}
                      >
                        {titleCase(q.topic)}
                      </Text>
                    </View>

                    <View style={styles.rowTopRight}>
                      <Text
                        style={[styles.rowMetaPlain, { color: theme.textMuted }]}
                        numberOfLines={1}
                      >
                        {item.missCount && item.missCount >= 2 ? (
                          <>
                            <Text style={{ color: crimson }}>
                              {`${item.missCount}× missed`}
                            </Text>
                            {' · '}
                          </>
                        ) : null}
                        {item.timeSpentSec > 0 ? (
                          <>
                            <Text
                              style={{ color: isWrong ? theme.textMuted : amber }}
                            >
                              {formatDuration(item.timeSpentSec)}
                            </Text>
                            {' · '}
                          </>
                        ) : null}
                        {item.stage}
                      </Text>
                      <Text
                        style={[
                          styles.rowStatus,
                          { color: isWrong ? crimson : amber },
                        ]}
                      >
                        {isWrong ? 'Wrong' : 'Slow'}
                      </Text>
                      <TouchableOpacity
                        onPress={() => {
                          hapticLight();
                          handleToggleSave(q.id);
                        }}
                        hitSlop={10}
                      >
                        <Bookmark
                          size={13}
                          color={item.saved ? savedTint : unsavedTint}
                          fill={item.saved ? savedTint : 'none'}
                          strokeWidth={1.9}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Line 2: Clean readable prompt with generous vertical air */}
                  <View style={styles.promptBlock}>
                    <MathText
                      text={q.prompt.ENG}
                      color={theme.textPrimary}
                      fontSize={15.5}
                      lineHeight={23.5}
                    />
                  </View>

                  {/* Line 3: Whisper-quiet inline delta (no divider, no boxes) + ghost "5 Similar →" */}
                  <View style={styles.rowBottom}>
                    <View style={styles.diffRow}>
                      {isWrong ? (
                        <>
                          <View style={[styles.diffPair, styles.diffPairWrong]}>
                            <Text style={[styles.diffLetter, { color: crimson }]}>
                              {OPTION_LETTERS[pickedIdx]}
                            </Text>
                            <MathText
                              text={q.options[pickedIdx]}
                              color={crimson}
                              fontSize={12.5}
                              lineHeight={18}
                              mathMode
                            />
                          </View>
                          <ArrowRight
                            size={11}
                            color={theme.textMuted}
                            strokeWidth={2}
                            style={styles.diffArrowIcon}
                          />
                          <View style={styles.diffPair}>
                            <Text style={[styles.diffLetter, { color: emerald }]}>
                              {OPTION_LETTERS[q.correctIndex]}
                            </Text>
                            <MathText
                              text={q.options[q.correctIndex]}
                              color={emerald}
                              fontSize={12.5}
                              lineHeight={18}
                              mathMode
                            />
                          </View>
                        </>
                      ) : (
                        <>
                          <Text style={[styles.diffTime, { color: amber }]}>
                            {formatDuration(item.timeSpentSec)}
                          </Text>
                          <ArrowRight
                            size={11}
                            color={theme.textMuted}
                            strokeWidth={2}
                            style={styles.diffArrowIcon}
                          />
                          <Text style={[styles.diffTime, { color: emerald }]}>
                            {`~${q.topperSeconds}s`}
                          </Text>
                        </>
                      )}
                    </View>

                    <Pressable
                      onPress={() => handleSolveSimilarFive(item)}
                      style={({ pressed }) => [
                        styles.similarBtn,
                        {
                          backgroundColor: pressed ? simBgPressed : simBg,
                          borderColor: simBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.similarBtnText,
                          { color: theme.textPrimary },
                        ]}
                      >
                        5 Similar
                      </Text>
                      <ArrowRight
                        size={11}
                        color={theme.textSecondary}
                        strokeWidth={2.2}
                      />
                    </Pressable>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* 4. Soft Bottom Gradient Fade + Floating Two-Line Cream CTA */}
      {mistakeCount > 0 ? (
        <>
          <View style={styles.bottomFadeWrap} pointerEvents="none">
            <Svg width="100%" height={108}>
              <Defs>
                <LinearGradient id="rvBottomFade" x1="0" y1="0" x2="0" y2="1">
                  <Stop
                    offset="0%"
                    stopColor={isDark ? '#0A0A0C' : '#E7DED7'}
                    stopOpacity="0"
                  />
                  <Stop
                    offset="58%"
                    stopColor={isDark ? '#0A0A0C' : '#E7DED7'}
                    stopOpacity="0.85"
                  />
                  <Stop
                    offset="100%"
                    stopColor={isDark ? '#0A0A0C' : '#E7DED7'}
                    stopOpacity="1"
                  />
                </LinearGradient>
              </Defs>
              <Rect
                x="0"
                y="0"
                width="100%"
                height="108"
                fill="url(#rvBottomFade)"
              />
            </Svg>
          </View>

          <View style={styles.floatingCtaHost}>
            <View style={[styles.ctaWell, { backgroundColor: ctaLedge }]}>
              <Animated.View
                style={{
                  transform: [{ translateY: ctaTranslateY }, { scale: ctaScale }],
                }}
              >
                <Pressable
                  onPressIn={() => {
                    hapticLight();
                    Animated.timing(ctaPress, {
                      toValue: 1,
                      duration: 45,
                      easing: Easing.out(Easing.quad),
                      useNativeDriver: true,
                    }).start();
                  }}
                  onPressOut={() => {
                    Animated.spring(ctaPress, {
                      toValue: 0,
                      damping: 12,
                      stiffness: 380,
                      useNativeDriver: true,
                    }).start();
                  }}
                  onPress={handlePlayAll}
                  style={[
                    styles.playAllBtn,
                    {
                      backgroundColor: ctaBg,
                      borderColor: ctaBorder,
                      borderTopColor: ctaBevel,
                    },
                  ]}
                >
                  <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
                    <Defs>
                      <LinearGradient
                        id={ctaGradId}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <Stop
                          offset="0%"
                          stopColor={isDark ? '#F7F3EB' : '#292522'}
                        />
                        <Stop
                          offset="100%"
                          stopColor={isDark ? '#EBE4D8' : '#161412'}
                        />
                      </LinearGradient>
                    </Defs>
                    <Rect
                      x="0"
                      y="0"
                      width="100%"
                      height="100%"
                      fill={`url(#${ctaGradId})`}
                    />
                  </Svg>
                  <View style={styles.playAllPrimaryRow}>
                    <Play size={13} color={ctaInk} fill={ctaInk} />
                    <Text style={[styles.playAllText, { color: ctaInk }]}>
                      {`Fix All · ${totalSimilar} Qs`}
                    </Text>
                  </View>
                  <Text style={[styles.playAllSub, { color: ctaInk }]}>
                    {`${mistakeCount} ${
                      mistakeCount === 1 ? 'mistake' : 'mistakes'
                    } × 5 similar`}
                  </Text>
                </Pressable>
              </Animated.View>
            </View>
          </View>
        </>
      ) : null}

      {/* Minimal Chapter Picker Sheet */}
      <Modal
        visible={chapterSheetOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setChapterSheetOpen(false)}
      >
        <View style={styles.sheetBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setChapterSheetOpen(false)}
          />
          <View
            style={[
              styles.chapterSheet,
              {
                backgroundColor: isDark ? '#100F14' : '#F3EFEA',
                borderColor: border,
                paddingBottom: Math.max(insets.bottom, 16) + 8,
              },
            ]}
          >
            <View style={[styles.sheetHandle, { backgroundColor: border }]} />
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.textPrimary }]}>
                Weak Chapters
              </Text>
              <TouchableOpacity
                onPress={() => {
                  hapticLight();
                  setChapterSheetOpen(false);
                }}
                hitSlop={8}
              >
                <X size={18} color={theme.textSecondary} strokeWidth={2.2} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => {
                hapticLight();
                setSelectedTopic('ALL');
                setChapterSheetOpen(false);
              }}
              style={[
                styles.sheetOption,
                { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: divider },
              ]}
            >
              <Text style={[styles.sheetOptName, { color: theme.textPrimary }]}>
                All chapters
              </Text>
              <View style={styles.sheetOptRight}>
                <Text style={[styles.sheetOptCount, { color: theme.textMuted }]}>
                  {dueCount}
                </Text>
                {selectedTopic === 'ALL' ? (
                  <Check size={15} color={emerald} strokeWidth={2.6} />
                ) : null}
              </View>
            </TouchableOpacity>

            {weakChapters.map((ch, idx) => (
              <TouchableOpacity
                key={ch.topic}
                onPress={() => {
                  hapticLight();
                  setSelectedTopic(ch.topic);
                  setChapterSheetOpen(false);
                }}
                style={[
                  styles.sheetOption,
                  idx < weakChapters.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: divider,
                  },
                ]}
              >
                <View style={styles.sheetOptLeft}>
                  <Text
                    style={[styles.sheetOptName, { color: theme.textPrimary }]}
                  >
                    {titleCase(ch.topic)}
                  </Text>
                  <Text
                    style={[styles.sheetOptMeta, { color: theme.textMuted }]}
                  >
                    {`${ch.wrong} wrong · ${ch.slow} slow`}
                  </Text>
                </View>
                <View style={styles.sheetOptRight}>
                  <Text
                    style={[
                      styles.sheetOptCount,
                      { color: ch.wrong > 0 ? crimson : amber },
                    ]}
                  >
                    {ch.count}
                  </Text>
                  {selectedTopic === ch.topic ? (
                    <Check size={15} color={emerald} strokeWidth={2.6} />
                  ) : null}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      <SavedCollectionModal
        visible={savedOpen}
        items={snapshot.savedItems}
        theme={theme}
        onToggleSave={handleToggleSave}
        onPressItem={(item) => handleOpenWalkthrough([item], 0)}
        onPressSimilar={handleSolveSimilarFive}
        onClose={() => setSavedOpen(false)}
      />

      <ClearQueueModal
        key={`${reviewState.open}-${reviewState.initialIndex}`}
        visible={reviewState.open}
        items={reviewState.items}
        initialIndex={reviewState.initialIndex}
        theme={theme}
        onMarkCleared={handleMarkCleared}
        onToggleSave={handleToggleSave}
        onClose={() => setReviewState((prev) => ({ ...prev, open: false }))}
      />

      <SimilarReelModal
        key={`reel-${reelOpen}-${reelItems[0]?.key ?? 'empty'}`}
        visible={reelOpen}
        items={reelItems}
        theme={theme}
        onMistakeMastered={handleMarkCleared}
        onClose={() => setReelOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 18,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerLeft: {
    gap: 2,
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 30,
    letterSpacing: -0.8,
    lineHeight: 35,
  },
  headerSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  savedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 4,
  },
  savedText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },

  /* Quiet Control Bar */
  controlBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  chapterTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 11,
    borderWidth: 1,
    maxWidth: '58%',
  },
  chapterTriggerText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  reasonSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  reasonTab: {
    paddingVertical: 6,
  },
  reasonTabText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
  },

  /* Single Grouped Hairline List Surface */
  listScroll: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 140,
  },
  listContentEmpty: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  /* Calm Flat Minimal Cards */
  cardsList: {
    gap: 10,
  },
  groupSurface: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  itemCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 13,
  },
  promptBlock: {
    marginTop: 11,
    marginBottom: 14,
    paddingRight: 2,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowTopLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  indexNum: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.3,
  },
  rowTopic: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    letterSpacing: 0.1,
    flexShrink: 1,
  },
  rowTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  rowMetaPlain: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  rowStatus: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
    opacity: 0.9,
  },
  rowBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  diffRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  diffPair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  diffPairWrong: {
    opacity: 0.8,
  },
  diffLetter: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  diffTime: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  diffArrowIcon: {
    opacity: 0.55,
  },
  similarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    paddingHorizontal: 11,
    paddingVertical: 5.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  similarBtnText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
  },

  /* Soft Gradient Fade + Floating Bottom Two-Line CTA */
  bottomFadeWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 108,
    zIndex: 4,
  },
  floatingCtaHost: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: 12,
    zIndex: 6,
  },
  ctaWell: {
    width: '100%',
    borderRadius: 19,
    paddingBottom: 4.5,
  },
  playAllBtn: {
    width: '100%',
    minHeight: 56,
    paddingVertical: 9,
    borderRadius: 18,
    borderWidth: 1,
    borderTopWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    overflow: 'hidden',
  },
  playAllPrimaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  playAllText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  playAllSub: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    opacity: 0.6,
    fontVariant: ['tabular-nums'],
  },

  /* Empty States */
  emptyStage: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.4,
    marginTop: 4,
  },
  emptySub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  reloadBtn: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  reloadText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
  },
  emptyFilterBox: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyFilterText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14,
  },
  resetLink: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
  },

  /* Chapter Picker Modal */
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'flex-end',
  },
  chapterSheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sheetTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    letterSpacing: -0.3,
  },
  sheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  sheetOptLeft: {
    gap: 2,
  },
  sheetOptName: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14.5,
  },
  sheetOptMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  sheetOptRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sheetOptCount: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
});
