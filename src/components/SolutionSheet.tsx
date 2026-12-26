import React, { useEffect, useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bookmark, ShieldCheck } from 'lucide-react-native';
import { CharacterMascot } from './CharacterMascot';
import { ArrowLeftIcon, CheckIcon } from './icons/NavIcons';
import { LangCode } from './LanguageSwitcher';
import { MathText } from './MathText';
import { ScaleButton } from './ScaleButton';
import { PracticeQuestion } from '../data/practiceQuestions';
import { ThemePalette } from '../theme/colors';

type SolutionMode = 'topper' | 'normal';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

/**
 * Splits mathematical derivations cleanly so every `=` and `→` starts on its own line.
 */
function formatEquationLines(expr: string): string[] {
  const normalized = expr
    .replace(/\s*\\rightarrow\s*/g, '\n→ ')
    .replace(/\s*→\s*/g, '\n→ ')
    .replace(/\s*=\s*/g, '\n= ')
    .replace(/^\n+/, '');

  return normalized
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

interface SolutionSheetProps {
  question: PracticeQuestion;
  language: LangCode;
  theme: ThemePalette;
  saved: boolean;
  width: number;
  onToggleSave: (questionId: string) => void;
  onClose: () => void;
}

/**
 * Editorial, card-free Solution experience with an open-canvas Knight mascot
 * coach row beside the verified answer, crisp 2-pill method toggle, ~13%
 * boosted legibility, and every `=` and `→` broken onto its own fresh line.
 */
export const SolutionSheet = React.memo(function SolutionSheet({
  question,
  language,
  theme,
  saved,
  width,
  onToggleSave,
  onClose,
}: SolutionSheetProps) {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<SolutionMode>('topper');
  const [pillAnim] = useState(() => new Animated.Value(0));

  const switchWidth = Math.min(324, width - 40);
  const segWidth = (switchWidth - 8) / 2;

  useEffect(() => {
    Animated.spring(pillAnim, {
      toValue: mode === 'topper' ? 0 : segWidth,
      damping: 20,
      stiffness: 300,
      useNativeDriver: true,
    }).start();
  }, [mode, pillAnim, segWidth]);

  const railColor = theme.isDark
    ? 'rgba(255, 255, 255, 0.12)'
    : 'rgba(30, 27, 24, 0.14)';

  const renderEquationBlock = (
    rawExpr: string,
    keyPrefix: string,
    size: number
  ) => {
    const lines = formatEquationLines(rawExpr);
    return (
      <View style={styles.eqLinesBlock}>
        {lines.map((line, idx) => {
          const isEquals = line.startsWith('=');
          const isArrow = line.startsWith('→');
          const prefix = isEquals ? '=' : isArrow ? '→' : null;
          const body = prefix ? line.slice(1).trim() : line;

          return (
            <View key={`${keyPrefix}-ln-${idx}`} style={styles.eqLineRow}>
              {prefix ? (
                <Text
                  style={[
                    styles.eqOperator,
                    {
                      color: isArrow ? theme.accentCrimson : theme.accentWarm,
                      fontSize: size,
                      lineHeight: Math.round(size * 1.38),
                    },
                  ]}
                >
                  {prefix}
                </Text>
              ) : null}
              <View style={styles.eqBodyWrap}>
                <MathText
                  text={body}
                  color={theme.textPrimary}
                  fontSize={size}
                  lineHeight={Math.round(size * 1.4)}
                  mathMode
                  bold
                />
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <View
      style={[
        styles.container,
        {
          width,
          paddingTop: Math.max(insets.top, 10) + 2,
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
    >
      {/* Minimal Header */}
      <View style={styles.topBar}>
        <ScaleButton
          style={[
            styles.iconButton,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
          onPress={onClose}
          accessibilityLabel="Back to Question"
        >
          <ArrowLeftIcon size={18} color={theme.textPrimary} />
        </ScaleButton>

        <View style={styles.titleCenter}>
          <Text style={[styles.headerTopic, { color: theme.accentCrimson }]}>
            {question.topic}
          </Text>
          <View style={styles.pyqSubRow}>
            <ShieldCheck size={12.5} color={theme.accentWarm} />
            <Text style={[styles.pyqSubText, { color: theme.textSecondary }]}>
              {question.pyqTag}
            </Text>
          </View>
        </View>

        <ScaleButton
          style={[
            styles.iconButton,
            {
              backgroundColor: saved ? theme.activePillBg : theme.surface,
              borderColor: saved ? theme.activePillBg : theme.border,
            },
          ]}
          onPress={() => onToggleSave(question.id)}
          accessibilityLabel={saved ? 'Remove bookmark' : 'Save question'}
        >
          <Bookmark
            size={17}
            color={saved ? theme.activePillText : theme.textPrimary}
            fill={saved ? theme.activePillText : 'none'}
          />
        </ScaleButton>
      </View>

      <ScrollView
        nestedScrollEnabled
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Clean Open Question Lead */}
        <View style={styles.questionLead}>
          <MathText
            text={question.prompt[language]}
            color={theme.textPrimary}
            fontSize={21.5}
            lineHeight={31}
          />
        </View>

        {/* Open-Canvas Knight Mascot Companion beside Verified Answer */}
        <View style={styles.coachCompanionRow}>
          <View style={styles.mascotWrap}>
            <CharacterMascot size={82} />
          </View>

          <View style={styles.coachAnswerColumn}>
            <View style={styles.answerPillRow}>
              <View style={styles.answerDot}>
                <CheckIcon size={12.5} color="#FAF8F4" strokeWidth={3} />
              </View>
              <Text style={[styles.answerPrefix, { color: '#2E7D4F' }]}>
                Option {OPTION_LETTERS[question.correctIndex]}
              </Text>
              <Text style={[styles.answerDotSep, { color: theme.textMuted }]}>
                ·
              </Text>
              <MathText
                text={question.options[question.correctIndex]}
                color={theme.textPrimary}
                fontSize={19}
                mathMode
                bold
              />
            </View>

            <Text style={[styles.coachSubtitle, { color: theme.textSecondary }]}>
              {mode === 'topper'
                ? `Target pace ${question.topperSeconds}s · Direct shortcut`
                : `Solved cleanly step by step`}
            </Text>
          </View>
        </View>

        {/* Minimal 2-Pill Method Switch */}
        <View style={styles.switchHost}>
          <View
            style={[
              styles.switchTrack,
              {
                width: switchWidth,
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <Animated.View
              pointerEvents="none"
              style={[
                styles.switchThumb,
                {
                  width: segWidth,
                  backgroundColor: theme.activePillBg,
                  transform: [{ translateX: pillAnim }],
                },
              ]}
            />

            <TouchableOpacity
              style={[styles.switchSeg, { width: segWidth }]}
              onPress={() => setMode('topper')}
              activeOpacity={0.75}
              delayPressIn={0}
            >
              <Text
                style={[
                  styles.switchLabel,
                  {
                    color:
                      mode === 'topper'
                        ? theme.activePillText
                        : theme.textSecondary,
                  },
                ]}
              >
                Topper&apos;s Method
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.switchSeg, { width: segWidth }]}
              onPress={() => setMode('normal')}
              activeOpacity={0.75}
              delayPressIn={0}
            >
              <Text
                style={[
                  styles.switchLabel,
                  {
                    color:
                      mode === 'normal'
                        ? theme.activePillText
                        : theme.textSecondary,
                  },
                ]}
              >
                Normal Method
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Open Solution Body (zero boxes, zero divider lines) */}
        {mode === 'topper' ? (
          <View
            style={[
              styles.topperRailBlock,
              { borderLeftColor: theme.accentWarm },
            ]}
          >
            <Text style={[styles.paceEyebrow, { color: theme.accentWarm }]}>
              FAST {question.topperSeconds}S APPROACH
            </Text>

            {renderEquationBlock(question.trick, `${question.id}-trick`, 25)}

            <Text style={[styles.takeawayNote, { color: theme.textSecondary }]}>
              {question.trapNote}
            </Text>
          </View>
        ) : (
          <View style={styles.timelineWrap}>
            {question.solutionSteps.map((step, idx) => {
              const isLast = idx === question.solutionSteps.length - 1;
              return (
                <View
                  key={`${question.id}-step-${idx}`}
                  style={styles.timelineItem}
                >
                  {/* Vertical Timeline Node + Stem */}
                  <View style={styles.railCol}>
                    <View
                      style={[
                        styles.stepCircle,
                        {
                          backgroundColor: isLast ? '#2E7D4F' : theme.surface,
                          borderColor: isLast ? '#2E7D4F' : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.stepNum,
                          {
                            color: isLast ? '#FAF8F4' : theme.textPrimary,
                          },
                        ]}
                      >
                        {idx + 1}
                      </Text>
                    </View>
                    {!isLast ? (
                      <View
                        style={[
                          styles.railStem,
                          { backgroundColor: railColor },
                        ]}
                      />
                    ) : null}
                  </View>

                  {/* Open Step Derivation */}
                  <View style={styles.stepContent}>
                    <Text
                      style={[styles.stepTitle, { color: theme.textPrimary }]}
                    >
                      {step.title}
                    </Text>

                    {renderEquationBlock(
                      step.math,
                      `${question.id}-s${idx}`,
                      22
                    )}

                    <View style={styles.stepWhy}>
                      <MathText
                        text={step.note}
                        color={theme.textSecondary}
                        fontSize={14.5}
                        lineHeight={21}
                      />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCenter: {
    alignItems: 'center',
    gap: 2,
  },
  headerTopic: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    letterSpacing: 1.4,
  },
  pyqSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pyqSubText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 42,
    gap: 22,
  },
  questionLead: {
    gap: 6,
  },
  coachCompanionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  mascotWrap: {
    marginLeft: -4,
  },
  coachAnswerColumn: {
    flex: 1,
    gap: 5,
  },
  answerPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  answerDot: {
    width: 23,
    height: 23,
    borderRadius: 11.5,
    backgroundColor: '#2E7D4F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  answerPrefix: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
  },
  answerDotSep: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
  },
  coachSubtitle: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13.5,
  },
  switchHost: {
    alignItems: 'flex-start',
  },
  switchTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: 16,
    borderWidth: 1,
    position: 'relative',
  },
  switchThumb: {
    position: 'absolute',
    left: 4,
    top: 4,
    bottom: 4,
    borderRadius: 12,
  },
  switchSeg: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    zIndex: 1,
  },
  switchLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
  },
  topperRailBlock: {
    borderLeftWidth: 2.5,
    paddingLeft: 18,
    paddingVertical: 6,
    gap: 16,
  },
  paceEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    letterSpacing: 1.4,
  },
  eqLinesBlock: {
    gap: 7,
  },
  eqLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  eqOperator: {
    fontFamily: 'STIXTwoText_700Bold',
    width: 17,
    textAlign: 'center',
  },
  eqBodyWrap: {
    flex: 1,
  },
  takeawayNote: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 14.5,
    lineHeight: 22,
    marginTop: 2,
  },
  timelineWrap: {
    gap: 4,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 15,
  },
  railCol: {
    alignItems: 'center',
    width: 27,
  },
  stepCircle: {
    width: 27,
    height: 27,
    borderRadius: 13.5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
  },
  railStem: {
    width: 1.5,
    flex: 1,
    marginVertical: 4,
    borderRadius: 1,
  },
  stepContent: {
    flex: 1,
    paddingBottom: 24,
    gap: 9,
  },
  stepTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15.5,
    paddingTop: 2,
  },
  stepWhy: {
    marginTop: 2,
  },
});
