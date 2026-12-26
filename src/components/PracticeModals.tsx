import React, { useEffect, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  BarChart2,
  ChevronRight,
  Flag,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
import { CrownIcon } from './icons/NavIcons';
import { MathText } from './MathText';
import { ScaleButton } from './ScaleButton';
import { PracticeQuestion } from '../data/practiceQuestions';
import { ThemePalette } from '../theme/colors';

function SpringModalShell({
  visible,
  onClose,
  theme,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  theme: ThemePalette;
  children: React.ReactNode;
}) {
  const [popAnim] = useState(() => new Animated.Value(0.92));

  useEffect(() => {
    if (visible) {
      popAnim.setValue(0.92);
      Animated.spring(popAnim, {
        toValue: 1,
        damping: 16,
        stiffness: 250,
        useNativeDriver: true,
      }).start();
    }
  }, [popAnim, visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable onPress={(e) => e.stopPropagation()}>
          <Animated.View
            style={[
              styles.card,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                transform: [{ scale: popAnim }],
              },
            ]}
          >
            {children}
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export interface SolvedRecord {
  instanceKey: string;
  question: PracticeQuestion;
  chosenIndex: number;
  correct: boolean;
  eloDelta: number;
  seconds: number;
  percentileBeaten: number;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const REPORT_REASONS = [
  'Wrong answer key',
  'Formula or math typo',
  'Translation issue',
] as const;

interface OverallStatsModalProps {
  visible: boolean;
  onClose: () => void;
  theme: ThemePalette;
  liveElo: number;
  solvedHistory: SolvedRecord[];
}

/**
 * Overall live ELO and session summary modal triggered by tapping the top ELO pill.
 */
export function OverallStatsModal({
  visible,
  onClose,
  theme,
  liveElo,
  solvedHistory,
}: OverallStatsModalProps) {
  const count = solvedHistory.length;
  const correct = solvedHistory.filter((s) => s.correct).length;
  const netElo = solvedHistory.reduce((acc, s) => acc + s.eloDelta, 0);
  const avgTime =
    count > 0
      ? Math.round(
        solvedHistory.reduce((acc, s) => acc + s.seconds, 0) / count
      )
      : 0;
  const bestPercentile =
    count > 0 ? Math.max(...solvedHistory.map((s) => s.percentileBeaten)) : 0;
  const accuracy = count > 0 ? Math.round((correct / count) * 100) : 0;

  const surfaceTint = theme.isDark
    ? 'rgba(255, 255, 255, 0.045)'
    : 'rgba(30, 27, 24, 0.04)';

  return (
    <SpringModalShell visible={visible} onClose={onClose} theme={theme}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <CrownIcon size={16} color={theme.accentWarm} />
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {liveElo.toLocaleString('en-US')} ELO
          </Text>
        </View>
        <Text
          style={[
            styles.deltaBadge,
            { color: netElo >= 0 ? '#2E7D4F' : theme.accentCrimson },
          ]}
        >
          {netElo >= 0 ? `+${netElo}` : netElo} session
        </Text>
      </View>

      <View style={styles.statsGrid}>
        <View
          style={[
            styles.statBox,
            { backgroundColor: surfaceTint, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.statVal, { color: theme.textPrimary }]}>
            {count}
          </Text>
          <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
            Solved
          </Text>
        </View>

        <View
          style={[
            styles.statBox,
            { backgroundColor: surfaceTint, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.statVal, { color: theme.textPrimary }]}>
            {accuracy}%
          </Text>
          <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
            Accuracy
          </Text>
        </View>

        <View
          style={[
            styles.statBox,
            { backgroundColor: surfaceTint, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.statVal, { color: theme.textPrimary }]}>
            {count > 0 ? `${avgTime}s` : '—'}
          </Text>
          <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
            Avg Speed
          </Text>
        </View>

        <View
          style={[
            styles.statBox,
            { backgroundColor: surfaceTint, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.statVal, { color: theme.accentWarm }]}>
            {count > 0 ? `${bestPercentile}%` : '—'}
          </Text>
          <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
            Best Beat %
          </Text>
        </View>
      </View>

      {solvedHistory.length > 0 ? (
        <View style={styles.recentWrap}>
          <Text
            style={[styles.recentHeading, { color: theme.textSecondary }]}
          >
            RECENT QUESTIONS
          </Text>
          {solvedHistory.slice(0, 4).map((item) => (
            <View
              key={item.instanceKey}
              style={[
                styles.recentRow,
                { borderBottomColor: theme.border },
              ]}
            >
              <Text
                style={[styles.recentTopic, { color: theme.textPrimary }]}
              >
                {item.question.topic}
              </Text>
              <Text
                style={[styles.recentMeta, { color: theme.textSecondary }]}
              >
                {item.seconds}s · Beat {item.percentileBeaten}%
              </Text>
              <Text
                style={[
                  styles.recentDelta,
                  {
                    color: item.correct ? '#2E7D4F' : theme.accentCrimson,
                  },
                ]}
              >
                {item.eloDelta > 0 ? `+${item.eloDelta}` : item.eloDelta}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={[styles.emptyNote, { color: theme.textSecondary }]}>
          Answer any question to start tracking accuracy, speed percentile,
          and live ELO changes.
        </Text>
      )}
    </SpringModalShell>
  );
}

interface QuestionStatsModalProps {
  record: SolvedRecord | null;
  onClose: () => void;
  theme: ThemePalette;
}

/**
 * Per-question performance sheet opened by tapping a specific question's circular stats button.
 */
export function QuestionStatsModal({
  record,
  onClose,
  theme,
}: QuestionStatsModalProps) {
  const surfaceTint = theme.isDark
    ? 'rgba(255, 255, 255, 0.045)'
    : 'rgba(30, 27, 24, 0.04)';

  const accentColor = record?.correct ? '#2E7D4F' : theme.accentCrimson;

  return (
    <SpringModalShell visible={record !== null} onClose={onClose} theme={theme}>
      {record ? (
        <>
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <BarChart2 size={16} color={accentColor} />
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                {record.question.topic} Stats
              </Text>
            </View>

            <View style={styles.deltaRow}>
              {record.correct ? (
                <TrendingUp size={14} color={accentColor} />
              ) : (
                <TrendingDown size={14} color={accentColor} />
              )}
              <Text style={[styles.deltaBadge, { color: accentColor }]}>
                {record.eloDelta > 0
                  ? `+${record.eloDelta} ELO`
                  : `${record.eloDelta} ELO`}
              </Text>
            </View>
          </View>

          <View style={styles.pyqLine}>
            <ShieldCheck size={12.5} color={theme.accentWarm} />
            <Text
              style={[styles.pyqSubText, { color: theme.textSecondary }]}
            >
              {record.question.pyqTag}
            </Text>
          </View>

          <View style={styles.threeColRow}>
            <View
              style={[
                styles.miniStatBox,
                { backgroundColor: surfaceTint, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.statVal, { color: theme.textPrimary }]}>
                {record.seconds}s
              </Text>
              <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
                Your Time
              </Text>
            </View>

            <View
              style={[
                styles.miniStatBox,
                { backgroundColor: surfaceTint, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.statVal, { color: theme.textPrimary }]}>
                {record.question.avgSeconds}s
              </Text>
              <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
                Student Avg
              </Text>
            </View>

            <View
              style={[
                styles.miniStatBox,
                { backgroundColor: surfaceTint, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.statVal, { color: accentColor }]}>
                {record.correct ? `${record.percentileBeaten}%` : '—'}
              </Text>
              <Text style={[styles.statLbl, { color: theme.textSecondary }]}>
                Students Beat
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.answerCompare,
              { backgroundColor: surfaceTint, borderColor: theme.border },
            ]}
          >
            <View style={styles.compareRow}>
              <Text
                style={[styles.compareLbl, { color: theme.textSecondary }]}
              >
                Your Pick ({OPTION_LETTERS[record.chosenIndex]})
              </Text>
              <MathText
                text={record.question.options[record.chosenIndex]}
                color={accentColor}
                fontSize={16}
                mathMode
                bold
              />
            </View>

            {!record.correct ? (
              <View style={styles.compareRow}>
                <Text
                  style={[
                    styles.compareLbl,
                    { color: theme.textSecondary },
                  ]}
                >
                  Correct ({OPTION_LETTERS[record.question.correctIndex]})
                </Text>
                <MathText
                  text={record.question.options[record.question.correctIndex]}
                  color="#2E7D4F"
                  fontSize={16}
                  mathMode
                  bold
                />
              </View>
            ) : null}
          </View>
        </>
      ) : null}
    </SpringModalShell>
  );
}

interface ReportQuestionModalProps {
  question: PracticeQuestion | null;
  onSelectReason: (reason: string) => void;
  onClose: () => void;
  theme: ThemePalette;
}

/**
 * Compact 3-reason report sheet triggered by a question's Flag button.
 */
export function ReportQuestionModal({
  question,
  onSelectReason,
  onClose,
  theme,
}: ReportQuestionModalProps) {
  const surfaceTint = theme.isDark
    ? 'rgba(255, 255, 255, 0.045)'
    : 'rgba(30, 27, 24, 0.04)';

  return (
    <SpringModalShell visible={question !== null} onClose={onClose} theme={theme}>
      <View style={styles.titleRow}>
        <Flag size={15} color={theme.accentCrimson} />
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          Report Question
        </Text>
      </View>
      <Text style={[styles.pyqSubText, { color: theme.textSecondary }]}>
        {question?.pyqTag} · {question?.topic}
      </Text>

      <View style={styles.reportList}>
        {REPORT_REASONS.map((reason) => (
          <ScaleButton
            key={reason}
            style={[
              styles.reportBtn,
              { backgroundColor: surfaceTint, borderColor: theme.border },
            ]}
            onPress={() => onSelectReason(reason)}
            haptic="selection"
          >
            <Text
              style={[styles.reportText, { color: theme.textPrimary }]}
            >
              {reason}
            </Text>
            <ChevronRight size={15} color={theme.textSecondary} />
          </ScaleButton>
        ))}
      </View>
    </SpringModalShell>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.48)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 16,
  },
  deltaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  deltaBadge: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
  },
  pyqLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: -4,
  },
  pyqSubText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statBox: {
    width: '48%',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 12,
    gap: 2,
  },
  threeColRow: {
    flexDirection: 'row',
    gap: 8,
  },
  miniStatBox: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    gap: 2,
  },
  statVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
  },
  statLbl: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
  },
  recentWrap: {
    gap: 4,
    marginTop: 2,
  },
  recentHeading: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  recentTopic: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    flex: 1,
  },
  recentMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    marginRight: 10,
  },
  recentDelta: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  emptyNote: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
    lineHeight: 18,
  },
  answerCompare: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  compareLbl: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
  },
  reportList: {
    gap: 8,
  },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  reportText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13.5,
  },
});
