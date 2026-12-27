import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  FlatList,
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
  SlidersHorizontal,
} from 'lucide-react-native';
import { CelebrationData, DopamineBadge } from '../components/DopamineBadge';
import { CharacterMascot } from '../components/CharacterMascot';
import { FeedCardRenderer } from '../components/feed/FeedCardRenderer';
import { getGamePalette } from '../components/feed/feedGameShared';
import {
  EloFlipTicker,
  PracticeFlipEvent,
} from '../components/feed/EloFlipTicker';
import { GameSolutionSheet } from '../components/feed/GameSolutionSheet';
import {
  PeerAvatarStack,
  PeerChatSheet,
} from '../components/PeerChatSheet';
import {
  getFeedAccentColor,
  getFeedBorderColor,
  getFeedSurfaceColor,
} from '../components/FeedBackdrop';
import {
  FeedSessionKind,
  GROUP_OTHER_PEERS,
  GROUP_ROOM_NUMBER,
} from '../components/FeedModeChooser';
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
import { MOCK_GAME_CARDS } from '../data/mockGameCards';
import { PRACTICE_QUESTIONS, PracticeQuestion } from '../data/practiceQuestions';
import { ThemePalette } from '../theme/colors';
import {
  FeedCard,
  FeedCardCompletion,
  FeedRotationMode,
  isGameCard,
  PyqMcqCard,
} from '../types/feedCards';
import { feedCardToStatsQuestion } from '../utils/feedCardAdapter';
import { buildFeedQueue } from '../utils/feedQueue';
import { hapticLight, hapticSuccess, hapticWarning } from '../utils/haptics';

interface ReelQuestionInstance {
  instanceKey: string;
  card: FeedCard;
  statsQuestion: PracticeQuestion;
}

type PagerIndex = 0 | 1 | 2;

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const ROTATION_OPTIONS: { key: FeedRotationMode; label: string }[] = [
  { key: 'mix', label: 'Mix' },
  { key: 'pyq', label: 'PYQ' },
  { key: 'drills', label: 'Drills' },
];

const LANG_OPTIONS: { key: LangCode; label: string }[] = [
  { key: 'HIN', label: 'HIN' },
  { key: 'ENG', label: 'ENG' },
  { key: 'HING', label: 'HING' },
];

const ALL_PYQ_CARDS: PyqMcqCard[] = PRACTICE_QUESTIONS.map((q) => ({
  ...q,
  type: 'PYQ_MCQ',
}));

function buildBatchFromCards(
  pool: FeedCard[],
  mode: FeedRotationMode,
  batchNumber: number
): ReelQuestionInstance[] {
  if (pool.length === 0) return [];
  const mcqs = pool.filter((c): c is PyqMcqCard => !isGameCard(c));
  const games = pool.filter(isGameCard);

  const mcqOffset = mcqs.length > 0 ? (batchNumber * 3) % mcqs.length : 0;
  const gameOffset = games.length > 0 ? (batchNumber * 2) % games.length : 0;

  const rotatedMcqs =
    mcqs.length > 0 ? [...mcqs.slice(mcqOffset), ...mcqs.slice(0, mcqOffset)] : [];
  const rotatedGames =
    games.length > 0
      ? [...games.slice(gameOffset), ...games.slice(0, gameOffset)]
      : [];

  const ordered = buildFeedQueue([...rotatedMcqs, ...rotatedGames], mode);
  return ordered.map((card, idx) => ({
    instanceKey: `${card.id}-b${batchNumber}-${idx}`,
    card,
    statsQuestion: feedCardToStatsQuestion(card),
  }));
}

function computeSpeedPercentile(elapsedSec: number, avgSec: number): number {
  const ratio = (avgSec - elapsedSec) / Math.max(10, avgSec);
  return Math.min(97, Math.max(14, Math.round(52 + ratio * 42)));
}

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
  onCompleteCard: (item: ReelQuestionInstance, result: FeedCardCompletion) => void;
  onToggleSave: (questionId: string) => void;
  onReport: (question: PracticeQuestion) => void;
  onOpenStats: () => void;
  onOpenSolution: () => void;
  onShareQuestionId?: (questionId: string) => void;
  onCollapseStart: () => void;
  onBadgeLanded: () => void;
}

