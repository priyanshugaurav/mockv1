import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  FlatList,
  Image,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import {
  BarChart2,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Flag,
  Hash,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react-native';
import { CelebrationData, DopamineBadge } from '../components/DopamineBadge';
import { CharacterMascot } from '../components/CharacterMascot';
import {
  PeerAvatarStack,
  PeerChatSheet,
} from '../components/PeerChatSheet';
import {
  ArrowLeftIcon,
  ChevronDownIcon,
  CrownIcon,
  MoonIcon,
  SunIcon,
} from '../components/icons/NavIcons';
import { LangCode, LanguageSwitcher } from '../components/LanguageSwitcher';
import { MathText } from '../components/MathText';
import { OptionTile } from '../components/OptionTile';
import {
  OverallStatsModal,
  ReportQuestionModal,
  SolvedRecord,
} from '../components/PracticeModals';
import { QuestionStatsPanel } from '../components/QuestionStatsPanel';
import { ScaleButton } from '../components/ScaleButton';
import { SolutionSheet } from '../components/SolutionSheet';
import { MathsChapter } from '../components/TopicsBottomSheet';
import { PRACTICE_QUESTIONS, PracticeQuestion } from '../data/practiceQuestions';
import { ThemePalette } from '../theme/colors';
import { hapticSuccess, hapticWarning } from '../utils/haptics';

interface ReelQuestionInstance {
  instanceKey: string;
  question: PracticeQuestion;
}

type PagerIndex = 0 | 1 | 2;

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function buildBatch(
  pool: PracticeQuestion[],
  batchNumber: number
): ReelQuestionInstance[] {
  if (pool.length === 0) return [];
  const offset = (batchNumber * 3) % pool.length;
  const rotated = [...pool.slice(offset), ...pool.slice(0, offset)];
  return rotated.map((q, idx) => ({
    instanceKey: `${q.id}-b${batchNumber}-${idx}`,
    question: q,
  }));
}

function computeSpeedPercentile(elapsedSec: number, avgSec: number): number {
  const ratio = (avgSec - elapsedSec) / Math.max(10, avgSec);
  return Math.min(97, Math.max(14, Math.round(52 + ratio * 42)));
}

const RUG_TEXTURE = require('../../assets/rug-texture.png');

const FeedAmbientGlow = React.memo(function FeedAmbientGlow({
  isDark,
}: {
  isDark: boolean;
}) {
  const bgCenter = isDark ? '#1D3128' : '#F5F9F4';
  const bgMid = isDark ? '#111D18' : '#E1EAE1';
  const bgEdge = isDark ? '#0A110E' : '#D2DDD3';
  const mistTop = isDark ? '#3FBD79' : '#1F6F4A';
  const glowId = isDark ? 'feedGlowDark' : 'feedGlowLight';
  const washId = isDark ? 'feedWashDark' : 'feedWashLight';

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <RadialGradient
            id={glowId}
            cx="50%"
            cy="36%"
            rx="80%"
            ry="58%"
            fx="50%"
            fy="36%"
          >
            <Stop offset="0%" stopColor={bgCenter} stopOpacity="1" />
            <Stop offset="56%" stopColor={bgMid} stopOpacity="1" />
            <Stop offset="100%" stopColor={bgEdge} stopOpacity="1" />
          </RadialGradient>
          <LinearGradient id={washId} x1="0%" y1="0%" x2="0%" y2="52%">
            <Stop
              offset="0%"
              stopColor={mistTop}
              stopOpacity={isDark ? '0.14' : '0.11'}
            />
            <Stop
              offset="45%"
              stopColor={mistTop}
              stopOpacity={isDark ? '0.045' : '0.035'}
            />
            <Stop offset="100%" stopColor={mistTop} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${glowId})`} />
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${washId})`} />
      </Svg>

      <Image
        source={RUG_TEXTURE}
        style={[
          StyleSheet.absoluteFill,
          styles.rugTexture,
          { opacity: isDark ? 0.13 : 0.22 },
        ]}
        resizeMode="cover"
      />
    </View>
  );
});

interface ReelSlideProps {
  item: ReelQuestionInstance;
  theme: ThemePalette;
  isFeed: boolean;
  isPeerRoom: boolean;
  language: LangCode;
  viewportHeight: number;
  bottomPad: number;
  tileWidth: number;
  tileHeight: number;
  gridGap: number;
  chosenIndex?: number;
  record?: SolvedRecord;
  isSaved: boolean;
  isFlagged: boolean;
  celebration: CelebrationData | null;
  justLanded: boolean;
  statsBtnBounce: Animated.Value;
  focusScrimAnim: Animated.Value;
  reelFocusScale: Animated.AnimatedInterpolation<number>;
  scrimColor: string;
  badgeTop: number;
  statsTargetOffset: { dx: number; dy: number };
  onBottomZoneLayout: (e: LayoutChangeEvent) => void;
  onPickOption: (item: ReelQuestionInstance, optionIdx: number) => void;
  onToggleSave: (questionId: string) => void;
  onReport: (question: PracticeQuestion) => void;
  onOpenStats: () => void;
  onOpenSolution: () => void;
  onShareQuestionId?: (questionId: string) => void;
  onCollapseStart: () => void;
  onBadgeLanded: () => void;
}

/**
 * Memoized single Reel slide so option taps re-render only the active question.
 */
