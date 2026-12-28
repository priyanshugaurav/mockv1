import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Check,
  Clock,
  RotateCcw,
  X,
  Zap,
} from 'lucide-react-native';
import { MathText } from '../MathText';
import { ReviseMistakeItem } from '../../utils/reviseStore';
import { ThemePalette } from '../../theme/colors';
import {
  hapticError,
  hapticLight,
  hapticMedium,
  hapticSuccess,
} from '../../utils/haptics';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

interface ClearQueueModalProps {
  visible: boolean;
  items: ReviseMistakeItem[];
  initialIndex?: number;
  initialShowSolution?: boolean;
  theme: ThemePalette;
  onMarkCleared: (questionId: string) => void;
  onToggleSave: (questionId: string) => void;
  onClose: () => void;
}

/**
 * Guided Mistake Walkthrough (hides bottom nav bar while open):
 * Opens directly on "What went wrong" instead of a blind MCQ:
 * 1. Real question
 * 2. Clear side-by-side comparison ("You picked" vs "Correct answer" OR "Your time" vs "Shortcut time")
 * 3. Why you missed it (plain-English trap note)
 * 4. Fastest exam shortcut + clean step-by-step derivation
 * 5. Optional "Try it again" button to test yourself before hitting "Got it, Mark Fixed →"
 */
