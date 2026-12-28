import React, { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  LayoutChangeEvent,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowDown, Check, X } from 'lucide-react-native';
import { MathText } from '../MathText';
import { SimilarReelItem } from '../../utils/similarQuestionGenerator';
import { ThemePalette } from '../../theme/colors';
import {
  hapticError,
  hapticLight,
  hapticSuccess,
} from '../../utils/haptics';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

interface SimilarReelModalProps {
  visible: boolean;
  items: SimilarReelItem[];
  theme: ThemePalette;
  onMistakeMastered: (questionId: string) => void;
  onClose: () => void;
}

/**
 * Full-screen Vertical Scrollable MCQ Reel for "Solve 5 Similar" and "Play All (5-5)":
 * - Q1 of every 5-Q set is the exact mistake question you got wrong/slow
 * - Q2–Q5 are 4 fresh similar-pattern questions with new numbers
 * - Swipe up/down smoothly between questions (pagingEnabled + snapToInterval)
 * - Auto-marks a mistake FIXED once you answer at least 3/5 correctly in its set
 */
export function SimilarReelModal({
  visible,
  items,
  theme,
  onMistakeMastered,
  onClose,
}: SimilarReelModalProps) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const listRef = useRef<FlatList<SimilarReelItem> | null>(null);

  const [stageHeight, setStageHeight] = useState(() =>
    Math.max(480, Math.round(screenHeight - insets.top - insets.bottom - 90))
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [masteredMistakeIds, setMasteredMistakeIds] = useState<Record<string, boolean>>({});

  const isDark = theme.isDark;
  const bg = isDark ? '#0B0B0D' : '#ECE8E2';
  const surface = isDark ? '#141418' : '#FAF8F4';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(30,27,24,0.09)';
  const emerald = isDark ? '#4C9A7A' : '#2D6E52';
  const crimson = isDark ? '#C86D63' : '#9E473D';

  const currentItem = items[Math.min(currentIdx, Math.max(0, items.length - 1))];

  const handleClose = useCallback(() => {
    setCurrentIdx(0);
    setAnswers({});
    setMasteredMistakeIds({});
    onClose();
  }, [onClose]);

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    if (h > 300) setStageHeight(h);
  }, []);

  const handleScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (stageHeight <= 0) return;
      const next = Math.max(
        0,
        Math.min(items.length - 1, Math.round(e.nativeEvent.contentOffset.y / stageHeight))
      );
      setCurrentIdx(next);
    },
    [items.length, stageHeight]
  );

  const handlePick = useCallback(
    (item: SimilarReelItem, optIdx: number) => {
      if (answers[item.key] !== undefined) return;
      const nextAnswers = { ...answers, [item.key]: optIdx };
      setAnswers(nextAnswers);

      const isRight = optIdx === item.question.correctIndex;
      if (isRight) hapticSuccess();
      else hapticError();

      // Check mastery of this 5-question set
      const setItems = items.filter(
        (x) => x.sourceMistakeId === item.sourceMistakeId
      );
      const correctCount = setItems.filter(
        (x) => nextAnswers[x.key] === x.question.correctIndex
      ).length;
      if (correctCount >= 3 && !masteredMistakeIds[item.sourceMistakeId]) {
        setMasteredMistakeIds((prev) => ({
          ...prev,
          [item.sourceMistakeId]: true,
        }));
        onMistakeMastered(item.sourceMistakeId);
      }
    },
    [answers, items, masteredMistakeIds, onMistakeMastered]
  );

  const renderSlide = useCallback(
    ({ item, index }: { item: SimilarReelItem; index: number }) => {
      const q = item.question;
      const picked = answers[item.key];
      const resolved = picked !== undefined;
      const isRight = resolved && picked === q.correctIndex;
      const hasNext = index + 1 < items.length;
      const isSetFixed = Boolean(masteredMistakeIds[item.sourceMistakeId]);

      return (
        <View style={[styles.slide, { height: stageHeight }]}>
          <View style={styles.slideInner}>
            {/* Badge Row */}
            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.roleBadge,
                  {
                    backgroundColor: item.isOriginal
                      ? isDark
                        ? 'rgba(200, 109, 99, 0.14)'
                        : 'rgba(158, 71, 61, 0.1)'
                      : isDark
                        ? 'rgba(76, 154, 122, 0.14)'
                        : 'rgba(45, 110, 82, 0.1)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.roleText,
                    { color: item.isOriginal ? crimson : emerald },
                  ]}
                >
                  {item.isOriginal
                    ? 'YOUR MISTAKE · Q1'
                    : `SIMILAR · Q${item.indexInSet + 1}`}
                </Text>
              </View>

              <Text style={[styles.topicTag, { color: theme.textMuted }]}>
                {q.topic}
              </Text>
            </View>

            {/* Question */}
            <View
              style={[
                styles.promptCard,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <MathText
                text={q.prompt.ENG}
                color={theme.textPrimary}
                fontSize={19}
                lineHeight={29}
              />
            </View>

            {/* 4 Options */}
            <View style={styles.optionsCol}>
              {q.options.map((opt, optIdx) => {
                const isCorrect = optIdx === q.correctIndex;
                const isPicked = optIdx === picked;
                let optBorder = border;
                let optBg = surface;
                let badgeBg = isDark ? '#212127' : '#EAE4DC';
                let badgeInk = theme.textSecondary;

                if (resolved) {
                  if (isCorrect) {
                    optBorder = emerald;
                    optBg = isDark
                      ? 'rgba(76, 154, 122, 0.13)'
                      : 'rgba(45, 110, 82, 0.09)';
                    badgeBg = emerald;
                    badgeInk = '#FAF8F4';
                  } else if (isPicked && !isCorrect) {
                    optBorder = crimson;
                    optBg = isDark
                      ? 'rgba(200, 109, 99, 0.13)'
                      : 'rgba(158, 71, 61, 0.09)';
                    badgeBg = crimson;
                    badgeInk = '#FAF8F4';
                  }
                }

                return (
                  <Pressable
                    key={`${item.key}-opt-${optIdx}`}
                    onPress={() => handlePick(item, optIdx)}
                    style={({ pressed }) => [
                      styles.optRow,
                      {
                        backgroundColor: optBg,
                        borderColor: optBorder,
                        opacity: !resolved && pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    <View
                      style={[styles.letterBadge, { backgroundColor: badgeBg }]}
                    >
                      <Text style={[styles.letterText, { color: badgeInk }]}>
                        {OPTION_LETTERS[optIdx]}
                      </Text>
                    </View>
                    <View style={styles.optTextWrap}>
                      <MathText
                        text={opt}
                        color={theme.textPrimary}
                        fontSize={16.5}
                        lineHeight={23}
                        mathMode
                      />
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {/* Instant Shortcut Reveal after answering */}
            {resolved ? (
              <View
                style={[
                  styles.feedbackCard,
                  {
                    backgroundColor: isRight
                      ? isDark
                        ? 'rgba(76, 154, 122, 0.09)'
                        : 'rgba(45, 110, 82, 0.07)'
                      : isDark
                        ? 'rgba(200, 109, 99, 0.09)'
                        : 'rgba(158, 71, 61, 0.07)',
                    borderColor: isRight
                      ? isDark
                        ? 'rgba(76, 154, 122, 0.25)'
                        : 'rgba(45, 110, 82, 0.2)'
                      : isDark
                        ? 'rgba(200, 109, 99, 0.25)'
                        : 'rgba(158, 71, 61, 0.2)',
                  },
                ]}
              >
                <View style={styles.fbHeader}>
                  <Text
                    style={[
                      styles.fbTitle,
                      { color: isRight ? emerald : crimson },
                    ]}
                  >
                    {isRight ? 'Correct!' : 'Wrong — remember this trick:'}
                  </Text>
                  {isSetFixed ? (
                    <View style={styles.fixedBadge}>
                      <Check size={11} color={emerald} strokeWidth={2.6} />
                      <Text style={[styles.fixedBadgeText, { color: emerald }]}>
                        Fixed
                      </Text>
                    </View>
                  ) : null}
                </View>
                <MathText
                  text={q.trick}
                  color={theme.textPrimary}
                  fontSize={14.5}
                  lineHeight={21}
                  mathMode
                />
              </View>
            ) : null}

            {/* Clean Reel Swipe Cue */}
            <View style={styles.swipeFooter}>
              {hasNext ? (
                <TouchableOpacity
                  onPress={() => {
                    hapticLight();
                    listRef.current?.scrollToOffset({
                      offset: (index + 1) * stageHeight,
                      animated: true,
                    });
                    setCurrentIdx(index + 1);
                  }}
                  style={styles.swipeBtn}
                >
                  <ArrowDown size={13} color={theme.textMuted} strokeWidth={2.2} />
                  <Text style={[styles.swipeText, { color: theme.textMuted }]}>
                    {resolved ? 'Swipe up for next' : 'Swipe to skip'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={handleClose}
                  style={[styles.doneBtn, { backgroundColor: emerald }]}
                >
                  <Check size={15} color="#F2F5F3" strokeWidth={2.6} />
                  <Text style={styles.doneBtnText}>Finish Set</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      );
    },
    [
      answers,
      border,
      crimson,
      emerald,
      handleClose,
      handlePick,
      isDark,
      items.length,
      masteredMistakeIds,
      stageHeight,
      surface,
      theme.textMuted,
      theme.textPrimary,
      theme.textSecondary,
    ]
  );

  if (!visible || items.length === 0 || !currentItem) return null;

  const setItemsForHeader = items.filter(
    (x) => x.sourceMistakeId === currentItem.sourceMistakeId
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View
        style={[
          styles.root,
          {
            backgroundColor: bg,
            paddingTop: Math.max(insets.top, 14) + 6,
            paddingBottom: Math.max(insets.bottom, 10),
          },
        ]}
      >
        {/* Top Bar: Close + Set Progress + 5-segment indicator */}
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => {
              hapticLight();
              handleClose();
            }}
            style={[
              styles.closeBtn,
              { backgroundColor: surface, borderColor: border },
            ]}
            hitSlop={8}
          >
            <X size={16} color={theme.textPrimary} strokeWidth={2.2} />
          </TouchableOpacity>

          <View style={styles.topCenter}>
            <Text style={[styles.setLabel, { color: theme.textMuted }]}>
              {currentItem.setCount > 1
                ? `SET ${currentItem.setIndex + 1} OF ${currentItem.setCount} · NO ELO`
                : 'SOLVE 5 SIMILAR · NO ELO'}
            </Text>
            <View style={styles.segRow}>
              {setItemsForHeader.map((si, sIdx) => {
                const ans = answers[si.key];
                let segColor = isDark
                  ? 'rgba(255,255,255,0.12)'
                  : 'rgba(30,27,24,0.14)';
                if (ans !== undefined) {
                  segColor =
                    ans === si.question.correctIndex ? emerald : crimson;
                } else if (sIdx === currentItem.indexInSet) {
                  segColor = theme.textPrimary;
                }
                return (
                  <View
                    key={si.key}
                    style={[styles.segBar, { backgroundColor: segColor }]}
                  />
                );
              })}
            </View>
          </View>

          <Text style={[styles.counterPill, { color: theme.textSecondary }]}>
            {`${currentIdx + 1}/${items.length}`}
          </Text>
        </View>

        {/* Vertical Scrollable MCQ Reel */}
        <View style={styles.reelHost} onLayout={handleLayout}>
          <FlatList
            ref={listRef}
            data={items}
            keyExtractor={(item) => item.key}
            renderItem={renderSlide}
            pagingEnabled
            snapToInterval={stageHeight}
            snapToAlignment="start"
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            getItemLayout={(_, idx) => ({
              length: stageHeight,
              offset: stageHeight * idx,
              index: idx,
            })}
            onMomentumScrollEnd={handleScrollEnd}
            onScrollEndDrag={handleScrollEnd}
            windowSize={3}
            initialNumToRender={2}
            maxToRenderPerBatch={2}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 10,
    gap: 12,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCenter: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  setLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  segRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    width: 140,
  },
  segBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  counterPill: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    width: 38,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  reelHost: {
    flex: 1,
  },
  slide: {
    width: '100%',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  slideInner: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  roleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  roleText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10,
    letterSpacing: 0.9,
  },
  topicTag: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.1,
  },
  promptCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 20,
  },
  optionsCol: {
    gap: 9,
  },
  optRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  letterBadge: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
  },
  optTextWrap: {
    flex: 1,
  },
  feedbackCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 12,
    gap: 5,
  },
  fbHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fbTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
  },
  fixedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  fixedBadgeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
  },
  swipeFooter: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  swipeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  swipeText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
  },
  doneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 14,
  },
  doneBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
    color: '#F2F5F3',
  },
});
