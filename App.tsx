import React, { useCallback, useEffect, useState } from 'react';
import { setStatusBarStyle, StatusBar } from 'expo-status-bar';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  STIXTwoText_500Medium,
  STIXTwoText_600SemiBold,
  STIXTwoText_700Bold,
} from '@expo-google-fonts/stix-two-text';
import {
  Kalam_400Regular,
  Kalam_700Bold,
} from '@expo-google-fonts/kalam';
import { FloatingBottomNav, TabId } from './src/components/FloatingBottomNav';
import { DottedStatsRing } from './src/components/DottedStatsRing';
import { CharacterMascot } from './src/components/CharacterMascot';
import { StreakStrip } from './src/components/StreakStrip';
import { SlideToPractice } from './src/components/SlideToPractice';
import { GameLobbySheet } from './src/components/GameLobbySheet';
import {
  PRACTICE_MODES,
  PracticeModeCardMeta,
} from './src/components/ModeLaunchGrid';
import { AtmosphericBackground } from './src/components/AtmosphericBackground';
import {
  LangCode,
  LanguageSwitcher,
} from './src/components/LanguageSwitcher';
import {
  INITIAL_MATHS_CHAPTERS,
  MathsChapter,
  TopicsBottomSheet,
} from './src/components/TopicsBottomSheet';
import { PracticeScreen } from './src/screens/PracticeScreen';
import { FeedScreen } from './src/screens/FeedScreen';
import { getFeedEdgeColor } from './src/components/FeedBackdrop';
import { PracticeSplash } from './src/components/PracticeSplash';
import {
  ChevronDownIcon,
  CrownIcon,
  MoonIcon,
  SunIcon,
} from './src/components/icons/NavIcons';
import { DARK_THEME, LIGHT_THEME } from './src/theme/colors';

const CURRENT_PROGRESS = 0.7; // 1,480 ELO
const RUG_TEXTURE = require('./assets/rug-texture.png');

function getRankInfo(elo: number) {
  if (elo >= 1600) {
    return {
      tier: 'PLATINUM · TOP 1%',
      nextLabel: 'Peak rank unlocked',
    };
  }
  if (elo >= 1400) {
    return {
      tier: 'GOLD IV · TOP 5%',
      nextLabel: `${1600 - elo} ELO to Platinum`,
    };
  }
  return {
    tier: 'SILVER II · TOP 18%',
    nextLabel: `${1400 - elo} ELO to Gold`,
  };
}