export function ClearQueueModal({
  visible,
  items,
  initialIndex = 0,
  theme,
  onMarkCleared,
  onToggleSave,
  onClose,
}: ClearQueueModalProps) {
  const insets = useSafeAreaInsets();
  const [cursor, setCursor] = useState(initialIndex);
  const [mode, setMode] = useState<'learn' | 'retry'>('learn');
  const [retryPick, setRetryPick] = useState<number | null>(null);
  const [clearedIds, setClearedIds] = useState<Record<string, boolean>>({});

  const safeIdx = Math.min(cursor, Math.max(0, items.length - 1));
  const current = items[safeIdx];
  const isDark = theme.isDark;

  const bg = isDark ? '#0B0B0D' : '#ECE8E2';
  const surface = isDark ? '#141418' : '#FAF8F4';
  const border = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(30,27,24,0.1)';
  const divider = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(30,27,24,0.08)';
  const emerald = isDark ? '#4C9A7A' : '#2D6E52';
  const crimson = isDark ? '#C86D63' : '#9E473D';
  const amber = isDark ? '#D9A441' : '#B47A16';

  const handleClose = () => {
    setCursor(0);
    setMode('learn');
    setRetryPick(null);
    setClearedIds({});
    onClose();
  };

  if (!visible || !current) return null;

  const q = current.question;
  const isWrong = current.reason === 'wrong';
  const fallbackWrongIdx = (q.correctIndex + 1) % 4;
  const pickedIdx =
    typeof current.pickedOptionIndex === 'number' &&
    current.pickedOptionIndex !== q.correctIndex
      ? current.pickedOptionIndex
      : fallbackWrongIdx;
  const pickedLabel = OPTION_LETTERS[pickedIdx];
  const correctLabel = OPTION_LETTERS[q.correctIndex];
  const progressPct = Math.round(((safeIdx + 1) / items.length) * 100);
  const hasMore = safeIdx + 1 < items.length;

  const handleMarkFixed = () => {
    hapticMedium();
    if (!clearedIds[q.id]) {
      setClearedIds((prev) => ({ ...prev, [q.id]: true }));
      onMarkCleared(q.id);
    }
    if (hasMore) {
      setCursor(safeIdx + 1);
      setMode('learn');
      setRetryPick(null);
    } else {
      handleClose();
    }
  };

  const handleRetryOption = (optIdx: number) => {
    if (retryPick !== null) return;
    setRetryPick(optIdx);
    if (optIdx === q.correctIndex) hapticSuccess();
    else hapticError();
  };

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
            paddingBottom: Math.max(insets.bottom, 14) + 10,
          },
        ]}
      >
        {/* Top bar */}
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => {
              hapticLight();
              handleClose();
            }}
            style={[styles.iconBtn, { backgroundColor: surface, borderColor: border }]}
            hitSlop={8}
          >
            <X size={16} color={theme.textPrimary} strokeWidth={2.2} />
          </TouchableOpacity>

          <View style={styles.topCenter}>
            <Text style={[styles.topKicker, { color: isWrong ? crimson : amber }]}>
              {isWrong ? 'WRONG ANSWER REVIEW' : 'SPEED REVIEW'}
            </Text>
            <Text style={[styles.counterText, { color: theme.textPrimary }]}>
              {`Mistake ${safeIdx + 1} of ${items.length}`}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => {
              hapticLight();
              onToggleSave(q.id);
            }}
            style={[styles.iconBtn, { backgroundColor: surface, borderColor: border }]}
            hitSlop={8}
          >
            <Bookmark
              size={15}
              color={current.saved ? amber : theme.textSecondary}
              fill={current.saved ? amber : 'none'}
              strokeWidth={2.2}
            />
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.progressTrack,
            {
              backgroundColor: isDark
                ? 'rgba(255,255,255,0.08)'
                : 'rgba(30,27,24,0.09)',
            },
          ]}
        >
          <View
            style={[
              styles.progressFill,
              { width: `${progressPct}%`, backgroundColor: emerald },
            ]}
          />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Question Card */}
          <View
            style={[
              styles.questionCard,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <View style={styles.topicRow}>
              <Text style={[styles.topicLabel, { color: theme.textMuted }]}>
                {q.topic}
              </Text>
              <Text style={[styles.pyqLabel, { color: theme.textMuted }]}>
                {q.pyqTag}
              </Text>
            </View>
            <MathText
              text={q.prompt.ENG}
              color={theme.textPrimary}
              fontSize={18}
              lineHeight={27}
            />
          </View>

          {mode === 'learn' ? (
            <>
              {/* Clear Side-by-Side Comparison: What You Did vs Right Way */}
              {isWrong ? (
                <View style={styles.compareRow}>
                  <View
                    style={[
                      styles.compareCard,
                      {
                        backgroundColor: isDark
                          ? 'rgba(200, 109, 99, 0.09)'
                          : 'rgba(158, 71, 61, 0.07)',
                        borderColor: isDark
                          ? 'rgba(200, 109, 99, 0.28)'
                          : 'rgba(158, 71, 61, 0.24)',
                      },
                    ]}
                  >
                    <Text style={[styles.compareLabel, { color: crimson }]}>
                      {`YOU PICKED · ${pickedLabel}`}
                    </Text>
                    <MathText
                      text={q.options[pickedIdx]}
                      color={crimson}
                      fontSize={19}
                      lineHeight={26}
                      mathMode
                    />
                  </View>

                  <View
                    style={[
                      styles.compareCard,
                      {
                        backgroundColor: isDark
                          ? 'rgba(76, 154, 122, 0.1)'
                          : 'rgba(45, 110, 82, 0.08)',
                        borderColor: isDark
                          ? 'rgba(76, 154, 122, 0.3)'
                          : 'rgba(45, 110, 82, 0.25)',
                      },
                    ]}
                  >
                    <Text style={[styles.compareLabel, { color: emerald }]}>
                      {`CORRECT · ${correctLabel}`}
                    </Text>
                    <MathText
                      text={q.options[q.correctIndex]}
                      color={emerald}
                      fontSize={19}
                      lineHeight={26}
                      mathMode
                    />
                  </View>
                </View>
              ) : (
                <View style={styles.compareRow}>
                  <View
                    style={[
                      styles.compareCard,
                      {
                        backgroundColor: isDark
                          ? 'rgba(217, 164, 65, 0.09)'
                          : 'rgba(180, 122, 22, 0.07)',
                        borderColor: isDark
                          ? 'rgba(217, 164, 65, 0.28)'
                          : 'rgba(180, 122, 22, 0.24)',
                      },
                    ]}
                  >
                    <View style={styles.compareHeaderRow}>
                      <Clock size={12} color={amber} strokeWidth={2.4} />
                      <Text style={[styles.compareLabel, { color: amber }]}>
                        YOUR TIME
                      </Text>
                    </View>
                    <Text style={[styles.timeBig, { color: amber }]}>
                      {`${current.timeSpentSec}s`}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.compareCard,
                      {
                        backgroundColor: isDark
                          ? 'rgba(76, 154, 122, 0.1)'
                          : 'rgba(45, 110, 82, 0.08)',
                        borderColor: isDark
                          ? 'rgba(76, 154, 122, 0.3)'
                          : 'rgba(45, 110, 82, 0.25)',
                      },
                    ]}
                  >
                    <View style={styles.compareHeaderRow}>
                      <Zap size={12} color={emerald} strokeWidth={2.4} />
                      <Text style={[styles.compareLabel, { color: emerald }]}>
                        FAST TRICK
                      </Text>
                    </View>
                    <Text style={[styles.timeBig, { color: emerald }]}>
                      {`${q.topperSeconds}s`}
                    </Text>
                  </View>
                </View>
              )}

              {/* Why You Missed It */}
              <View
                style={[
                  styles.trapCard,
                  {
                    backgroundColor: surface,
                    borderColor: border,
                  },
                ]}
              >
                <View style={styles.sectionHeaderRow}>
                  <AlertTriangle
                    size={13}
                    color={isWrong ? crimson : amber}
                    strokeWidth={2.3}
                  />
                  <Text
                    style={[
                      styles.sectionLabel,
                      { color: isWrong ? crimson : amber },
                    ]}
                  >
                    {isWrong ? 'WHY YOU MISSED IT' : 'WHY IT TOOK LONG'}
                  </Text>
                </View>
                <Text style={[styles.trapText, { color: theme.textPrimary }]}>
                  {q.trapNote}
                </Text>
              </View>

              {/* Fastest Shortcut */}
              <View
                style={[
                  styles.trickCard,
                  {
                    backgroundColor: isDark
                      ? 'rgba(76, 154, 122, 0.08)'
                      : 'rgba(45, 110, 82, 0.06)',
                    borderColor: isDark
                      ? 'rgba(76, 154, 122, 0.26)'
                      : 'rgba(45, 110, 82, 0.22)',
                  },
                ]}
              >
                <View style={styles.sectionHeaderRow}>
                  <Zap size={13} color={emerald} strokeWidth={2.4} />
                  <Text style={[styles.sectionLabel, { color: emerald }]}>
                    {`FASTEST SHORTCUT · ~${q.topperSeconds}s`}
                  </Text>
                </View>
                <MathText
                  text={q.trick}
                  color={theme.textPrimary}
                  fontSize={16.5}
                  lineHeight={25}
                  mathMode
                />
              </View>

              {/* Step-by-Step Solution */}
              <View
                style={[
                  styles.stepsCard,
                  { backgroundColor: surface, borderColor: border },
                ]}
              >
                <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                  STEP-BY-STEP
                </Text>
                {q.solutionSteps.map((st, idx) => (
                  <View
                    key={`st-${idx}`}
                    style={[
                      styles.stepRow,
                      idx < q.solutionSteps.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: divider,
                        paddingBottom: 10,
                      },
                    ]}
                  >
                    <Text style={[styles.stepNum, { color: emerald }]}>
                      {String(idx + 1).padStart(2, '0')}
                    </Text>
                    <View style={styles.stepContent}>
                      <Text style={[styles.stepTitle, { color: theme.textPrimary }]}>
                        {st.title}
                      </Text>
                      <MathText
                        text={st.math}
                        color={theme.textSecondary}
                        fontSize={14.5}
                        lineHeight={22}
                        mathMode
                      />
                    </View>
                  </View>
                ))}
              </View>
            </>
          ) : (
            /* Optional Retry Mode (only if the user taps "Try again") */
            <View style={styles.retryWrap}>
              <Text style={[styles.retryHint, { color: theme.textSecondary }]}>
                Pick the right option without peeking
              </Text>
              {q.options.map((opt, idx) => {
                const revealed = retryPick !== null;
                const isCorrect = idx === q.correctIndex;
                const isPicked = idx === retryPick;

                let optBorder = border;
                let optBg = surface;
                let letterBg = isDark ? '#202026' : '#EBE6DE';
                let letterColor = theme.textSecondary;

                if (revealed) {
                  if (isCorrect) {
                    optBorder = emerald;
                    optBg = isDark
                      ? 'rgba(76, 154, 122, 0.14)'
                      : 'rgba(45, 110, 82, 0.1)';
                    letterBg = emerald;
                    letterColor = '#FAF8F4';
                  } else if (isPicked && !isCorrect) {
                    optBorder = crimson;
                    optBg = isDark
                      ? 'rgba(200, 109, 99, 0.14)'
                      : 'rgba(158, 71, 61, 0.1)';
                    letterBg = crimson;
                    letterColor = '#FAF8F4';
                  }
                }

                return (
                  <Pressable
                    key={`rt-${idx}`}
                    onPress={() => handleRetryOption(idx)}
                    style={[
                      styles.optRow,
                      { backgroundColor: optBg, borderColor: optBorder },
                    ]}
                  >
                    <View
                      style={[styles.letterBadge, { backgroundColor: letterBg }]}
                    >
                      <Text style={[styles.letterText, { color: letterColor }]}>
                        {OPTION_LETTERS[idx]}
                      </Text>
                    </View>
                    <View style={styles.optBody}>
                      <MathText
                        text={opt}
                        color={theme.textPrimary}
                        fontSize={16}
                        lineHeight={23}
                        mathMode
                      />
                    </View>
                  </Pressable>
                );
              })}

              {retryPick !== null ? (
                <Text
                  style={[
                    styles.retryVerdict,
                    { color: retryPick === q.correctIndex ? emerald : crimson },
                  ]}
                >
                  {retryPick === q.correctIndex
                    ? 'Nailed it! Ready to mark this fixed.'
                    : `Close — the right answer is ${correctLabel}. Check the explanation again.`}
                </Text>
              ) : null}
            </View>
          )}
        </ScrollView>

        {/* Bottom Actions: Optional Retry + Primary "Got it, Mark Fixed" */}
        <View style={styles.footerRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              hapticLight();
              if (mode === 'learn') {
                setRetryPick(null);
                setMode('retry');
              } else {
                setMode('learn');
              }
            }}
            style={[
              styles.secondaryBtn,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <RotateCcw
              size={14}
              color={theme.textPrimary}
              strokeWidth={2.2}
            />
            <Text style={[styles.secondaryText, { color: theme.textPrimary }]}>
              {mode === 'learn' ? 'Try again' : 'See steps'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleMarkFixed}
            style={[styles.primaryBtn, { backgroundColor: emerald }]}
          >
            <Check size={15} color="#F2F5F3" strokeWidth={2.6} />
            <Text style={styles.primaryText}>
              {hasMore ? 'Got it · Next' : 'Got it · Done'}
            </Text>
            {hasMore ? (
              <ArrowRight size={14} color="#F2F5F3" strokeWidth={2.5} />
            ) : null}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 18,
    gap: 12,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCenter: {
    alignItems: 'center',
    gap: 1,
  },
  topKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  counterText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  scrollContent: {
    gap: 11,
    paddingBottom: 14,
  },
  questionCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 8,
  },
  topicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topicLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.2,
  },
  pyqLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
  },
  compareRow: {
    flexDirection: 'row',
    gap: 10,
  },
  compareCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 12,
    gap: 5,
  },
  compareHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  compareLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.0,
  },
  timeBig: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    fontVariant: ['tabular-nums'],
  },
  trapCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 13,
    gap: 6,
  },
  trickCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 13,
    gap: 7,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  trapText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13.5,
    lineHeight: 19,
  },
  stepsCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 14,
    gap: 10,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 10,
  },
  stepNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
    width: 22,
    fontVariant: ['tabular-nums'],
    paddingTop: 1,
  },
  stepContent: {
    flex: 1,
    gap: 2,
  },
  stepTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
  },
  retryWrap: {
    gap: 9,
    paddingTop: 2,
  },
  retryHint: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
    paddingHorizontal: 2,
  },
  optRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  letterBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
  },
  optBody: {
    flex: 1,
  },
  retryVerdict: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    height: 50,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
  },
  primaryBtn: {
    flex: 1,
    height: 50,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
    color: '#F2F5F3',
  },
});
