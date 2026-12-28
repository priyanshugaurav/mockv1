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
import { ArrowRight, Bookmark, Check, X } from 'lucide-react-native';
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
 * Full-screen focused Clear Queue PYQ review session (hides bottom nav bar):
 * - Zero Elo change ("NO ELO PENALTY")
 * - Interactive MCQ options with instant reveal
 * - Inline Shortcut | Visual solution toggle
 * - Marks items cleared as you advance
 */
export function ClearQueueModal({
  visible,
  items,
  initialIndex = 0,
  initialShowSolution = false,
  theme,
  onMarkCleared,
  onToggleSave,
  onClose,
}: ClearQueueModalProps) {
  const insets = useSafeAreaInsets();
  const [cursor, setCursor] = useState(initialIndex);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [showSolution, setShowSolution] = useState(initialShowSolution);
  const [solTab, setSolTab] = useState<'shortcut' | 'visual'>('shortcut');
  const [clearedInRun, setClearedInRun] = useState<Record<string, boolean>>({});

  const safeIdx = Math.min(cursor, Math.max(0, items.length - 1));
  const current = items[safeIdx];
  const isDark = theme.isDark;

  const bg = isDark ? '#0A0A0C' : '#ECE8E2';
  const surface = isDark ? '#141417' : '#FAF8F4';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(30,27,24,0.1)';
  const emerald = isDark ? '#4C9A7A' : '#2D6E52';
  const crimson = isDark ? '#C86D63' : '#9E473D';
  const amber = isDark ? '#D9A441' : '#B47A16';

  const handleClose = () => {
    setCursor(0);
    setPickedOption(null);
    setShowSolution(false);
    setSolTab('shortcut');
    setClearedInRun({});
    onClose();
  };

  if (!visible || !current) return null;

  const q = current.question;
  const alreadyCleared = Boolean(clearedInRun[q.id]);
  const progressPct = Math.round(((safeIdx + 1) / items.length) * 100);

  const handlePickOption = (optIdx: number) => {
    if (pickedOption !== null) return;
    setPickedOption(optIdx);
    setShowSolution(true);
    if (optIdx === q.correctIndex) hapticSuccess();
    else hapticError();
  };

  const handleClearAndNext = () => {
    hapticMedium();
    if (!alreadyCleared) {
      setClearedInRun((prev) => ({ ...prev, [q.id]: true }));
      onMarkCleared(q.id);
    }
    if (safeIdx + 1 < items.length) {
      setCursor(safeIdx + 1);
      setPickedOption(null);
      setShowSolution(false);
      setSolTab('shortcut');
    } else {
      handleClose();
    }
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
            <Text style={[styles.noEloKicker, { color: emerald }]}>
              NO ELO PENALTY
            </Text>
            <Text style={[styles.counterText, { color: theme.textSecondary }]}>
              {`${safeIdx + 1} / ${items.length} · ${current.stage}`}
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

        {/* Progress track */}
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
          {/* Meta row */}
          <View style={styles.metaRow}>
            <Text style={[styles.topicTag, { color: theme.textSecondary }]}>
              {q.topic}
            </Text>
            <View
              style={[
                styles.reasonChip,
                {
                  backgroundColor:
                    current.reason === 'wrong'
                      ? 'rgba(200, 109, 99, 0.14)'
                      : 'rgba(217, 164, 65, 0.14)',
                },
              ]}
            >
              <Text
                style={[
                  styles.reasonText,
                  { color: current.reason === 'wrong' ? crimson : amber },
                ]}
              >
                {current.reason === 'wrong'
                  ? 'WRONG'
                  : `SLOW · ${current.timeSpentSec}s`}
              </Text>
            </View>
          </View>

          {/* Question */}
          <View style={[styles.qCard, { backgroundColor: surface, borderColor: border }]}>
            <MathText
              text={q.prompt.ENG}
              color={theme.textPrimary}
              fontSize={18}
              lineHeight={28}
            />
          </View>

          {/* 4 Options */}
          <View style={styles.optList}>
            {q.options.map((opt, idx) => {
              const revealed = pickedOption !== null || showSolution;
              const isCorrect = idx === q.correctIndex;
              const isPicked = idx === pickedOption;

              let optBorder = border;
              let optBg = surface;
              let letterBg = isDark ? '#1F1F24' : '#ECE7DF';
              let letterColor = theme.textSecondary;

              if (revealed) {
                if (isCorrect) {
                  optBorder = emerald;
                  optBg = isDark
                    ? 'rgba(76, 154, 122, 0.12)'
                    : 'rgba(45, 110, 82, 0.1)';
                  letterBg = emerald;
                  letterColor = '#FAF8F4';
                } else if (isPicked && !isCorrect) {
                  optBorder = crimson;
                  optBg = isDark
                    ? 'rgba(200, 109, 99, 0.12)'
                    : 'rgba(158, 71, 61, 0.1)';
                  letterBg = crimson;
                  letterColor = '#FAF8F4';
                }
              }

              return (
                <Pressable
                  key={`rq-opt-${idx}`}
                  onPress={() => handlePickOption(idx)}
                  style={[
                    styles.optRow,
                    { backgroundColor: optBg, borderColor: optBorder },
                  ]}
                >
                  <View style={[styles.letterBadge, { backgroundColor: letterBg }]}>
                    <Text style={[styles.letterText, { color: letterColor }]}>
                      {OPTION_LETTERS[idx]}
                    </Text>
                  </View>
                  <View style={styles.optBody}>
                    <MathText
                      text={opt}
                      color={theme.textPrimary}
                      fontSize={16}
                      lineHeight={22}
                      mathMode
                    />
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* Toggle solution if not yet shown */}
          {!showSolution ? (
            <TouchableOpacity
              onPress={() => {
                hapticLight();
                setShowSolution(true);
              }}
              style={[styles.revealBtn, { borderColor: border, backgroundColor: surface }]}
            >
              <Text style={[styles.revealText, { color: theme.textSecondary }]}>
                Show Shortcut & Visual Solution
              </Text>
            </TouchableOpacity>
          ) : (
            <View
              style={[
                styles.solCard,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              {/* Shortcut | Visual segmented toggle */}
              <View
                style={[
                  styles.solToggle,
                  {
                    backgroundColor: isDark ? '#0D0D10' : '#ECE7DF',
                    borderColor: border,
                  },
                ]}
              >
                <TouchableOpacity
                  onPress={() => {
                    hapticLight();
                    setSolTab('shortcut');
                  }}
                  style={[
                    styles.solSeg,
                    solTab === 'shortcut' && {
                      backgroundColor: isDark ? '#202026' : '#FFFFFF',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.solSegText,
                      {
                        color:
                          solTab === 'shortcut'
                            ? theme.textPrimary
                            : theme.textMuted,
                      },
                    ]}
                  >
                    Shortcut
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    hapticLight();
                    setSolTab('visual');
                  }}
                  style={[
                    styles.solSeg,
                    solTab === 'visual' && {
                      backgroundColor: isDark ? '#202026' : '#FFFFFF',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.solSegText,
                      {
                        color:
                          solTab === 'visual'
                            ? theme.textPrimary
                            : theme.textMuted,
                      },
                    ]}
                  >
                    Visual
                  </Text>
                </TouchableOpacity>
              </View>

              {solTab === 'shortcut' ? (
                <View style={styles.solBody}>
                  <Text style={[styles.solLabel, { color: emerald }]}>
                    EXAM SHORTCUT
                  </Text>
                  <MathText
                    text={q.trick}
                    color={theme.textPrimary}
                    fontSize={16}
                    lineHeight={24}
                    mathMode
                  />
                  <Text style={[styles.trapLine, { color: crimson }]}>
                    {`Trap: ${q.trapNote}`}
                  </Text>
                </View>
              ) : (
                <View style={styles.solBody}>
                  {q.solutionSteps.map((st, idx) => (
                    <View key={`st-${idx}`} style={styles.stepRow}>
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
                          fontSize={14}
                          lineHeight={21}
                          mathMode
                        />
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* Bottom primary button */}
        <TouchableOpacity
          onPress={handleClearAndNext}
          activeOpacity={0.85}
          style={[styles.clearBtn, { backgroundColor: emerald }]}
        >
          {safeIdx + 1 < items.length ? (
            <>
              <Check size={16} color="#F2F5F3" strokeWidth={2.6} />
              <Text style={styles.clearBtnText}>Mark Cleared & Next</Text>
              <ArrowRight size={15} color="#F2F5F3" strokeWidth={2.5} />
            </>
          ) : (
            <>
              <Check size={16} color="#F2F5F3" strokeWidth={2.6} />
              <Text style={styles.clearBtnText}>Mark Cleared & Done</Text>
            </>
          )}
        </TouchableOpacity>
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
  noEloKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.3,
  },
  counterText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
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
    gap: 12,
    paddingBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topicTag: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.2,
  },
  reasonChip: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  reasonText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.8,
    fontVariant: ['tabular-nums'],
  },
  qCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  optList: {
    gap: 8,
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
  revealBtn: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  revealText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
  },
  solCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  solToggle: {
    flexDirection: 'row',
    borderRadius: 11,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  solSeg: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },
  solSegText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  solBody: {
    gap: 8,
  },
  solLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  trapLine: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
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
    fontSize: 12.5,
  },
  clearBtn: {
    height: 52,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  clearBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14.5,
    color: '#F2F5F3',
  },
});