function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [isDark, setIsDark] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [feedMounted, setFeedMounted] = useState(false);
  const [activeMode, setActiveMode] = useState<PracticeModeCardMeta>(
    PRACTICE_MODES[0]
  );
  const [selectedLang, setSelectedLang] = useState<LangCode>('ENG');
  const [chapters, setChapters] = useState<MathsChapter[]>(
    INITIAL_MATHS_CHAPTERS
  );
  const [topicsSheetOpen, setTopicsSheetOpen] = useState(false);
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [dialProgress, setDialProgress] = useState(CURRENT_PROGRESS);
  const [eloDelta, setEloDelta] = useState(0);
  const [showHome, setShowHome] = useState(true);
  const [showPractice, setShowPractice] = useState(false);
  const [splashVisible, setSplashVisible] = useState(false);
  const [practiceTouchReady, setPracticeTouchReady] = useState(false);

  // Staggered waterfall entrance + living character float + micro-interaction springs
  const [topAnim] = useState(() => new Animated.Value(0));
  const [heroAnim] = useState(() => new Animated.Value(0));
  const [lowerAnim] = useState(() => new Animated.Value(0));
  const [mascotFloat] = useState(() => new Animated.Value(0));
  const [toggleX] = useState(() => new Animated.Value(1));
  const [chevronAnim] = useState(() => new Animated.Value(0));
  const [topicsPillScale] = useState(() => new Animated.Value(1));
  const [eloPopScale] = useState(() => new Animated.Value(1));
  const [homeExitAnim] = useState(() => new Animated.Value(1));
  const [handoffAnim] = useState(() => new Animated.Value(0));
  const [feedTabAnim] = useState(() => new Animated.Value(0));

  const theme = isDark ? DARK_THEME : LIGHT_THEME;
  const isFeedTab = activeTab === 'feed';

  useEffect(() => {
    setStatusBarStyle(isDark ? 'light' : 'dark', true);
  }, [isDark]);

  useEffect(() => {
    Animated.stagger(75, [
      Animated.spring(topAnim, {
        toValue: 1,
        damping: 18,
        stiffness: 170,
        useNativeDriver: true,
      }),
      Animated.spring(heroAnim, {
        toValue: 1,
        damping: 18,
        stiffness: 170,
        useNativeDriver: true,
      }),
      Animated.spring(lowerAnim, {
        toValue: 1,
        damping: 18,
        stiffness: 170,
        useNativeDriver: true,
      }),
    ]).start();

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(mascotFloat, {
          toValue: -4,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(mascotFloat, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    floatLoop.start();

    return () => floatLoop.stop();
  }, [topAnim, heroAnim, lowerAnim, mascotFloat]);

  useEffect(() => {
    Animated.timing(chevronAnim, {
      toValue: topicsSheetOpen ? 1 : 0,
      duration: 130,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [topicsSheetOpen, chevronAnim]);

  const selectedCount = chapters.reduce(
    (acc, ch) => acc + ch.subTopics.filter((s) => s.selected).length,
    0
  );
  const displayedElo = Math.max(
    1000,
    Math.round(1200 + dialProgress * 400) + eloDelta
  );
  const formattedElo = displayedElo.toLocaleString('en-US');
  const isPreviewing = Math.abs(dialProgress - CURRENT_PROGRESS) > 0.015;
  const rankInfo = getRankInfo(displayedElo);

  // Subtle ELO spring pop when rank tier changes
  useEffect(() => {
    Animated.sequence([
      Animated.timing(eloPopScale, {
        toValue: 1.06,
        duration: 110,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(eloPopScale, {
        toValue: 1,
        damping: 12,
        stiffness: 240,
        useNativeDriver: true,
      }),
    ]).start();
  }, [rankInfo.tier, eloPopScale]);

  const handleToggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    Animated.spring(toggleX, {
      toValue: nextDark ? 1 : 0,
      damping: 16,
      stiffness: 240,
      useNativeDriver: true,
    }).start();
  };

  const thumbTranslate = toggleX.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 26],
  });

  const chevronRotate = chevronAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const topStyle = {
    opacity: topAnim,
    transform: [
      {
        translateY: topAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [12, 0],
        }),
      },
    ],
  };

  const heroStyle = {
    opacity: heroAnim,
    transform: [
      {
        translateY: heroAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [16, 0],
        }),
      },
      {
        scale: heroAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.96, 1],
        }),
      },
    ],
  };

  const lowerStyle = {
    opacity: lowerAnim,
    transform: [
      {
        translateY: lowerAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [14, 0],
        }),
      },
    ],
  };

  const ringSize =
    screenHeight < 680 ? 196 : screenHeight < 760 ? 220 : 246;
  const mascotSize = Math.round(ringSize * 0.7);

  const handleStartPractice = useCallback(
    (mode?: PracticeModeCardMeta) => {
      if (splashVisible || showPractice) return;
      if (mode) setActiveMode(mode);
      handoffAnim.setValue(0);
      setPracticeTouchReady(false);
      setSplashVisible(true);
      setShowPractice(true);

      Animated.timing(homeExitAnim, {
        toValue: 0,
        duration: 240,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setShowHome(false);
        }
      });
    },
    [handoffAnim, homeExitAnim, showPractice, splashVisible]
  );

  const handleSplashHandoff = useCallback(() => {
    setPracticeTouchReady(true);
    Animated.timing(handoffAnim, {
      toValue: 1,
      duration: 380,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setSplashVisible(false);
      }
    });
  }, [handoffAnim]);

  const handleExitPractice = useCallback(() => {
    setPracticeTouchReady(false);
    setShowHome(true);
    homeExitAnim.setValue(0);

    Animated.parallel([
      Animated.timing(handoffAnim, {
        toValue: 0,
        duration: 300,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: true,
      }),
      Animated.spring(homeExitAnim, {
        toValue: 1,
        damping: 17,
        stiffness: 185,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setShowPractice(false);
      }
    });
  }, [handoffAnim, homeExitAnim]);

  const handleDeltaElo = useCallback((delta: number) => {
    setEloDelta((prev) => prev + delta);
  }, []);

  const handleToggleChapter = useCallback((chapterId: string) => {
    setChapters((prev) =>
      prev.map((ch) => {
        if (ch.id !== chapterId) return ch;
        const allSelected = ch.subTopics.every((s) => s.selected);
        return {
          ...ch,
          subTopics: ch.subTopics.map((s) => ({
            ...s,
            selected: !allSelected,
          })),
        };
      })
    );
  }, []);

  const handleToggleSubTopic = useCallback(
    (chapterId: string, subTopicId: string) => {
      setChapters((prev) =>
        prev.map((ch) => {
          if (ch.id !== chapterId) return ch;
          return {
            ...ch,
            subTopics: ch.subTopics.map((s) =>
              s.id === subTopicId ? { ...s, selected: !s.selected } : s
            ),
          };
        })
      );
    },
    []
  );

  const handleSetAllTopics = useCallback((enabled: boolean) => {
    setChapters((prev) =>
      prev.map((ch) => ({
        ...ch,
        subTopics: ch.subTopics.map((s) => ({ ...s, selected: enabled })),
      }))
    );
  }, []);

  const handleOpenTopicsSheet = useCallback(() => {
    setTopicsSheetOpen(true);
  }, []);

  const handleCloseTopicsSheet = useCallback(() => {
    setTopicsSheetOpen(false);
  }, []);

  // Pre-warm FEED tab on idle right after Home paints so sliding in is 60fps instant
  useEffect(() => {
    if (feedMounted) return;
    const timer = setTimeout(() => {
      setFeedMounted(true);
    }, 320);
    return () => clearTimeout(timer);
  }, [feedMounted]);

  const handleTabChange = useCallback(
    (tab: TabId) => {
      const target = tab === 'feed' ? 1 : 0;
      const animateSlide = () => {
        feedTabAnim.stopAnimation();
        Animated.timing(feedTabAnim, {
          toValue: target,
          duration: 240,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
          useNativeDriver: true,
        }).start();
      };

      setActiveTab(tab);
      if (tab === 'feed' && !feedMounted) {
        setFeedMounted(true);
        requestAnimationFrame(animateSlide);
        return;
      }
      animateSlide();
    },
    [feedMounted, feedTabAnim]
  );

  const handleSetSelectedSubTopics = useCallback((selectedIds: string[]) => {
    const allowed = new Set(selectedIds);
    setChapters((prev) =>
      prev.map((ch) => ({
        ...ch,
        subTopics: ch.subTopics.map((s) => ({
          ...s,
          selected: allowed.has(s.id),
        })),
      }))
    );
  }, []);

  const homeExitScale = homeExitAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1],
  });

  const splashSlideX = handoffAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -screenWidth],
  });

  const practiceSlideX = handoffAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [screenWidth, 0],
  });

  const homeTabStyle = {
    opacity: feedTabAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 0.35],
    }),
    transform: [
      {
        translateX: feedTabAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -Math.round(screenWidth * 0.28)],
        }),
      },
      {
        scale: feedTabAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [1, 0.96],
        }),
      },
    ],
  };

  const feedTabStyle = {
    transform: [
      {
        translateX: feedTabAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [screenWidth, 0],
        }),
      },
    ],
  };

  const feedNavBg = getFeedEdgeColor(isDark);
  const feedEdgeBorder = isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(30, 27, 24, 0.08)';

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.bgEdge,
        },
      ]}
    >
      <AtmosphericBackground theme={theme} />
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {showHome ? (
        <Animated.View
          pointerEvents={splashVisible || showPractice ? 'none' : 'auto'}
          style={[
            styles.homeWrapper,
            {
              opacity: homeExitAnim,
              transform: [{ scale: homeExitScale }],
            },
          ]}
        >
          {/* Main tab stage above persistent 5-tab navigation */}
          <View style={styles.tabStage}>
            <Animated.View
              pointerEvents={isFeedTab ? 'none' : 'auto'}
              style={[
                StyleSheet.absoluteFill,
                styles.homeTabPane,
                {
                  paddingTop: Math.max(insets.top, 16) + 4,
                },
                homeTabStyle,
              ]}
            >

          {/* 1. Top Header: Greeting + Theme Toggle + Sliding Language Switcher + Topics Trigger */}
          <Animated.View style={[styles.topSection, topStyle]}>
            <View style={styles.headerRow}>
              <Text style={[styles.greetingTitle, { color: theme.textPrimary }]}>
                Good Morning
              </Text>

              <TouchableOpacity
                style={[
                  styles.themeToggleTrack,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}
                onPress={handleToggleTheme}
                activeOpacity={0.85}
                accessibilityRole="switch"
                accessibilityState={{ checked: isDark }}
                accessibilityLabel="Toggle dark mode"
              >
                <Animated.View
                  style={[
                    styles.themeThumb,
                    {
                      backgroundColor: theme.activePillBg,
                      transform: [{ translateX: thumbTranslate }],
                    },
                  ]}
                />
                <View style={styles.themeIconSlot}>
                  <SunIcon
                    size={13}
                    color={!isDark ? theme.activePillText : theme.textMuted}
                  />
                </View>
                <View style={styles.themeIconSlot}>
                  <MoonIcon
                    size={13}
                    color={isDark ? theme.activePillText : theme.textMuted}
                  />
                </View>
              </TouchableOpacity>
            </View>

            <View style={styles.controlsRow}>
              <LanguageSwitcher
                selectedLang={selectedLang}
                onSelectLang={setSelectedLang}
                theme={theme}
              />

              <Animated.View style={{ transform: [{ scale: topicsPillScale }] }}>
                <Pressable
                  style={[
                    styles.coursePill,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                  onPressIn={() => {
                    Animated.timing(topicsPillScale, {
                      toValue: 0.95,
                      duration: 40,
                      easing: Easing.out(Easing.cubic),
                      useNativeDriver: true,
                    }).start();
                  }}
                  onPressOut={() => {
                    Animated.timing(topicsPillScale, {
                      toValue: 1,
                      duration: 90,
                      easing: Easing.out(Easing.cubic),
                      useNativeDriver: true,
                    }).start();
                  }}
                  onPress={handleOpenTopicsSheet}
                >
                  <Text
                    style={[styles.coursePillText, { color: theme.textPrimary }]}
                  >
                    {selectedCount} Topics
                  </Text>
                  <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
                    <ChevronDownIcon size={14} color={theme.textPrimary} />
                  </Animated.View>
                </Pressable>
              </Animated.View>
            </View>
          </Animated.View>

          {/* 2. Center Hero: Mascot Medallion + Dial + Animated ELO Readout */}
          <Animated.View style={[styles.heroSection, heroStyle]}>
            <DottedStatsRing
              size={ringSize}
              progress={dialProgress}
              onProgressChange={setDialProgress}
              theme={theme}
              bottomSlot={
                <Animated.View
                  style={[
                    styles.eloAnchor,
                    { transform: [{ scale: eloPopScale }] },
                  ]}
                >
                  <TouchableOpacity
                    style={styles.tierRow}
                    activeOpacity={0.7}
                    onPress={() => setDialProgress(CURRENT_PROGRESS)}
                  >
                    <CrownIcon size={12} color={theme.accentWarm} />
                    <Text style={[styles.tierText, { color: theme.textSecondary }]}>
                      {rankInfo.tier}
                    </Text>
                    {isPreviewing ? (
                      <Text
                        style={[styles.resetHint, { color: theme.accentWarm }]}
                      >
                        {' '}
                        · Reset
                      </Text>
                    ) : null}
                  </TouchableOpacity>

                  <Text style={[styles.eloValue, { color: theme.textPrimary }]}>
                    {formattedElo}
                  </Text>

                  <Text
                    style={[styles.eloSubtitle, { color: theme.textSecondary }]}
                  >
                    {rankInfo.nextLabel}
                    <Text style={{ color: theme.textMuted }}> · </Text>
                    <Text style={[styles.eloGainText, { color: theme.textPrimary }]}>
                      ↑ 24 today
                    </Text>
                  </Text>
                </Animated.View>
              }
            >
              <Animated.View style={{ transform: [{ translateY: mascotFloat }] }}>
                <CharacterMascot size={mascotSize} />
              </Animated.View>
            </DottedStatsRing>
          </Animated.View>

          {/* 3. Streak Strip + Signature Play Capsule (opens Game Lobby Sheet) */}
          <Animated.View style={[styles.bottomActionGroup, lowerStyle]}>
            <StreakStrip theme={theme} />

            <SlideToPractice
              onStart={() => setLobbyOpen(true)}
              theme={theme}
              topicCount={selectedCount}
              language={selectedLang}
            />
          </Animated.View>
            </Animated.View>

            {/* FEED Tab: Relaxed MCQ Reel Practice (pre-warmed Instagram-style slide) */}
            {feedMounted ? (
              <Animated.View
                pointerEvents={isFeedTab ? 'auto' : 'none'}
                style={[
                  StyleSheet.absoluteFill,
                  styles.feedTabPane,
                  { borderLeftColor: feedEdgeBorder },
                  feedTabStyle,
                ]}
              >
                <FeedScreen
                  theme={theme}
                  isDark={isDark}
                  onToggleTheme={handleToggleTheme}
                  language={selectedLang}
                  onLanguageChange={setSelectedLang}
                  chapters={chapters}
                  topicCount={selectedCount}
                  onOpenTopics={handleOpenTopicsSheet}
                  liveElo={displayedElo}
                  onDeltaElo={handleDeltaElo}
                />
              </Animated.View>
            ) : null}
          </View>

          {/* 4. Hairline-Notch 5-Tab Bottom Navigation (smoothly tinted for Feed) */}
          <View style={styles.bottomNavHost}>
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                styles.bottomNavFeedTint,
                {
                  backgroundColor: feedNavBg,
                  opacity: feedTabAnim,
                },
              ]}
            >
              <Image
                source={RUG_TEXTURE}
                style={[
                  StyleSheet.absoluteFill,
                  styles.rugTexture,
                  { opacity: isDark ? 0.1 : 0.2 },
                ]}
                resizeMode="cover"
              />
            </Animated.View>
            <FloatingBottomNav
              activeTab={activeTab}
              onTabChange={handleTabChange}
              theme={theme}
              mistakesCount={3}
            />
          </View>
        </Animated.View>
      ) : null}

      {/* Practice Arena Page (slides in cleanly from right in lockstep with Splash) */}
      {showPractice ? (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { transform: [{ translateX: practiceSlideX }] },
          ]}
          pointerEvents={practiceTouchReady ? 'auto' : 'none'}
        >
          <PracticeScreen
            theme={theme}
            isDark={isDark}
            onToggleTheme={handleToggleTheme}
            language={selectedLang}
            onLanguageChange={setSelectedLang}
            chapters={chapters}
            topicCount={selectedCount}
            onOpenTopics={handleOpenTopicsSheet}
            liveElo={displayedElo}
            onDeltaElo={handleDeltaElo}
            onExit={handleExitPractice}
          />
        </Animated.View>
      ) : null}

      {/* Branded Mode Splash Handoff */}
      {splashVisible ? (
        <PracticeSplash
          theme={theme}
          topicCount={selectedCount}
          language={selectedLang}
          modeTitle={activeMode.title}
          modeKicker={activeMode.kicker}
          slideX={splashSlideX}
          passThroughTouches={practiceTouchReady}
          onReadyToHandoff={handleSplashHandoff}
        />
      ) : null}

      {/* Tactile 4-Mode Arena Lobby Bottom Sheet */}
      <GameLobbySheet
        visible={lobbyOpen}
        theme={theme}
        topicCount={selectedCount}
        language={selectedLang}
        onSelectMode={handleStartPractice}
        onClose={() => setLobbyOpen(false)}
      />

      {/* Shared 68% Screen Height SSC CGL Maths Topics Drawer (accessible from Home & Practice) */}
      <TopicsBottomSheet
        visible={topicsSheetOpen}
        chapters={chapters}
        onToggleChapter={handleToggleChapter}
        onToggleSubTopic={handleToggleSubTopic}
        onSetAllTopics={handleSetAllTopics}
        onSetSelectedSubTopics={handleSetSelectedSubTopics}
        onClose={handleCloseTopicsSheet}
        theme={theme}
      />
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    STIXTwoText_500Medium,
    STIXTwoText_600SemiBold,
    STIXTwoText_700Bold,
    Kalam_400Regular,
    Kalam_700Bold,
  });

  if (!fontsLoaded) {
    return <View style={styles.loadingScreen} />;
  }

  return (
    <SafeAreaProvider>
      <HomeScreen />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    backgroundColor: DARK_THEME.bg,
  },
  container: {
    flex: 1,
  },
  homeWrapper: {
    flex: 1,
  },
  tabStage: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  homeTabPane: {
    justifyContent: 'space-between',
    paddingBottom: 6,
  },
  feedTabPane: {
    borderLeftWidth: 1,
    overflow: 'hidden',
  },
  bottomNavHost: {
    width: '100%',
    position: 'relative',
  },
  bottomNavFeedTint: {
    overflow: 'hidden',
  },
  rugTexture: {
    width: '100%',
    height: '100%',
  },
  topSection: {
    paddingHorizontal: 22,
    zIndex: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  greetingTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 28,
    letterSpacing: -0.8,
  },
  themeToggleTrack: {
    width: 60,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    padding: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
  },
  themeThumb: {
    position: 'absolute',
    left: 3,
    width: 26,
    height: 24,
    borderRadius: 12,
  },
  themeIconSlot: {
    width: 26,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  coursePill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    paddingHorizontal: 15,
    paddingVertical: 10,
    gap: 6,
    borderWidth: 1,
  },
  coursePillText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
    letterSpacing: -0.1,
  },
  heroSection: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  eloAnchor: {
    alignItems: 'center',
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  tierText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    letterSpacing: 1.2,
  },
  resetHint: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
  },
  eloValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 44,
    letterSpacing: -1.6,
    lineHeight: 48,
    fontVariant: ['tabular-nums'],
  },
  eloSubtitle: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
    marginTop: 2,
    letterSpacing: -0.1,
  },
  eloGainText: {
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  bottomActionGroup: {
    width: '100%',
    paddingHorizontal: 22,
    paddingBottom: 10,
    alignItems: 'center',
    gap: 24,
  },
});