/**
 * Memoized single Reel slide so interactions re-render only the active card.
 * In `FEED` mode, every card (MCQ and all 5 drills) anchors `Stats / Bookmark /
 * Flag / Solution >` cleanly at the bottom with breathing margin above & below.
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
  onCompleteCard,
  onToggleSave,
  onReport,
  onOpenStats,
  onOpenSolution,
  onShareQuestionId,
  onCollapseStart,
  onBadgeLanded,
}: ReelSlideProps) {
  const { card, statsQuestion, instanceKey } = item;
  const isGame = isGameCard(card);
  const isAnswered = isGame ? record !== undefined : chosenIndex !== undefined;
  const isBadgeHere = celebration?.key === instanceKey;

  const gamePalette = useMemo(() => getGamePalette(theme), [theme]);

  const surfaceTint = isFeed
    ? getFeedSurfaceColor(theme.isDark)
    : theme.isDark
      ? 'rgba(255, 255, 255, 0.045)'
      : 'rgba(30, 27, 24, 0.04)';

  const mascotSize = viewportHeight < 640 ? 86 : 104;
  const stageBottomShift = viewportHeight < 640 ? 22 : Math.round(viewportHeight * 0.085);

  const statsAccent = record
    ? record.correct
      ? gamePalette.emerald
      : gamePalette.error
    : theme.textMuted;

  const pillBorder = isFeed
    ? getFeedBorderColor(theme.isDark)
    : theme.border;

  const handleGameComplete = useCallback(
    (result: FeedCardCompletion) => {
      onCompleteCard(item, result);
    },
    [item, onCompleteCard]
  );

  const promptFontSize =
    !isGame && card.prompt[language].length > 90 ? 20.5 : isFeed ? 23 : 25.5;
  const promptLineHeight =
    !isGame && card.prompt[language].length > 90 ? 29 : isFeed ? 32 : 36;

  // Minimal `#id` tag (no ELO badge here so metadata stays calm and airy)
  const renderMetaIdAndElo = () =>
    isPeerRoom && onShareQuestionId ? (
      <Pressable
        onPress={() => onShareQuestionId(card.id)}
        hitSlop={8}
        style={({ pressed }) => [
          styles.metaIdTag,
          pressed && { opacity: 0.55 },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Share ${card.id} in room chat`}
      >
        <Hash size={10.5} color={theme.textMuted} strokeWidth={2.4} />
        <Text style={[styles.metaIdText, { color: theme.textMuted }]}>
          {card.id}
        </Text>
      </Pressable>
    ) : (
      <Text style={[styles.metaIdText, { color: theme.textMuted }]}>
        #{card.id}
      </Text>
    );

  const renderToolbar = (bottomDocked = false) => (
    <View
      style={[
        styles.utilityBar,
        isFeed && styles.bareUtilityBar,
        bottomDocked && [
          styles.bottomAnchoredDock,
          { borderTopColor: gamePalette.divider },
        ],
      ]}
    >
      <View
        style={[
          styles.utilityLeftGroup,
          isFeed && styles.bareUtilityLeftGroup,
        ]}
      >
        <Animated.View
          style={{
            transform: [{ scale: justLanded ? statsBtnBounce : 1 }],
          }}
        >
          <ScaleButton
            disabled={!isAnswered}
            style={[
              isFeed ? styles.bareActionBtn : styles.utilityPill,
              !isFeed && {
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
              },
              { opacity: isAnswered ? 1 : 0.38 },
            ]}
            onPress={onOpenStats}
            accessibilityLabel={
              isAnswered
                ? 'View analytics for this card'
                : 'Stats available after completing this card'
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
            isFeed ? styles.bareIconAction : styles.iconUtilityBtn,
            !isFeed && {
              backgroundColor: isSaved ? theme.activePillBg : surfaceTint,
              borderColor: isSaved ? theme.activePillBg : theme.border,
            },
          ]}
          onPress={() => onToggleSave(card.id)}
          accessibilityLabel={isSaved ? 'Saved card' : 'Save card'}
        >
          <Bookmark
            size={isFeed ? 16.5 : 15}
            color={
              isSaved
                ? isFeed
                  ? theme.accentCrimson
                  : theme.activePillText
                : theme.textSecondary
            }
            fill={
              isSaved
                ? isFeed
                  ? theme.accentCrimson
                  : theme.activePillText
                : 'none'
            }
          />
        </ScaleButton>

        <ScaleButton
          style={[
            isFeed ? styles.bareIconAction : styles.iconUtilityBtn,
            !isFeed && {
              backgroundColor: isFlagged
                ? theme.isDark
                  ? 'rgba(168, 88, 79, 0.18)'
                  : 'rgba(148, 76, 68, 0.11)'
                : surfaceTint,
              borderColor: isFlagged ? theme.accentCrimson : theme.border,
            },
          ]}
          onPress={() => onReport(statsQuestion)}
          accessibilityLabel={isFlagged ? 'Flagged card' : 'Report card'}
        >
          <Flag
            size={isFeed ? 16 : 15}
            color={isFlagged ? theme.accentCrimson : theme.textSecondary}
            fill={isFlagged ? theme.accentCrimson : 'none'}
          />
        </ScaleButton>
      </View>

      <View style={styles.utilityRightGroup}>
        <ScaleButton
          disabled={!isAnswered}
          style={[
            isFeed ? styles.bareActionBtn : styles.utilityPill,
            !isFeed && {
              backgroundColor: surfaceTint,
              borderColor: theme.border,
            },
            { opacity: isAnswered ? 1 : 0.38 },
          ]}
          onPress={onOpenSolution}
          accessibilityLabel={
            isAnswered
              ? 'Open solution'
              : 'Solution available after completing this card'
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
  );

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
        {isFeed ? (
          <>
            {/* Flex Content Stage (no jumping between MCQs and drills) */}
            <View style={styles.feedContentStage}>
              {isGame ? (
                <View style={styles.feedDrillWrap}>
                  <FeedCardRenderer
                    card={card}
                    theme={theme}
                    isCompleted={isAnswered}
                    onComplete={handleGameComplete}
                    metaTrailing={renderMetaIdAndElo()}
                  />
                </View>
              ) : (
                <View style={styles.feedMcqWrap}>
                  <View style={styles.feedMcqPromptArea}>
                    <View style={styles.feedMetaFullRow}>
                      <View style={styles.leftMetaRowInline}>
                        <Text
                          style={[
                            styles.topicLabel,
                            { color: theme.accentCrimson },
                          ]}
                          numberOfLines={1}
                        >
                          {card.topic}
                        </Text>
                        <Text style={[styles.metaSepDot, { color: theme.textMuted }]}>
                          ·
                        </Text>
                        <Text
                          style={[
                            styles.credibilityText,
                            styles.credibilityShrink,
                            { color: theme.textSecondary },
                          ]}
                          numberOfLines={1}
                        >
                          {card.pyqTag}
                        </Text>
                      </View>

                      {renderMetaIdAndElo()}
                    </View>

                    <MathText
                      text={card.prompt[language]}
                      color={theme.textPrimary}
                      fontSize={promptFontSize}
                      lineHeight={promptLineHeight}
                    />
                  </View>

                  <View
                    style={[styles.gridWrap, { gap: gridGap }]}
                    onLayout={onBottomZoneLayout}
                  >
                    {card.options.map((opt, idx) => (
                      <OptionTile
                        key={`${instanceKey}-opt-${idx}`}
                        letter={OPTION_LETTERS[idx]}
                        value={opt}
                        width={tileWidth}
                        height={tileHeight}
                        theme={theme}
                        isAnswered={isAnswered}
                        isChosen={chosenIndex === idx}
                        isCorrect={idx === card.correctIndex}
                        practiceMode
                        onPress={() => onPickOption(item, idx)}
                      />
                    ))}
                  </View>
                </View>
              )}
            </View>

            {/* Anchored Bottom Toolbar with comfortable margin up & down */}
            {renderToolbar(true)}
          </>
        ) : (
          <>
            {/* Arena Mode (unchanged): Knight + Question Stage + Utility Bar + 2x2 Options */}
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
                      {
                        backgroundColor: surfaceTint,
                        borderColor: pillBorder,
                      },
                    ]}
                  >
                    <ShieldCheck size={13.5} color={theme.accentWarm} />
                    <Text
                      style={[
                        styles.credibilityText,
                        { color: theme.textPrimary },
                      ]}
                      numberOfLines={1}
                    >
                      {statsQuestion.pyqTag}
                    </Text>
                  </View>

                  <View style={styles.topicPillInline}>
                    <View
                      style={[
                        styles.topicDot,
                        { backgroundColor: theme.accentCrimson },
                      ]}
                    />
                    <Text
                      style={[
                        styles.topicLabel,
                        { color: theme.accentCrimson },
                      ]}
                    >
                      {statsQuestion.topic}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.questionPromptWrap}>
                {!isGame ? (
                  <MathText
                    text={card.prompt[language]}
                    color={theme.textPrimary}
                    fontSize={25.5}
                    lineHeight={36}
                  />
                ) : null}
              </View>
            </View>

            <View
              style={styles.bottomOptionsZone}
              onLayout={onBottomZoneLayout}
            >
              {renderToolbar(false)}

              {!isGame ? (
                <View style={[styles.gridWrap, { gap: gridGap }]}>
                  {card.options.map((opt, idx) => (
                    <OptionTile
                      key={`${instanceKey}-opt-${idx}`}
                      letter={OPTION_LETTERS[idx]}
                      value={opt}
                      width={tileWidth}
                      height={tileHeight}
                      theme={theme}
                      isAnswered={isAnswered}
                      isChosen={chosenIndex === idx}
                      isCorrect={idx === card.correctIndex}
                      practiceMode={false}
                      onPress={() => onPickOption(item, idx)}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          </>
        )}
      </Animated.View>

      {/* Spotlight Dim Scrim + Centered Knight Medallion (Arena only) */}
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
  feedSessionKind?: FeedSessionKind;
  roomNumber?: number;
  otherPeerCount?: number;
  onBackToFeedChooser?: () => void;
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
 * `mode="feed"` runs in either Solo Practice or Group Study Room mode matching
 * Home's dark obsidian/parchment rug aesthetic with a subtle emerald gradient.
 */
export function PracticeScreen({
  mode = 'arena',
  feedSessionKind = 'solo',
  roomNumber = GROUP_ROOM_NUMBER,
  otherPeerCount = GROUP_OTHER_PEERS,
  onBackToFeedChooser,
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
      screenHeight - Math.max(insets.top, 10) - (isFeed ? 124 : 52)
    )
  );
  const [bottomZoneY, setBottomZoneY] = useState(() =>
    Math.round(viewportHeight * 0.44)
  );
  const [feedHeaderHeight, setFeedHeaderHeight] = useState(() =>
    isFeed ? (feedSessionKind === 'group' ? 110 : 44) : 52
  );
  const [langPopoverOpen, setLangPopoverOpen] = useState(false);
  const [toolboxOpen, setToolboxOpen] = useState(false);
  const [activeReelIndex, setActiveReelIndex] = useState(0);
  const [rotationMode, setRotationMode] = useState<FeedRotationMode>('mix');
  const [streakCount, setStreakCount] = useState(0);
  const [eloFlipEvent, setEloFlipEvent] = useState<PracticeFlipEvent | null>(null);
  const flipSeqRef = useRef(0);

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

  // Feed Group Room state
  const [chatOpen, setChatOpen] = useState(false);
  const [hasUnreadChat, setHasUnreadChat] = useState(true);
  const [pendingPasteId, setPendingPasteId] = useState<string | null>(null);
  const [pinnedFromChat, setPinnedFromChat] = useState<ReelQuestionInstance[]>(
    []
  );
  const [jumpToast, setJumpToast] = useState<string | null>(null);

  const [eloBounceAnim] = useState(() => new Animated.Value(1));
  const [statsBtnBounce] = useState(() => new Animated.Value(1));
  const [focusScrimAnim] = useState(() => new Animated.Value(0));
  const [langPopoverAnim] = useState(() => new Animated.Value(0));

  const pagerRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const flatListRef = useRef<FlatList<ReelQuestionInstance>>(null);
  const jumpToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feedRevealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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
      if (feedRevealTimerRef.current) clearTimeout(feedRevealTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const isOpen = isFeed ? toolboxOpen : langPopoverOpen;
    Animated.timing(langPopoverAnim, {
      toValue: isOpen ? 1 : 0,
      duration: isOpen ? 135 : 90,
      easing: isOpen ? Easing.bezier(0.22, 1, 0.36, 1) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [isFeed, langPopoverAnim, langPopoverOpen, toolboxOpen]);

  const enabledChapterIds = useMemo(() => {
    const ids = new Set<string>();
    for (const ch of chapters) {
      if (ch.subTopics.some((s) => s.selected)) {
        ids.add(ch.id);
      }
    }
    return ids;
  }, [chapters]);

  const filteredMcqPool = useMemo(
    () => ALL_PYQ_CARDS.filter((q) => enabledChapterIds.has(q.chapterId)),
    [enabledChapterIds]
  );

  const filteredGamePool = useMemo(
    () =>
      MOCK_GAME_CARDS.filter(
        (g) => !g.chapterId || enabledChapterIds.has(g.chapterId)
      ),
    [enabledChapterIds]
  );

  const [batchCount, setBatchCount] = useState(2);

  const feedItems = useMemo(() => {
    const list: ReelQuestionInstance[] = [...pinnedFromChat];
    if (!isFeed) {
      if (filteredMcqPool.length > 0) {
        for (let b = 0; b < batchCount; b += 1) {
          list.push(...buildBatchFromCards(filteredMcqPool, 'pyq', b));
        }
      }
      return list;
    }

    const combinedPool: FeedCard[] = [...filteredMcqPool, ...filteredGamePool];
    const hasUsable =
      rotationMode === 'pyq'
        ? filteredMcqPool.length > 0
        : rotationMode === 'drills'
          ? filteredGamePool.length > 0
          : combinedPool.length > 0;

    if (hasUsable) {
      for (let b = 0; b < batchCount; b += 1) {
        list.push(...buildBatchFromCards(combinedPool, rotationMode, b));
      }
    }
    return list;
  }, [
    batchCount,
    filteredGamePool,
    filteredMcqPool,
    isFeed,
    pinnedFromChat,
    rotationMode,
  ]);

  const activeItem =
    feedItems[Math.min(activeReelIndex, Math.max(0, feedItems.length - 1))];
  const isCurrentAnswered = activeItem
    ? isGameCard(activeItem.card)
      ? recordsByKey[activeItem.instanceKey] !== undefined
      : answers[activeItem.instanceKey] !== undefined
    : false;
  // Defer mounting offscreen SVG Stats & Solution pages during Arena Knight crest or Feed flip
  const isCelebratingActive = Boolean(
    activeItem && celebration?.key === activeItem.instanceKey
  );
  const showSidePanels = Boolean(
    activeItem &&
    isCurrentAnswered &&
    !isCelebratingActive &&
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

  const handleTopHeaderLayout = useCallback((e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    if (h > 0) {
      setFeedHeaderHeight((prev) => (Math.abs(prev - h) > 2 ? h : prev));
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
      Animated.timing(eloBounceAnim, {
        toValue: 1.1,
        duration: 75,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(eloBounceAnim, {
        toValue: 1,
        duration: 95,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [eloBounceAnim]);

  const handleCollapseStart = useCallback(() => {
    Animated.timing(focusScrimAnim, {
      toValue: 0,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [focusScrimAnim]);

  const handleFlipFinished = useCallback(() => {
    setEloFlipEvent(null);
  }, []);

  const handleBadgeLanded = useCallback(() => {
    const key = celebration?.key ?? null;
    setCelebration(null);
    focusScrimAnim.setValue(0);
    if (key) {
      setDeferPanelsKey((prev) => (prev === key ? null : prev));
      setLandedKey(key);
      Animated.sequence([
        Animated.timing(statsBtnBounce, {
          toValue: 1.16,
          duration: 80,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(statsBtnBounce, {
          toValue: 1,
          duration: 100,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [celebration?.key, focusScrimAnim, statsBtnBounce]);

  const recordCompletion = useCallback(
    (
      item: ReelQuestionInstance,
      isRight: boolean,
      elapsedSec: number,
      chosenIdx: number,
      triggerHaptic: boolean
    ) => {
      const eloDelta = isFeed ? 0 : isRight ? 5 : -2;
      const percentileBeaten = computeSpeedPercentile(
        elapsedSec,
        item.statsQuestion.avgSeconds
      );

      const record: SolvedRecord = {
        instanceKey: item.instanceKey,
        question: item.statsQuestion,
        chosenIndex: chosenIdx,
        correct: isRight,
        eloDelta,
        seconds: elapsedSec,
        percentileBeaten,
      };

      setRecordsByKey((prev) => ({ ...prev, [item.instanceKey]: record }));
      const nextStreak = isRight ? streakCount + 1 : 0;
      setStreakCount(nextStreak);

      if (isFeed) {
        if (triggerHaptic) {
          if (isRight) hapticSuccess();
          else hapticWarning();
        }

        // Keep heavy offscreen Stats/Solution SVGs unmounted during the flip
        setDeferPanelsKey(item.instanceKey);

        // Practice Feed tracks solved count & streak only (NO ELO rating!)
        if (feedRevealTimerRef.current) clearTimeout(feedRevealTimerRef.current);
        flipSeqRef.current += 1;
        const nextId = flipSeqRef.current;
        const prevDone = solvedHistory.length;
        const nextDone = prevDone + 1;
        feedRevealTimerRef.current = setTimeout(() => {
          feedRevealTimerRef.current = null;
          setSolvedHistory((prev) => [record, ...prev]);
          setEloFlipEvent({
            id: nextId,
            prevDone,
            nextDone,
            correct: isRight,
            streak: nextStreak,
          });
          // Mount offscreen Stats/Solution smoothly after the shimmer + flip roll finish
          setTimeout(() => {
            setDeferPanelsKey((prev) => (prev === item.instanceKey ? null : prev));
          }, 380);
        }, 45);
      } else {
        setSolvedHistory((prev) => [record, ...prev]);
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
          avgSeconds: item.statsQuestion.avgSeconds,
        });

        setDeferPanelsKey(item.instanceKey);
        requestAnimationFrame(() => {
          setDeferPanelsKey((prev) => (prev === item.instanceKey ? null : prev));
        });
      }
    },
    [bounceTopElo, focusScrimAnim, isFeed, onDeltaElo, solvedHistory.length, streakCount]
  );

  const handlePickOption = useCallback(
    (item: ReelQuestionInstance, optionIdx: number) => {
      if (isGameCard(item.card) || answers[item.instanceKey] !== undefined) {
        return;
      }
      const isRight = optionIdx === item.card.correctIndex;
      const elapsedSec = Math.max(
        0.5,
        Math.round((Date.now() - questionStartMsRef.current) / 100) / 10
      );

      setAnswers((prev) => ({ ...prev, [item.instanceKey]: optionIdx }));
      recordCompletion(item, isRight, elapsedSec, optionIdx, true);
    },
    [answers, recordCompletion]
  );

  const handleCompleteCard = useCallback(
    (item: ReelQuestionInstance, result: FeedCardCompletion) => {
      if (recordsByKey[item.instanceKey] !== undefined) return;
      const elapsedSec = Math.max(
        0.5,
        Math.round(result.elapsedMs / 100) / 10
      );
      recordCompletion(
        item,
        result.isCorrect,
        elapsedSec,
        result.isCorrect ? 0 : 1,
        false
      );
    },
    [recordCompletion, recordsByKey]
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
      setToolboxOpen((prev) => (prev ? false : prev));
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
    setDeferPanelsKey(null);
    setEloFlipEvent(null);
    snapToPage(0, true);
  }, [snapToPage]);

  const handleOpenSolution = useCallback(() => {
    if (!isCurrentAnsweredRef.current) return;
    setDeferPanelsKey(null);
    setEloFlipEvent(null);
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

  const commitActiveReelFromOffset = useCallback(
    (offsetY: number) => {
      if (viewportHeight <= 0 || feedItems.length === 0) return;
      const idx = Math.max(
        0,
        Math.min(feedItems.length - 1, Math.round(offsetY / viewportHeight))
      );
      if (activeReelIndexRef.current !== idx) {
        activeReelIndexRef.current = idx;
        questionStartMsRef.current = Date.now();
        if (feedRevealTimerRef.current) {
          clearTimeout(feedRevealTimerRef.current);
          feedRevealTimerRef.current = null;
        }
        setDeferPanelsKey(null);
        setCelebration(null);
        setEloFlipEvent(null);
        focusScrimAnim.setValue(0);
        if (activePageRef.current !== 1) {
          snapToPage(1, false);
        }
        setActiveReelIndex(idx);
      }
    },
    [feedItems.length, focusScrimAnim, snapToPage, viewportHeight]
  );

  // Silent during active fling (zero React re-renders mid-swipe!)
  const handleReelMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      commitActiveReelFromOffset(e.nativeEvent.contentOffset.y);
    },
    [commitActiveReelFromOffset]
  );

  const handleReelScrollEndDrag = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const velY = Math.abs(e.nativeEvent.velocity?.y ?? 0);
      if (velY < 0.08) {
        commitActiveReelFromOffset(e.nativeEvent.contentOffset.y);
      }
    },
    [commitActiveReelFromOffset]
  );

  const handleChangeRotationMode = useCallback(
    (nextMode: FeedRotationMode) => {
      if (nextMode === rotationMode) return;
      if (feedRevealTimerRef.current) {
        clearTimeout(feedRevealTimerRef.current);
        feedRevealTimerRef.current = null;
      }
      setEloFlipEvent(null);
      setDeferPanelsKey(null);
      if (activePageRef.current !== 1) {
        snapToPage(1, false);
      }
      setRotationMode(nextMode);
      setBatchCount(2);
      setPinnedFromChat([]);
      activeReelIndexRef.current = 0;
      questionStartMsRef.current = Date.now();
      setActiveReelIndex(0);
      requestAnimationFrame(() => {
        flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
      });
    },
    [rotationMode, snapToPage]
  );

  const handleEndReached = useCallback(() => {
    if (
      filteredMcqPool.length > 0 ||
      (isFeed && filteredGamePool.length > 0)
    ) {
      setBatchCount((c) => c + 1);
    }
  }, [filteredGamePool.length, filteredMcqPool.length, isFeed]);

  const handleOpenRoomChat = useCallback(() => {
    setLangPopoverOpen(false);
    setToolboxOpen(false);
    setHasUnreadChat(false);
    setChatOpen(true);
  }, []);

  const handleShareQuestionId = useCallback((questionId: string) => {
    setLangPopoverOpen(false);
    setToolboxOpen(false);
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
      const pyqTarget = ALL_PYQ_CARDS.find((q) => q.id === questionId);
      const gameTarget = !pyqTarget
        ? MOCK_GAME_CARDS.find((g) => g.id === questionId)
        : undefined;
      const targetCard: FeedCard | undefined = pyqTarget ?? gameTarget;
      if (!targetCard) return;

      if (activePageRef.current !== 1) {
        snapToPage(1, false);
      }

      const existingIdx = feedItems.findIndex(
        (it) => it.card.id === questionId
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
        instanceKey: `${targetCard.id}-chat-${Date.now()}`,
        card: targetCard,
        statsQuestion: feedCardToStatsQuestion(targetCard),
      };
      setPinnedFromChat((prev) => [
        pinned,
        ...prev.filter((p) => p.card.id !== targetCard.id),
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

  const badgeTop = Math.max(20, Math.round(viewportHeight * 0.41) - 96);
  const badgeCenterY = badgeTop + 94;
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
    outputRange: [-6, 0],
  });
  const langPopoverScale = langPopoverAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.91, 1],
  });
  const reelFocusScale = focusScrimAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.968],
  });
  const scrimColor = theme.isDark
    ? 'rgba(7, 7, 10, 0.84)'
    : 'rgba(232, 224, 214, 0.88)';

  const gridGap = isFeed ? 10 : 11;
  const horizontalPad = 20;
  const tileWidth = Math.floor((screenWidth - horizontalPad * 2 - gridGap) / 2);
  const tileHeight = isFeed
    ? Math.round(Math.min(144, Math.max(106, viewportHeight * 0.22)))
    : Math.round(Math.min(162, Math.max(132, viewportHeight * 0.23)));
  const bottomPad = isFeed
    ? 16
    : Math.max(insets.bottom, 16) + 16 + Math.round(viewportHeight * 0.02);

  const feedDotColor = getFeedAccentColor(theme.isDark);
  const isPeerRoom = isFeed && feedSessionKind === 'group';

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
        isSaved={Boolean(savedIds[item.card.id])}
        isFlagged={Boolean(flaggedIds[item.card.id])}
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
        onCompleteCard={handleCompleteCard}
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
      handleCompleteCard,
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
        !isFeed && { backgroundColor: 'transparent' },
      ]}
    >
      {/* Single shared Home atmospheric background sits behind FeedScreen; zero duplicate SVG/Image */}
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
          style={[styles.pagerPage, { width: screenWidth }]}
        >
          {showSidePanels && activeItem ? (
            <QuestionStatsPanel
              question={activeItem.statsQuestion}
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
          {isFeed && toolboxOpen ? (
            <Pressable
              style={[
                StyleSheet.absoluteFill,
                styles.toolboxDismissBackdrop,
                {
                  backgroundColor: theme.isDark
                    ? 'rgba(0, 0, 0, 0.24)'
                    : 'rgba(30, 27, 24, 0.08)',
                },
              ]}
              onPress={() => setToolboxOpen(false)}
            />
          ) : null}

          {/* Header: Top bar (Exit + Room ID | eye-catching Topics + Toolbox) + Group chat card */}
          <View
            style={[styles.topHeader, isFeed && styles.feedTopHeader]}
            onLayout={isFeed ? handleTopHeaderLayout : undefined}
          >
            <View
              style={[
                styles.topUtilityRow,
                isFeed && styles.feedTopUtilityRow,
              ]}
            >
              {isFeed ? (
                <View style={styles.topLeftBare}>
                  {isPeerRoom ? (
                    <>
                      <ScaleButton
                        style={styles.bareExitBtn}
                        onPress={() => onBackToFeedChooser?.()}
                        accessibilityLabel="Exit room"
                      >
                        <ArrowLeftIcon
                          size={16.5}
                          color={theme.textSecondary}
                          strokeWidth={2.2}
                        />
                        <Text
                          style={[
                            styles.bareExitText,
                            { color: theme.textSecondary },
                          ]}
                        >
                          Exit
                        </Text>
                      </ScaleButton>

                      <Text
                        style={[
                          styles.topRoomSep,
                          { color: theme.textMuted },
                        ]}
                      >
                        ·
                      </Text>

                      <Text
                        style={[
                          styles.topRoomIdText,
                          { color: theme.textPrimary },
                        ]}
                      >
                        Room #{roomNumber}
                      </Text>
                    </>
                  ) : (
                    <>
                      <ScaleButton
                        style={styles.bareBackBtn}
                        onPress={() => onBackToFeedChooser?.()}
                        accessibilityLabel="Back to Solo and Group choices"
                      >
                        <ArrowLeftIcon size={19} color={theme.textPrimary} />
                      </ScaleButton>

                      <Text
                        style={[
                          styles.feedModeTitle,
                          { color: theme.textPrimary },
                        ]}
                      >
                        Solo
                      </Text>
                    </>
                  )}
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

              <View
                style={[
                  styles.topRightGroup,
                  isFeed && styles.topRightBare,
                ]}
              >
                {isFeed ? (
                  <>
                    {/* Minimal Elevated Chapter Selector Chip */}
                    <ScaleButton
                      style={[
                        styles.heroTopicsBtn,
                        {
                          backgroundColor: theme.isDark ? '#18181D' : '#FAF8F4',
                          borderColor: theme.isDark ? '#2D2C35' : '#D9D1C7',
                        },
                      ]}
                      onPress={() => {
                        setToolboxOpen(false);
                        onOpenTopics();
                      }}
                      accessibilityLabel="Select Maths chapters"
                    >
                      <View
                        style={[
                          styles.topicsAccentDot,
                          { backgroundColor: theme.accentCrimson },
                        ]}
                      />
                      <Text
                        style={[
                          styles.heroTopicsText,
                          { color: theme.textPrimary },
                        ]}
                      >
                        {topicCount} Topics
                      </Text>
                      <ChevronDownIcon
                        size={11}
                        color={theme.textMuted}
                        strokeWidth={2.4}
                      />
                    </ScaleButton>

                    {/* Matching Rounded-Square Toolbox Button */}
                    <ScaleButton
                      style={[
                        styles.toolboxCircle,
                        {
                          backgroundColor: toolboxOpen
                            ? theme.accentCrimson
                            : theme.isDark
                              ? '#18181D'
                              : '#FAF8F4',
                          borderColor: toolboxOpen
                            ? theme.accentCrimson
                            : theme.isDark
                              ? '#2D2C35'
                              : '#D9D1C7',
                        },
                      ]}
                      onPress={() => setToolboxOpen((v) => !v)}
                      accessibilityLabel="Open feed mode and language toolbox"
                    >
                      <SlidersHorizontal
                        size={15.5}
                        color={toolboxOpen ? '#FAF8F4' : theme.textPrimary}
                        strokeWidth={2.2}
                      />
                    </ScaleButton>
                  </>
                ) : (
                  <>
                    <ScaleButton
                      style={[
                        styles.compactPill,
                        {
                          backgroundColor: langPopoverOpen
                            ? theme.activePillBg
                            : theme.surface,
                          borderColor: langPopoverOpen
                            ? theme.activePillBg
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
                              : theme.textSecondary,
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
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                        },
                      ]}
                      onPress={() => {
                        setLangPopoverOpen(false);
                        onOpenTopics();
                      }}
                      accessibilityLabel="Filter Maths Topics"
                    >
                      <Text
                        style={[
                          styles.compactPillText,
                          { color: theme.textPrimary },
                        ]}
                      >
                        {topicCount} Topics
                      </Text>
                    </ScaleButton>

                    <ScaleButton
                      style={[
                        styles.iconCircle,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                        },
                      ]}
                      onPress={onToggleTheme}
                      accessibilityLabel="Toggle dark and light mode"
                    >
                      {isDark ? (
                        <SunIcon size={16.5} color={theme.accentWarm} />
                      ) : (
                        <MoonIcon size={16} color={theme.textPrimary} />
                      )}
                    </ScaleButton>
                  </>
                )}
              </View>
            </View>

            {/* Popover: Toolbox in FEED (Mix/PYQ/Drills + Language) or LanguageSwitcher in Arena */}
            {isFeed ? (
              <Animated.View
                pointerEvents={toolboxOpen ? 'auto' : 'none'}
                style={[
                  styles.toolboxPopover,
                  {
                    backgroundColor: theme.isDark ? '#16161B' : '#FAF8F4',
                    borderColor: theme.isDark ? '#2B2932' : '#D9D1C7',
                    opacity: langPopoverAnim,
                    transform: [
                      { translateY: langPopoverTranslateY },
                      { scale: langPopoverScale },
                    ],
                  },
                ]}
              >
                <View style={styles.toolboxSection}>
                  <Text style={[styles.toolboxEyebrow, { color: theme.textMuted }]}>
                    FEED MODE
                  </Text>
                  <View
                    style={[
                      styles.toolboxSegmentRow,
                      {
                        backgroundColor: theme.isDark
                          ? 'rgba(255, 255, 255, 0.045)'
                          : 'rgba(30, 27, 24, 0.05)',
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    {ROTATION_OPTIONS.map((opt) => {
                      const active = rotationMode === opt.key;
                      return (
                        <Pressable
                          key={opt.key}
                          onPress={() => {
                            hapticLight();
                            handleChangeRotationMode(opt.key);
                            setToolboxOpen(false);
                          }}
                          style={({ pressed }) => [
                            styles.toolboxSegmentBtn,
                            active && { backgroundColor: theme.accentCrimson },
                            pressed && !active && { opacity: 0.7 },
                          ]}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: active }}
                        >
                          <Text
                            style={[
                              styles.toolboxSegmentLabel,
                              {
                                color: active ? '#FAF8F4' : theme.textSecondary,
                              },
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View
                  style={[
                    styles.toolboxDivider,
                    {
                      backgroundColor: theme.isDark
                        ? 'rgba(255, 255, 255, 0.08)'
                        : 'rgba(30, 27, 24, 0.08)',
                    },
                  ]}
                />

                <View style={styles.toolboxSection}>
                  <Text style={[styles.toolboxEyebrow, { color: theme.textMuted }]}>
                    LANGUAGE
                  </Text>
                  <View
                    style={[
                      styles.toolboxSegmentRow,
                      {
                        backgroundColor: theme.isDark
                          ? 'rgba(255, 255, 255, 0.045)'
                          : 'rgba(30, 27, 24, 0.05)',
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    {LANG_OPTIONS.map((opt) => {
                      const active = language === opt.key;
                      return (
                        <Pressable
                          key={opt.key}
                          onPress={() => {
                            hapticLight();
                            onLanguageChange(opt.key);
                            setToolboxOpen(false);
                          }}
                          style={({ pressed }) => [
                            styles.toolboxSegmentBtn,
                            active && { backgroundColor: theme.accentCrimson },
                            pressed && !active && { opacity: 0.7 },
                          ]}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: active }}
                        >
                          <Text
                            style={[
                              styles.toolboxSegmentLabel,
                              {
                                color: active ? '#FAF8F4' : theme.textSecondary,
                              },
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </Animated.View>
            ) : (
              <Animated.View
                pointerEvents={langPopoverOpen ? 'auto' : 'none'}
                style={[
                  styles.langPopoverRow,
                  styles.langPopoverRowArena,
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
            )}

            {/* Group Study Room Chat Card (Solo stays 1 ultra-minimal row) */}
            {isPeerRoom ? (
              <Pressable
                onPress={handleOpenRoomChat}
                style={({ pressed }) => [
                  styles.groupRoomCard,
                  {
                    backgroundColor: theme.isDark ? '#151519' : '#FAF8F4',
                    borderColor: theme.isDark ? '#27272E' : '#DBD3C8',
                    borderTopColor: theme.isDark ? '#363640' : '#FFFFFF',
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Open Room ${roomNumber} chat, ${otherPeerCount} studying`}
              >
                <PeerAvatarStack
                  theme={theme}
                  ringColor={theme.isDark ? '#151519' : '#FAF8F4'}
                  size={29}
                />

                <View style={styles.groupCardTextCol}>
                  <View style={styles.peerLiveLine}>
                    <View
                      style={[
                        styles.livePeerDot,
                        { backgroundColor: feedDotColor },
                      ]}
                    />
                    <Text
                      style={[
                        styles.groupCardHeadline,
                        { color: theme.textPrimary },
                      ]}
                      numberOfLines={1}
                    >
                      {otherPeerCount} studying now
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.groupCardSubline,
                      { color: theme.isDark ? '#928F89' : '#6A655E' },
                    ]}
                    numberOfLines={1}
                  >
                    Aarav, Meera & {otherPeerCount - 2} more · tap to chat
                  </Text>
                </View>

                <View
                  style={[
                    styles.chatIconWell,
                    {
                      backgroundColor: theme.isDark
                        ? 'rgba(255, 255, 255, 0.055)'
                        : 'rgba(30, 27, 24, 0.05)',
                      borderColor: theme.isDark
                        ? 'rgba(255, 255, 255, 0.09)'
                        : 'rgba(30, 27, 24, 0.09)',
                    },
                  ]}
                >
                  <MessageCircle
                    size={17}
                    color={theme.textPrimary}
                    strokeWidth={2}
                  />
                  {hasUnreadChat ? (
                    <View
                      style={[
                        styles.chatIconUnreadDot,
                        {
                          backgroundColor: feedDotColor,
                          borderColor: theme.isDark ? '#1F1F25' : '#EFECE6',
                        },
                      ]}
                    />
                  ) : null}
                </View>
              </Pressable>
            ) : null}
          </View>

          {/* Direct-Touch Unlimited Vertical Reels Feed */}
          <View style={styles.feedContainer} onLayout={handleViewportLayout}>
            {feedItems.length === 0 ? (
              <View style={styles.emptyFilter}>
                <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                  {rotationMode === 'drills' && filteredGamePool.length === 0
                    ? 'No drills in selected topics'
                    : 'No topics selected'}
                </Text>
                <Text
                  style={[styles.emptySubtitle, { color: theme.textSecondary }]}
                >
                  {rotationMode === 'drills' && filteredGamePool.length === 0
                    ? 'Enable Percentage, Trigonometry, CI & SI, Discount, Speed, or Number System — or switch back to Mix.'
                    : 'Enable at least one Maths chapter to resume unlimited PYQ drills.'}
                </Text>
                <ScaleButton
                  style={[
                    styles.emptyButton,
                    { backgroundColor: theme.activePillBg },
                  ]}
                  onPress={
                    rotationMode === 'drills' && filteredMcqPool.length > 0
                      ? () => handleChangeRotationMode('mix')
                      : onOpenTopics
                  }
                >
                  <Text
                    style={[
                      styles.emptyButtonText,
                      { color: theme.activePillText },
                    ]}
                  >
                    {rotationMode === 'drills' && filteredMcqPool.length > 0
                      ? 'Switch to Mix'
                      : 'Choose Topics'}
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
                onMomentumScrollEnd={handleReelMomentumEnd}
                onScrollEndDrag={handleReelScrollEndDrag}
                onEndReached={handleEndReached}
                onEndReachedThreshold={2}
                initialNumToRender={2}
                maxToRenderPerBatch={2}
                windowSize={3}
              />
            )}
          </View>

          {/* Minimal Done pill slides cleanly out from under the chat card edge */}
          {isFeed ? (
            <EloFlipTicker
              event={eloFlipEvent}
              theme={theme}
              anchorTop={Math.max(insets.top, 10) + 2 + feedHeaderHeight - 2}
              onFinished={handleFlipFinished}
            />
          ) : null}
        </View>

        {/* Page 2: Two-Mode Solution (Shortcut | Visual for drills, Topper | Normal for MCQs) */}
        <View
          collapsable={false}
          style={[styles.pagerPage, { width: screenWidth }]}
        >
          {showSidePanels && activeItem ? (
            isGameCard(activeItem.card) ? (
              <GameSolutionSheet
                card={activeItem.card}
                theme={theme}
                saved={Boolean(savedIds[activeItem.card.id])}
                width={screenWidth}
                onToggleSave={handleToggleSave}
                onClose={closePanel}
              />
            ) : (
              <SolutionSheet
                question={activeItem.card}
                language={language}
                theme={theme}
                saved={Boolean(savedIds[activeItem.card.id])}
                width={screenWidth}
                onToggleSave={handleToggleSave}
                onClose={closePanel}
              />
            )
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

      {isPeerRoom ? (
        <PeerChatSheet
          visible={chatOpen}
          theme={theme}
          activeQuestionId={activeItem?.card.id ?? null}
          pendingPasteId={pendingPasteId}
          onConsumePendingPaste={handleConsumePendingPaste}
          roomNumber={roomNumber}
          otherPeerCount={otherPeerCount}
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
              backgroundColor: theme.isDark ? '#17171B' : '#1E1B18',
              borderColor: theme.isDark ? '#2B2932' : '#2E2A26',
            },
          ]}
        >
          <Hash
            size={12}
            color={getFeedAccentColor(true)}
            strokeWidth={2.6}
          />
          <Text
            style={[
              styles.jumpToastText,
              { color: '#F5F4F2' },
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
    paddingHorizontal: 20,
    paddingBottom: 6,
    gap: 8,
  },
  heroTopicsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 36,
    paddingHorizontal: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  topicsAccentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  heroTopicsText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    letterSpacing: -0.1,
    fontVariant: ['tabular-nums'],
  },
  toolboxCircle: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolboxDismissBackdrop: {
    zIndex: 18,
  },
  toolboxPopover: {
    position: 'absolute',
    top: 44,
    right: 20,
    width: 244,
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    gap: 11,
    zIndex: 40,
    transformOrigin: 'top right',
  },
  toolboxSection: {
    gap: 7,
  },
  toolboxEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.2,
  },
  toolboxSegmentRow: {
    flexDirection: 'row',
    borderRadius: 11,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  toolboxSegmentBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolboxSegmentLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  toolboxDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  metaTrailingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 0,
  },
  settledEloChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  settledEloText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: 0.2,
    fontVariant: ['tabular-nums'],
  },
  metaIdTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1,
  },
  metaIdText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  feedMetaFullRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  leftMetaRowInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
    minWidth: 0,
  },
  credibilityShrink: {
    flexShrink: 1,
    fontSize: 11.5,
  },
  feedContentStage: {
    flex: 1,
    justifyContent: 'center',
  },
  feedDrillWrap: {
    width: '100%',
  },
  feedMcqWrap: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: 6,
  },
  feedMcqPromptArea: {
    flex: 1,
    justifyContent: 'center',
    gap: 12,
    paddingBottom: 14,
  },
  bottomAnchoredDock: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 14,
    paddingTop: 12,
    paddingBottom: 2,
    marginBottom: 0,
  },
  feedTopUtilityRow: {
    width: '100%',
    paddingHorizontal: 2,
  },
  topLeftBare: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
  },
  bareBackBtn: {
    height: 36,
    paddingRight: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bareExitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 36,
  },
  bareExitText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  topRoomSep: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
  },
  topRoomIdText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
    letterSpacing: -0.25,
    fontVariant: ['tabular-nums'],
  },
  groupRoomCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 18,
    borderWidth: 1,
    borderTopWidth: 1.25,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 11,
  },
  groupCardTextCol: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  groupCardHeadline: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
    letterSpacing: -0.15,
    fontVariant: ['tabular-nums'],
  },
  groupCardSubline: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
  },
  chatIconWell: {
    position: 'relative',
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatIconUnreadDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    borderWidth: 1.5,
  },
  topRightBare: {
    gap: 8,
  },
  bareHeaderAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 36,
  },
  bareThemeBtn: {
    height: 36,
    paddingLeft: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bareChatAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
  },
  bareShareLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1.5,
    paddingVertical: 4,
  },
  bareMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaSepDot: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
  },
  bareUtilityBar: {
    marginBottom: 14,
  },
  bareUtilityLeftGroup: {
    gap: 16,
  },
  bareActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    paddingVertical: 6,
  },
  bareIconAction: {
    paddingVertical: 6,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedModeTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  soloSubStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    minHeight: 34,
  },
  peerRoomLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  peerLiveLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  livePeerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  peerActiveText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  roomChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 13,
    borderRadius: 999,
    borderWidth: 1,
  },
  roomChatBtnText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
  },
  chatUnreadDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
  },
  inlineShareIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 1.5,
    marginTop: 10,
    paddingVertical: 2,
  },
  inlineShareIdText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    letterSpacing: 0.2,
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
    gap: 9,
  },
  topRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overallEloPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 36,
    paddingHorizontal: 11,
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
    height: 36,
    paddingHorizontal: 11,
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
    right: 20,
    zIndex: 30,
  },
  langPopoverRowArena: {
    right: 14,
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
  feedQuestionStage: {
    paddingHorizontal: 0,
  },
  questionHeaderStack: {
    width: '100%',
    alignItems: 'flex-start',
    gap: 10,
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