const ReelSlide = React.memo(function ReelSlide({
  item,
  theme,
  isFeed,
  isPeerRoom,
  language,
  viewportHeight,
  bottomPad,
  tileWidth,
  tileHeight,
  gridGap,
  chosenIndex,
  record,
  isSaved,
  isFlagged,
  celebration,
  justLanded,
  statsBtnBounce,
  focusScrimAnim,
  reelFocusScale,
  scrimColor,
  badgeTop,
  statsTargetOffset,
  onBottomZoneLayout,
  onPickOption,
  onToggleSave,
  onReport,
  onOpenStats,
  onOpenSolution,
  onShareQuestionId,
  onCollapseStart,
  onBadgeLanded,
}: ReelSlideProps) {
  const { question, instanceKey } = item;
  const isAnswered = chosenIndex !== undefined;
  const isBadgeHere = celebration?.key === instanceKey;

  const surfaceTint = isFeed
    ? theme.isDark
      ? '#16221C'
      : '#F8FBF7'
    : theme.isDark
      ? 'rgba(255, 255, 255, 0.045)'
      : 'rgba(30, 27, 24, 0.04)';

  const mascotSize = isFeed
    ? viewportHeight < 580
      ? 68
      : 82
    : viewportHeight < 640
      ? 86
      : 104;
  const stageBottomShift = isFeed
    ? viewportHeight < 580
      ? 10
      : Math.round(viewportHeight * 0.038)
    : viewportHeight < 640
      ? 22
      : Math.round(viewportHeight * 0.085);

  const statsAccent = record
    ? record.correct
      ? theme.isDark
        ? '#4ADE80'
        : '#1C6E45'
      : theme.isDark
        ? '#E08475'
        : theme.accentCrimson
    : theme.textMuted;

  const pillBorder = isFeed
    ? theme.isDark
      ? 'rgba(82, 190, 128, 0.22)'
      : '#C2D2C3'
    : theme.border;

  return (
    <View
      style={[
        styles.reelPage,
        {
          height: viewportHeight,
          paddingBottom: bottomPad,
        },
      ]}
    >
      <Animated.View
        style={[
          styles.reelInner,
          isBadgeHere ? { transform: [{ scale: reelFocusScale }] } : undefined,
        ]}
      >
        {/* Left-Aligned Question Stage (shifted ~5% upward in upper canvas) */}
        <View
          style={[
            styles.questionStage,
            { paddingBottom: stageBottomShift },
          ]}
        >
          <View style={styles.questionHeaderStack}>
            <CharacterMascot size={mascotSize} align="left" />

            <View style={styles.leftMetaRow}>
              <View
                style={[
                  styles.credibilityPill,
                  { backgroundColor: surfaceTint, borderColor: pillBorder },
                ]}
              >
                <ShieldCheck
                  size={14}
                  color={
                    isFeed
                      ? theme.isDark
                        ? '#4ADE80'
                        : '#1C6E45'
                      : theme.accentWarm
                  }
                />
                <Text
                  style={[styles.credibilityText, { color: theme.textPrimary }]}
                  numberOfLines={1}
                >
                  {question.pyqTag}
                </Text>
              </View>

              {isPeerRoom && onShareQuestionId ? (
                <Pressable
                  onPress={() => onShareQuestionId(question.id)}
                  style={({ pressed }) => [
                    styles.shareIdPill,
                    {
                      backgroundColor: theme.isDark
                        ? 'rgba(74, 222, 128, 0.14)'
                        : 'rgba(28, 110, 69, 0.11)',
                      borderColor: theme.isDark
                        ? 'rgba(74, 222, 128, 0.30)'
                        : 'rgba(28, 110, 69, 0.25)',
                      opacity: pressed ? 0.68 : 1,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Share ${question.id} in room chat`}
                >
                  <Hash
                    size={11}
                    color={theme.isDark ? '#4ADE80' : '#1C6E45'}
                    strokeWidth={2.5}
                  />
                  <Text
                    style={[
                      styles.shareIdText,
                      { color: theme.isDark ? '#4ADE80' : '#1C6E45' },
                    ]}
                  >
                    {question.id}
                  </Text>
                </Pressable>
              ) : null}

              <View style={styles.topicPillInline}>
                <View
                  style={[
                    styles.topicDot,
                    {
                      backgroundColor: isFeed
                        ? theme.isDark
                          ? '#4ADE80'
                          : '#1C6E45'
                        : theme.accentCrimson,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.topicLabel,
                    {
                      color: isFeed
                        ? theme.isDark
                          ? '#8CE5AC'
                          : '#1C6E45'
                        : theme.accentCrimson,
                    },
                  ]}
                >
                  {question.topic}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.questionPromptWrap}>
            <MathText
              text={question.prompt[language]}
              color={theme.textPrimary}
              fontSize={isFeed ? 23.5 : 25.5}
              lineHeight={isFeed ? 33 : 36}
            />
          </View>
        </View>

        {/* Bottom-Aligned Utility Bar + Clean 2x2 Option Grid */}
        <View
          style={styles.bottomOptionsZone}
          onLayout={onBottomZoneLayout}
        >
          <View style={styles.utilityBar}>
            <View style={styles.utilityLeftGroup}>
              <Animated.View
                style={{
                  transform: [{ scale: justLanded ? statsBtnBounce : 1 }],
                }}
              >
                <ScaleButton
                  disabled={!isAnswered}
                  style={[
                    styles.utilityPill,
                    {
                      backgroundColor: isAnswered
                        ? record?.correct
                          ? theme.isDark
                            ? 'rgba(46, 125, 79, 0.2)'
                            : 'rgba(46, 125, 79, 0.12)'
                          : theme.isDark
                            ? 'rgba(168, 88, 79, 0.2)'
                            : 'rgba(148, 76, 68, 0.12)'
                        : surfaceTint,
                      borderColor: isAnswered ? statsAccent : theme.border,
                      opacity: isAnswered ? 1 : 0.42,
                    },
                  ]}
                  onPress={onOpenStats}
                  accessibilityLabel={
                    isAnswered
                      ? 'View analytics for this question'
                      : 'Stats available after selecting an answer'
                  }
                >
                  <ChevronLeft size={15} color={statsAccent} />
                  <BarChart2 size={14.5} color={statsAccent} />
                  <Text style={[styles.utilityLabel, { color: statsAccent }]}>
                    Stats
                  </Text>
                </ScaleButton>
              </Animated.View>

              <ScaleButton
                style={[
                  styles.iconUtilityBtn,
                  {
                    backgroundColor: isSaved
                      ? theme.activePillBg
                      : surfaceTint,
                    borderColor: isSaved ? theme.activePillBg : theme.border,
                  },
                ]}
                onPress={() => onToggleSave(question.id)}
                accessibilityLabel={isSaved ? 'Saved question' : 'Save question'}
              >
                <Bookmark
                  size={15}
                  color={isSaved ? theme.activePillText : theme.textSecondary}
                  fill={isSaved ? theme.activePillText : 'none'}
                />
              </ScaleButton>

              <ScaleButton
                style={[
                  styles.iconUtilityBtn,
                  {
                    backgroundColor: isFlagged
                      ? theme.isDark
                        ? 'rgba(168, 88, 79, 0.18)'
                        : 'rgba(148, 76, 68, 0.11)'
                      : surfaceTint,
                    borderColor: isFlagged ? theme.accentCrimson : theme.border,
                  },
                ]}
                onPress={() => onReport(question)}
                accessibilityLabel={isFlagged ? 'Flagged question' : 'Report question'}
              >
                <Flag
                  size={15}
                  color={isFlagged ? theme.accentCrimson : theme.textSecondary}
                  fill={isFlagged ? theme.accentCrimson : 'none'}
                />
              </ScaleButton>
            </View>

            <View style={styles.utilityRightGroup}>
              <ScaleButton
                disabled={!isAnswered}
                style={[
                  styles.utilityPill,
                  {
                    backgroundColor: surfaceTint,
                    borderColor: theme.border,
                    opacity: isAnswered ? 1 : 0.42,
                  },
                ]}
                onPress={onOpenSolution}
                accessibilityLabel={
                  isAnswered
                    ? 'Open step by step solution'
                    : 'Solution available after selecting an answer'
                }
              >
                <BookOpen
                  size={14.5}
                  color={isAnswered ? theme.accentCrimson : theme.textMuted}
                />
                <Text
                  style={[
                    styles.utilityLabel,
                    {
                      color: isAnswered ? theme.textPrimary : theme.textMuted,
                    },
                  ]}
                >
                  Solution
                </Text>
                <ChevronRight
                  size={15}
                  color={isAnswered ? theme.textSecondary : theme.textMuted}
                />
              </ScaleButton>
            </View>
          </View>

          {/* Instant 2x2 Option Grid */}
          <View style={[styles.gridWrap, { gap: gridGap }]}>
            {question.options.map((opt, idx) => (
              <OptionTile
                key={`${instanceKey}-opt-${idx}`}
                letter={OPTION_LETTERS[idx]}
                value={opt}
                width={tileWidth}
                height={tileHeight}
                theme={theme}
                isAnswered={isAnswered}
                isChosen={chosenIndex === idx}
                isCorrect={idx === question.correctIndex}
                practiceMode={isFeed}
                onPress={() => onPickOption(item, idx)}
              />
            ))}
          </View>
        </View>
      </Animated.View>

      {/* Spotlight Dim Scrim + Centered Knight Medallion */}
      {isBadgeHere && celebration ? (
        <>
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              styles.focusScrim,
              {
                backgroundColor: scrimColor,
                opacity: focusScrimAnim,
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[styles.badgeOverlayHost, { top: badgeTop }]}
          >
            <DopamineBadge
              data={celebration}
              theme={theme}
              targetOffset={statsTargetOffset}
              onCollapseStart={onCollapseStart}
              onLanded={onBadgeLanded}
            />
          </View>
        </>
      ) : null}
    </View>
  );
});

interface PracticeScreenProps {
  mode?: 'arena' | 'feed';
  theme: ThemePalette;
  isDark: boolean;
  onToggleTheme: () => void;
  language: LangCode;
  onLanguageChange: (lang: LangCode) => void;
  chapters: MathsChapter[];
  topicCount: number;
  onOpenTopics: () => void;
  liveElo: number;
  onDeltaElo: (delta: number) => void;
  onExit?: () => void;
}

/**
 * High-speed unlimited vertical Reels arena with direct touch FlatList (zero outer
 * ScrollView contention) and lazy-mounted swipe-in Stats (left) and Solution (right)
 * panels unlocked strictly after answering.
 *
 * `mode="feed"` presents a lighter, relaxed practice desk personality without
 * ELO penalty scrims so it pairs cleanly with the visible 5-tab bottom navigation.
 */
export function PracticeScreen({
  mode = 'arena',
  theme,
  isDark,
  onToggleTheme,
  language,
  onLanguageChange,
  chapters,
  topicCount,
  onOpenTopics,
  liveElo,
  onDeltaElo,
  onExit,
}: PracticeScreenProps) {
  const isFeed = mode === 'feed';
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const [viewportHeight, setViewportHeight] = useState(() =>
    Math.max(
      420,
      screenHeight - Math.max(insets.top, 10) - (isFeed ? 128 : 52)
    )
  );
  const [bottomZoneY, setBottomZoneY] = useState(() =>
    Math.round(viewportHeight * 0.44)
  );
  const [langPopoverOpen, setLangPopoverOpen] = useState(false);
  const [activeReelIndex, setActiveReelIndex] = useState(0);

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [recordsByKey, setRecordsByKey] = useState<
    Record<string, SolvedRecord>
  >({});
  const [solvedHistory, setSolvedHistory] = useState<SolvedRecord[]>([]);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, string>>({});

  const [overallStatsOpen, setOverallStatsOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<PracticeQuestion | null>(
    null
  );
  const [celebration, setCelebration] = useState<CelebrationData | null>(null);
  const [landedKey, setLandedKey] = useState<string | null>(null);
  const [deferPanelsKey, setDeferPanelsKey] = useState<string | null>(null);

  // Feed Solo vs Peer Room state
  const [feedSubMode, setFeedSubMode] = useState<'solo' | 'peers'>('solo');
  const [chatOpen, setChatOpen] = useState(false);
  const [hasUnreadChat, setHasUnreadChat] = useState(true);
  const [pendingPasteId, setPendingPasteId] = useState<string | null>(null);
  const [pinnedFromChat, setPinnedFromChat] = useState<ReelQuestionInstance[]>(
    []
  );
  const [jumpToast, setJumpToast] = useState<string | null>(null);
  const [peerModeAnim] = useState(() => new Animated.Value(0));

  const [eloBounceAnim] = useState(() => new Animated.Value(1));
  const [statsBtnBounce] = useState(() => new Animated.Value(1));
  const [focusScrimAnim] = useState(() => new Animated.Value(0));
  const [langPopoverAnim] = useState(() => new Animated.Value(0));

  const pagerRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const flatListRef = useRef<FlatList<ReelQuestionInstance>>(null);
  const jumpToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activePageRef = useRef<PagerIndex>(1);
  const pagerDidInitRef = useRef<boolean>(false);
  const lastPagerWidthRef = useRef<number>(screenWidth);
  const activeReelIndexRef = useRef<number>(0);
  const isCurrentAnsweredRef = useRef<boolean>(false);
  const questionStartMsRef = useRef<number>(0);

  useEffect(() => {
    questionStartMsRef.current = Date.now();
    return () => {
      if (jumpToastTimerRef.current) clearTimeout(jumpToastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    Animated.spring(langPopoverAnim, {
      toValue: langPopoverOpen ? 1 : 0,
      damping: 18,
      stiffness: 280,
      useNativeDriver: true,
    }).start();
  }, [langPopoverAnim, langPopoverOpen]);

  const enabledChapterIds = useMemo(() => {
    const ids = new Set<string>();
    for (const ch of chapters) {
      if (ch.subTopics.some((s) => s.selected)) {
        ids.add(ch.id);
      }
    }
    return ids;
  }, [chapters]);

  const filteredPool = useMemo(
    () => PRACTICE_QUESTIONS.filter((q) => enabledChapterIds.has(q.chapterId)),
    [enabledChapterIds]
  );

  const [batchCount, setBatchCount] = useState(2);

  const feedItems = useMemo(() => {
    const list: ReelQuestionInstance[] = [...pinnedFromChat];
    if (filteredPool.length > 0) {
      for (let b = 0; b < batchCount; b += 1) {
        list.push(...buildBatch(filteredPool, b));
      }
    }
    return list;
  }, [batchCount, filteredPool, pinnedFromChat]);

  const activeItem =
    feedItems[Math.min(activeReelIndex, Math.max(0, feedItems.length - 1))];
  const isCurrentAnswered = activeItem
    ? answers[activeItem.instanceKey] !== undefined
    : false;
  const showSidePanels = Boolean(
    activeItem &&
    isCurrentAnswered &&
    deferPanelsKey !== activeItem.instanceKey
  );

  useEffect(() => {
    isCurrentAnsweredRef.current = isCurrentAnswered;
  }, [isCurrentAnswered]);

  const handleViewportLayout = useCallback((e: LayoutChangeEvent) => {
    const measured = Math.round(e.nativeEvent.layout.height);
    if (measured > 0) {
      setViewportHeight((prev) =>
        Math.abs(prev - measured) > 4 ? measured : prev
      );
    }
  }, []);

  const handleBottomZoneLayout = useCallback((e: LayoutChangeEvent) => {
    const y = Math.round(e.nativeEvent.layout.y);
    if (y > 0) {
      setBottomZoneY((prev) => (Math.abs(prev - y) > 4 ? y : prev));
    }
  }, []);

  const bounceTopElo = useCallback(() => {
    Animated.sequence([
      Animated.spring(eloBounceAnim, {
        toValue: 1.12,
        damping: 11,
        stiffness: 320,
        useNativeDriver: true,
      }),
      Animated.spring(eloBounceAnim, {
        toValue: 1,
        damping: 14,
        stiffness: 220,
        useNativeDriver: true,
      }),
    ]).start();
  }, [eloBounceAnim]);

  const handleCollapseStart = useCallback(() => {
    Animated.timing(focusScrimAnim, {
      toValue: 0,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [focusScrimAnim]);

  const handleBadgeLanded = useCallback(() => {
    const key = celebration?.key ?? null;
    setCelebration(null);
    focusScrimAnim.setValue(0);
    if (key) {
      setLandedKey(key);
      Animated.sequence([
        Animated.spring(statsBtnBounce, {
          toValue: 1.24,
          damping: 9,
          stiffness: 340,
          useNativeDriver: true,
        }),
        Animated.spring(statsBtnBounce, {
          toValue: 1,
          damping: 14,
          stiffness: 220,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [celebration?.key, focusScrimAnim, statsBtnBounce]);

  const handlePickOption = useCallback(
    (item: ReelQuestionInstance, optionIdx: number) => {
      if (answers[item.instanceKey] !== undefined) return;
      const isRight = optionIdx === item.question.correctIndex;
      const eloDelta = isRight ? 5 : -2;
      const elapsedSec = Math.max(
        0.5,
        Math.round((Date.now() - questionStartMsRef.current) / 100) / 10
      );
      const percentileBeaten = computeSpeedPercentile(
        elapsedSec,
        item.question.avgSeconds
      );

      const record: SolvedRecord = {
        instanceKey: item.instanceKey,
        question: item.question,
        chosenIndex: optionIdx,
        correct: isRight,
        eloDelta,
        seconds: elapsedSec,
        percentileBeaten,
      };

      setAnswers((prev) => ({ ...prev, [item.instanceKey]: optionIdx }));
      setRecordsByKey((prev) => ({ ...prev, [item.instanceKey]: record }));
      setSolvedHistory((prev) => [record, ...prev]);

      if (isFeed) {
        if (isRight) hapticSuccess();
        else hapticWarning();
        bounceTopElo();
        setLandedKey(item.instanceKey);
        Animated.sequence([
          Animated.spring(statsBtnBounce, {
            toValue: 1.16,
            damping: 11,
            stiffness: 320,
            useNativeDriver: true,
          }),
          Animated.spring(statsBtnBounce, {
            toValue: 1,
            damping: 14,
            stiffness: 220,
            useNativeDriver: true,
          }),
        ]).start();
      } else {
        onDeltaElo(eloDelta);
        bounceTopElo();

        focusScrimAnim.setValue(0);
        Animated.timing(focusScrimAnim, {
          toValue: 1,
          duration: 200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();

        setCelebration({
          key: item.instanceKey,
          correct: isRight,
          eloDelta,
          seconds: elapsedSec,
          percentileBeaten,
          avgSeconds: item.question.avgSeconds,
        });
      }

      setDeferPanelsKey(item.instanceKey);
      requestAnimationFrame(() => {
        setDeferPanelsKey((prev) => (prev === item.instanceKey ? null : prev));
      });
    },
    [answers, bounceTopElo, focusScrimAnim, isFeed, onDeltaElo, statsBtnBounce]
  );

  const handleToggleSave = useCallback((questionId: string) => {
    setSavedIds((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  }, []);

  const handleSubmitReport = useCallback(
    (reason: string) => {
      if (!reportTarget) return;
      setFlaggedIds((prev) => ({ ...prev, [reportTarget.id]: reason }));
      setReportTarget(null);
    },
    [reportTarget]
  );

  const snapToPage = useCallback(
    (page: PagerIndex, animated = true) => {
      setLangPopoverOpen((prev) => (prev ? false : prev));
      activePageRef.current = page;
      pagerRef.current?.scrollTo({
        x: page * screenWidth,
        animated,
      });
    },
    [screenWidth]
  );

  const handleOpenStats = useCallback(() => {
    if (!isCurrentAnsweredRef.current) return;
    snapToPage(0, true);
  }, [snapToPage]);

  const handleOpenSolution = useCallback(() => {
    if (!isCurrentAnsweredRef.current) return;
    snapToPage(2, true);
  }, [snapToPage]);

  const closePanel = useCallback(() => {
    snapToPage(1, true);
  }, [snapToPage]);

  const handlePagerLayout = useCallback(() => {
    if (!pagerDidInitRef.current) {
      pagerDidInitRef.current = true;
      lastPagerWidthRef.current = screenWidth;
      pagerRef.current?.scrollTo({
        x: activePageRef.current * screenWidth,
        animated: false,
      });
    }
  }, [screenWidth]);

  const handlePagerContentSizeChange = useCallback(
    (contentWidth: number) => {
      if (
        (!pagerDidInitRef.current || lastPagerWidthRef.current !== screenWidth) &&
        contentWidth >= screenWidth * 2.9
      ) {
        pagerDidInitRef.current = true;
        lastPagerWidthRef.current = screenWidth;
        pagerRef.current?.scrollTo({
          x: activePageRef.current * screenWidth,
          animated: false,
        });
      }
    },
    [screenWidth]
  );

  const syncPageFromOffset = useCallback(
    (offsetX: number) => {
      if (screenWidth <= 0) return;
      const page = Math.max(
        0,
        Math.min(2, Math.round(offsetX / screenWidth))
      ) as PagerIndex;
      activePageRef.current = page;
    },
    [screenWidth]
  );

  const handlePagerScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      syncPageFromOffset(e.nativeEvent.contentOffset.x);
    },
    [syncPageFromOffset]
  );

  const handlePagerScrollEndDrag = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      if (screenWidth > 0 && Math.abs(offsetX % screenWidth) < 2) {
        syncPageFromOffset(offsetX);
      }
    },
    [screenWidth, syncPageFromOffset]
  );

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (viewportHeight <= 0 || feedItems.length === 0) return;
      const offsetY = e.nativeEvent.contentOffset.y;
      const idx = Math.max(
        0,
        Math.min(feedItems.length - 1, Math.round(offsetY / viewportHeight))
      );
      if (activeReelIndexRef.current !== idx) {
        activeReelIndexRef.current = idx;
        questionStartMsRef.current = Date.now();
        setCelebration(null);
        focusScrimAnim.setValue(0);
        if (activePageRef.current !== 1) {
          snapToPage(1, false);
        }
        setActiveReelIndex(idx);
      }
    },
    [feedItems.length, focusScrimAnim, snapToPage, viewportHeight]
  );

  const handleEndReached = useCallback(() => {
    if (filteredPool.length > 0) {
      setBatchCount((c) => c + 1);
    }
  }, [filteredPool.length]);

  const handleSelectFeedSubMode = useCallback(
    (next: 'solo' | 'peers') => {
      setFeedSubMode(next);
      Animated.timing(peerModeAnim, {
        toValue: next === 'peers' ? 1 : 0,
        duration: 130,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    },
    [peerModeAnim]
  );

  const handleOpenRoomChat = useCallback(() => {
    setLangPopoverOpen(false);
    setHasUnreadChat(false);
    setChatOpen(true);
  }, []);

  const handleShareQuestionId = useCallback((questionId: string) => {
    setLangPopoverOpen(false);
    setHasUnreadChat(false);
    setPendingPasteId(questionId);
    setChatOpen(true);
  }, []);

  const handleConsumePendingPaste = useCallback(() => {
    setPendingPasteId(null);
  }, []);

  const showJumpToast = useCallback((text: string) => {
    setJumpToast(text);
    if (jumpToastTimerRef.current) clearTimeout(jumpToastTimerRef.current);
    jumpToastTimerRef.current = setTimeout(() => {
      setJumpToast(null);
    }, 1800);
  }, []);

  const handleOpenQuestionById = useCallback(
    (questionId: string) => {
      const target = PRACTICE_QUESTIONS.find((q) => q.id === questionId);
      if (!target) return;

      if (activePageRef.current !== 1) {
        snapToPage(1, false);
      }

      const existingIdx = feedItems.findIndex(
        (it) => it.question.id === questionId
      );
      if (existingIdx >= 0) {
        activeReelIndexRef.current = existingIdx;
        questionStartMsRef.current = Date.now();
        setActiveReelIndex(existingIdx);
        flatListRef.current?.scrollToOffset({
          offset: existingIdx * viewportHeight,
          animated: true,
        });
        showJumpToast(`Opened ${questionId}`);
        return;
      }

      const pinned: ReelQuestionInstance = {
        instanceKey: `${target.id}-chat-${Date.now()}`,
        question: target,
      };
      setPinnedFromChat((prev) => [
        pinned,
        ...prev.filter((p) => p.question.id !== target.id),
      ]);
      activeReelIndexRef.current = 0;
      questionStartMsRef.current = Date.now();
      setActiveReelIndex(0);
      requestAnimationFrame(() => {
        flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
      });
      showJumpToast(`Opened ${questionId}`);
    },
    [feedItems, showJumpToast, snapToPage, viewportHeight]
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<ReelQuestionInstance> | null | undefined, index: number) => ({
      length: viewportHeight,
      offset: viewportHeight * index,
      index,
    }),
    [viewportHeight]
  );

  const badgeTop = Math.max(20, Math.round(viewportHeight * 0.42) - 112);
  const badgeCenterY = badgeTop + 112;
  const statsTargetOffset = useMemo(
    () => ({
      dx: -Math.round(screenWidth / 2 - 20 - 44),
      dy: Math.round(bottomZoneY + 17 - badgeCenterY),
    }),
    [badgeCenterY, bottomZoneY, screenWidth]
  );

  const langChevronRotate = langPopoverAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });
  const langPopoverTranslateY = langPopoverAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-8, 0],
  });
  const langPopoverScale = langPopoverAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1],
  });

  const reelFocusScale = focusScrimAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.965],
  });
  const scrimColor = theme.isDark
    ? 'rgba(9, 9, 11, 0.78)'
    : 'rgba(229, 221, 213, 0.86)';

  const gridGap = isFeed ? 10 : 11;
  const horizontalPad = 20;
  const tileWidth = Math.floor((screenWidth - horizontalPad * 2 - gridGap) / 2);
  const tileHeight = isFeed
    ? Math.round(Math.min(144, Math.max(114, viewportHeight * 0.215)))
    : Math.round(Math.min(162, Math.max(132, viewportHeight * 0.23)));
  const bottomPad = isFeed
    ? 14
    : Math.max(insets.bottom, 16) + 16 + Math.round(viewportHeight * 0.02);

  const feedDoneCount = solvedHistory.length;
  const feedCorrectCount = useMemo(
    () => solvedHistory.reduce((acc, r) => acc + (r.correct ? 1 : 0), 0),
    [solvedHistory]
  );
  const feedAccuracy =
    feedDoneCount > 0 ? Math.round((feedCorrectCount / feedDoneCount) * 100) : 0;
  const feedBgColor = theme.isDark ? '#0A110E' : '#D2DDD3';
  const feedDotColor = theme.isDark ? '#4ADE80' : '#1C6E45';
  const feedPillBg = theme.isDark ? '#16221C' : '#F8FBF7';
  const feedPillBorder = theme.isDark
    ? 'rgba(82, 190, 128, 0.22)'
    : '#B9CBBB';
  const peerSwitchThumbX = peerModeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 56],
  });
  const isPeerRoom = isFeed && feedSubMode === 'peers';
  const activePeerCount = 24;

  const renderReel = useCallback(
    ({ item }: { item: ReelQuestionInstance }) => (
      <ReelSlide
        item={item}
        theme={theme}
        isFeed={isFeed}
        isPeerRoom={isPeerRoom}
        language={language}
        viewportHeight={viewportHeight}
        bottomPad={bottomPad}
        tileWidth={tileWidth}
        tileHeight={tileHeight}
        gridGap={gridGap}
        chosenIndex={answers[item.instanceKey]}
        record={recordsByKey[item.instanceKey]}
        isSaved={Boolean(savedIds[item.question.id])}
        isFlagged={Boolean(flaggedIds[item.question.id])}
        celebration={celebration}
        justLanded={landedKey === item.instanceKey}
        statsBtnBounce={statsBtnBounce}
        focusScrimAnim={focusScrimAnim}
        reelFocusScale={reelFocusScale}
        scrimColor={scrimColor}
        badgeTop={badgeTop}
        statsTargetOffset={statsTargetOffset}
        onBottomZoneLayout={handleBottomZoneLayout}
        onPickOption={handlePickOption}
        onToggleSave={handleToggleSave}
        onReport={setReportTarget}
        onOpenStats={handleOpenStats}
        onOpenSolution={handleOpenSolution}
        onShareQuestionId={isPeerRoom ? handleShareQuestionId : undefined}
        onCollapseStart={handleCollapseStart}
        onBadgeLanded={handleBadgeLanded}
      />
    ),
    [
      answers,
      badgeTop,
      bottomPad,
      celebration,
      flaggedIds,
      focusScrimAnim,
      gridGap,
      handleBadgeLanded,
      handleBottomZoneLayout,
      handleCollapseStart,
      handleOpenSolution,
      handleOpenStats,
      handlePickOption,
      handleShareQuestionId,
      handleToggleSave,
      isFeed,
      isPeerRoom,
      landedKey,
      language,
      recordsByKey,
      reelFocusScale,
      savedIds,
      scrimColor,
      statsBtnBounce,
      statsTargetOffset,
      theme,
      tileHeight,
      tileWidth,
      viewportHeight,
    ]
  );

  return (
    <View
      style={[
        styles.root,
        isFeed && { backgroundColor: feedBgColor },
      ]}
    >
      {isFeed ? <FeedAmbientGlow isDark={theme.isDark} /> : null}
      {/* Native UI-thread horizontal pager: [Stats (0) | Question Reel (1) | Solution (2)] */}
      <ScrollView
        ref={pagerRef}
        horizontal
        pagingEnabled
        bounces={false}
        overScrollMode="never"
        directionalLockEnabled
        nestedScrollEnabled
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        scrollEnabled={isCurrentAnswered}
        contentOffset={{ x: screenWidth, y: 0 }}
        keyboardShouldPersistTaps="handled"
        onLayout={handlePagerLayout}
        onContentSizeChange={handlePagerContentSizeChange}
        onMomentumScrollEnd={handlePagerScrollEnd}
        onScrollEndDrag={handlePagerScrollEndDrag}
        style={styles.pagerScroll}
      >
        {/* Page 0: Question Analytics */}
        <View
          collapsable={false}
          renderToHardwareTextureAndroid
          style={[styles.pagerPage, { width: screenWidth }]}
        >
          {showSidePanels && activeItem ? (
            <QuestionStatsPanel
              question={activeItem.question}
              record={recordsByKey[activeItem.instanceKey]}
              liveElo={liveElo}
              solvedHistory={solvedHistory}
              theme={theme}
              width={screenWidth}
              onBackToQuestion={closePanel}
            />
          ) : null}
        </View>

        {/* Page 1: Main MCQ Vertical Reels */}
        <View
          collapsable={false}
          style={[
            styles.mcqContainer,
            {
              width: screenWidth,
              paddingTop: Math.max(insets.top, 10) + 2,
            },
          ]}
        >
          {/* Minimal Single-Row Header */}
          <View style={[styles.topHeader, isFeed && styles.feedTopHeader]}>
            <View style={styles.topUtilityRow}>
              {isFeed ? (
                <View
                  style={[
                    styles.modeSwitchTrack,
                    {
                      backgroundColor: feedPillBg,
                      borderColor: feedPillBorder,
                    },
                  ]}
                >
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.modeSwitchThumb,
                      {
                        backgroundColor: feedDotColor,
                        transform: [{ translateX: peerSwitchThumbX }],
                      },
                    ]}
                  />
                  <Pressable
                    style={styles.modeSwitchBtn}
                    onPress={() => handleSelectFeedSubMode('solo')}
                    accessibilityRole="button"
                    accessibilityState={{ selected: feedSubMode === 'solo' }}
                  >
                    <Text
                      style={[
                        styles.modeSwitchText,
                        {
                          color:
                            feedSubMode === 'solo'
                              ? theme.isDark
                                ? '#0A140E'
                                : '#FFFFFF'
                              : theme.textSecondary,
                        },
                      ]}
                    >
                      Solo
                    </Text>
                  </Pressable>
                  <Pressable
                    style={styles.modeSwitchBtn}
                    onPress={() => handleSelectFeedSubMode('peers')}
                    accessibilityRole="button"
                    accessibilityState={{ selected: feedSubMode === 'peers' }}
                  >
                    <Text
                      style={[
                        styles.modeSwitchText,
                        {
                          color:
                            feedSubMode === 'peers'
                              ? theme.isDark
                                ? '#0A140E'
                                : '#FFFFFF'
                              : theme.textSecondary,
                        },
                      ]}
                    >
                      Peers
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.topLeftGroup}>
                  <ScaleButton
                    style={[
                      styles.iconCircle,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}
                    onPress={() => onExit?.()}
                    accessibilityLabel="Back to Home"
                  >
                    <ArrowLeftIcon size={17.5} color={theme.textPrimary} />
                  </ScaleButton>

                  <Animated.View
                    style={{ transform: [{ scale: eloBounceAnim }] }}
                  >
                    <ScaleButton
                      style={[
                        styles.overallEloPill,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                        },
                      ]}
                      onPress={() => setOverallStatsOpen(true)}
                      accessibilityLabel="View overall ELO and session stats"
                    >
                      <CrownIcon size={13.5} color={theme.accentWarm} />
                      <Text
                        style={[styles.liveEloText, { color: theme.textPrimary }]}
                      >
                        {liveElo.toLocaleString('en-US')}
                      </Text>
                    </ScaleButton>
                  </Animated.View>
                </View>
              )}

              <View style={styles.topRightGroup}>
                <ScaleButton
                  style={[
                    styles.compactPill,
                    {
                      backgroundColor: langPopoverOpen
                        ? theme.activePillBg
                        : isFeed
                          ? feedPillBg
                          : theme.surface,
                      borderColor: langPopoverOpen
                        ? theme.activePillBg
                        : isFeed
                          ? feedPillBorder
                          : theme.border,
                    },
                  ]}
                  onPress={() => setLangPopoverOpen((v) => !v)}
                  accessibilityLabel="Switch language"
                >
                  <Text
                    style={[
                      styles.compactPillText,
                      {
                        color: langPopoverOpen
                          ? theme.activePillText
                          : theme.textPrimary,
                      },
                    ]}
                  >
                    {language}
                  </Text>
                  <Animated.View
                    style={{ transform: [{ rotate: langChevronRotate }] }}
                  >
                    <ChevronDownIcon
                      size={11.5}
                      color={
                        langPopoverOpen
                          ? theme.activePillText
                          : theme.textSecondary
                      }
                      strokeWidth={2.2}
                    />
                  </Animated.View>
                </ScaleButton>

                <ScaleButton
                  style={[
                    styles.compactPill,
                    {
                      backgroundColor: isFeed ? feedPillBg : theme.surface,
                      borderColor: isFeed ? feedPillBorder : theme.border,
                    },
                  ]}
                  onPress={() => {
                    setLangPopoverOpen(false);
                    onOpenTopics();
                  }}
                  accessibilityLabel="Filter Maths Topics"
                >
                  <Text
                    style={[styles.compactPillText, { color: theme.textPrimary }]}
                  >
                    {topicCount} Topics
                  </Text>
                </ScaleButton>

                <ScaleButton
                  style={[
                    styles.iconCircle,
                    {
                      backgroundColor: isFeed ? feedPillBg : theme.surface,
                      borderColor: isFeed ? feedPillBorder : theme.border,
                    },
                  ]}
                  onPress={onToggleTheme}
                  accessibilityLabel="Toggle dark and light mode"
                >
                  {isDark ? (
                    <SunIcon size={15.5} color={theme.accentWarm} />
                  ) : (
                    <MoonIcon size={15.5} color={theme.textPrimary} />
                  )}
                </ScaleButton>
              </View>
            </View>

            <Animated.View
              pointerEvents={langPopoverOpen ? 'auto' : 'none'}
              style={[
                styles.langPopoverRow,
                {
                  opacity: langPopoverAnim,
                  transform: [
                    { translateY: langPopoverTranslateY },
                    { scale: langPopoverScale },
                  ],
                },
              ]}
            >
              <LanguageSwitcher
                selectedLang={language}
                onSelectLang={(lang) => {
                  onLanguageChange(lang);
                  setLangPopoverOpen(false);
                }}
                theme={theme}
                compact
              />
            </Animated.View>

            {/* Row 2: Calm Solo Progress Line OR Live Peer Room Strip */}
            {isFeed ? (
              feedSubMode === 'peers' ? (
                <Pressable
                  onPress={handleOpenRoomChat}
                  style={({ pressed }) => [
                    styles.peerRoomStrip,
                    {
                      backgroundColor: feedPillBg,
                      borderColor: feedPillBorder,
                      opacity: pressed ? 0.82 : 1,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Open SSC CGL room chat"
                >
                  <View style={styles.peerRoomLeft}>
                    <PeerAvatarStack
                      theme={theme}
                      ringColor={feedPillBg}
                      size={24}
                    />
                    <View style={styles.peerCountCol}>
                      <View style={styles.peerLiveLine}>
                        <View
                          style={[
                            styles.feedDot,
                            { backgroundColor: feedDotColor },
                          ]}
                        />
                        <Text
                          style={[
                            styles.peerActiveText,
                            { color: theme.textPrimary },
                          ]}
                        >
                          {activePeerCount}+ active
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.roomChatBtn,
                      {
                        backgroundColor: theme.isDark
                          ? 'rgba(74, 222, 128, 0.14)'
                          : 'rgba(28, 110, 69, 0.11)',
                        borderColor: theme.isDark
                          ? 'rgba(74, 222, 128, 0.30)'
                          : 'rgba(28, 110, 69, 0.25)',
                      },
                    ]}
                  >
                    <MessageCircle
                      size={13}
                      color={feedDotColor}
                      strokeWidth={2.3}
                    />
                    <Text
                      style={[
                        styles.roomChatBtnText,
                        { color: feedDotColor },
                      ]}
                    >
                      Chat
                    </Text>
                    {hasUnreadChat ? (
                      <View
                        style={[
                          styles.chatUnreadDot,
                          { backgroundColor: feedDotColor },
                        ]}
                      />
                    ) : null}
                  </View>
                </Pressable>
              ) : (
                <View style={styles.soloSubStrip}>
                  <View style={styles.feedTitleRow}>
                    <View
                      style={[
                        styles.feedDot,
                        { backgroundColor: feedDotColor },
                      ]}
                    />
                    <Text
                      style={[
                        styles.soloModeLabel,
                        { color: theme.textSecondary },
                      ]}
                    >
                      Solo Practice
                    </Text>
                  </View>

                  <Animated.View
                    style={{ transform: [{ scale: eloBounceAnim }] }}
                  >
                    <ScaleButton
                      style={[
                        styles.feedSessionPill,
                        {
                          backgroundColor: feedPillBg,
                          borderColor: feedPillBorder,
                        },
                      ]}
                      onPress={() => setOverallStatsOpen(true)}
                      accessibilityLabel="View practice session summary"
                    >
                      <Text
                        style={[
                          styles.feedSessionText,
                          { color: feedDoneCount > 0 ? feedDotColor : theme.textSecondary },
                        ]}
                      >
                        {feedDoneCount === 0
                          ? '0 done'
                          : `${feedDoneCount} done · ${feedAccuracy}%`}
                      </Text>
                    </ScaleButton>
                  </Animated.View>
                </View>
              )
            ) : null}
          </View>

          {/* Direct-Touch Unlimited Vertical Reels Feed */}
          <View style={styles.feedContainer} onLayout={handleViewportLayout}>
            {feedItems.length === 0 ? (
              <View style={styles.emptyFilter}>
                <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                  No topics selected
                </Text>
                <Text
                  style={[styles.emptySubtitle, { color: theme.textSecondary }]}
                >
                  Enable at least one Maths chapter to resume unlimited PYQ
                  drills.
                </Text>
                <ScaleButton
                  style={[
                    styles.emptyButton,
                    { backgroundColor: theme.activePillBg },
                  ]}
                  onPress={onOpenTopics}
                >
                  <Text
                    style={[
                      styles.emptyButtonText,
                      { color: theme.activePillText },
                    ]}
                  >
                    Choose Topics
                  </Text>
                </ScaleButton>
              </View>
            ) : (
              <FlatList
                ref={flatListRef}
                data={feedItems}
                keyExtractor={(item) => item.instanceKey}
                renderItem={renderReel}
                getItemLayout={getItemLayout}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
                pagingEnabled
                decelerationRate="normal"
                bounces
                showsVerticalScrollIndicator={false}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                onEndReached={handleEndReached}
                onEndReachedThreshold={2}
                initialNumToRender={2}
                maxToRenderPerBatch={2}
                windowSize={3}
              />
            )}
          </View>
        </View>

        {/* Page 2: Two-Mode Solution */}
        <View
          collapsable={false}
          renderToHardwareTextureAndroid
          style={[styles.pagerPage, { width: screenWidth }]}
        >
          {showSidePanels && activeItem ? (
            <SolutionSheet
              question={activeItem.question}
              language={language}
              theme={theme}
              saved={Boolean(savedIds[activeItem.question.id])}
              width={screenWidth}
              onToggleSave={handleToggleSave}
              onClose={closePanel}
            />
          ) : null}
        </View>
      </ScrollView>

      <OverallStatsModal
        visible={overallStatsOpen}
        onClose={() => setOverallStatsOpen(false)}
        theme={theme}
        liveElo={liveElo}
        solvedHistory={solvedHistory}
      />

      <ReportQuestionModal
        question={reportTarget}
        onSelectReason={handleSubmitReport}
        onClose={() => setReportTarget(null)}
        theme={theme}
      />

      {isFeed ? (
        <PeerChatSheet
          visible={chatOpen}
          theme={theme}
          activeQuestionId={activeItem?.question.id ?? null}
          pendingPasteId={pendingPasteId}
          onConsumePendingPaste={handleConsumePendingPaste}
          activePeerCount={activePeerCount}
          onOpenQuestion={handleOpenQuestionById}
          onClose={() => setChatOpen(false)}
        />
      ) : null}

      {jumpToast ? (
        <View
          pointerEvents="none"
          style={[
            styles.jumpToast,
            {
              backgroundColor: theme.isDark ? '#16221C' : '#1C6E45',
              borderColor: theme.isDark
                ? 'rgba(74, 222, 128, 0.34)'
                : '#165836',
            },
          ]}
        >
          <Hash
            size={12}
            color={theme.isDark ? '#4ADE80' : '#FFFFFF'}
            strokeWidth={2.6}
          />
          <Text
            style={[
              styles.jumpToastText,
              { color: theme.isDark ? '#E9F7EF' : '#FFFFFF' },
            ]}
          >
            {jumpToast}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
  },
  rugTexture: {
    width: '100%',
    height: '100%',
  },
  pagerScroll: {
    flex: 1,
  },
  pagerPage: {
    flex: 1,
  },
  mcqContainer: {
    flex: 1,
  },
  topHeader: {
    paddingHorizontal: 14,
    paddingBottom: 6,
    zIndex: 20,
  },
  feedTopHeader: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 8,
  },
  modeSwitchTrack: {
    width: 118,
    height: 34,
    borderRadius: 999,
    borderWidth: 1,
    padding: 2,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  modeSwitchThumb: {
    position: 'absolute',
    left: 2,
    width: 56,
    height: 28,
    borderRadius: 999,
  },
  modeSwitchBtn: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  modeSwitchText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  soloSubStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    minHeight: 32,
  },
  soloModeLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
  },
  peerRoomStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  peerRoomLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  peerCountCol: {
    justifyContent: 'center',
  },
  peerLiveLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  peerActiveText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  roomChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  roomChatBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  chatUnreadDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
  },
  shareIdPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8.5,
    paddingVertical: 4.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  shareIdText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  jumpToast: {
    position: 'absolute',
    bottom: 18,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 7,
    zIndex: 800,
  },
  jumpToastText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  feedTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  feedDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  feedSessionPill: {
    paddingHorizontal: 9.5,
    paddingVertical: 4.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  feedSessionText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  topUtilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  iconCircle: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overallEloPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  liveEloText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
    letterSpacing: 0.2,
  },
  compactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  compactPillText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
  },
  langPopoverRow: {
    position: 'absolute',
    top: 44,
    right: 14,
    zIndex: 30,
  },
  feedContainer: {
    flex: 1,
  },
  reelPage: {
    paddingHorizontal: 20,
  },
  reelInner: {
    flex: 1,
    justifyContent: 'space-between',
  },
  questionStage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingHorizontal: 2,
    gap: 13,
  },
  questionHeaderStack: {
    alignItems: 'flex-start',
    gap: 6,
  },
  leftMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  credibilityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5.5,
    paddingHorizontal: 11,
    paddingVertical: 5.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  credibilityText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    letterSpacing: 0.2,
  },
  topicPillInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topicDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  topicLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    letterSpacing: 1.4,
  },
  questionPromptWrap: {
    width: '100%',
  },
  bottomOptionsZone: {
    justifyContent: 'flex-end',
  },
  utilityBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  utilityLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  utilityRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconUtilityBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  utilityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    paddingHorizontal: 11.5,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  utilityLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  focusScrim: {
    zIndex: 25,
  },
  badgeOverlayHost: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 35,
  },
  emptyFilter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 20,
  },
  emptySubtitle: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyButton: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
  },
  emptyButtonText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
  },
});
