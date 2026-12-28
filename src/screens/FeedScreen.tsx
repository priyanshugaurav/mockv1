import React, { useCallback, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import {
  FeedModeChooser,
  FeedSessionKind,
  GROUP_OTHER_PEERS,
  GROUP_ROOM_NUMBER,
} from '../components/FeedModeChooser';
import { FeedTransitionScreen } from '../components/FeedTransitionScreen';
import { LangCode } from '../components/LanguageSwitcher';
import { MathsChapter } from '../components/TopicsBottomSheet';
import { ThemePalette } from '../theme/colors';
import { PracticeScreen } from './PracticeScreen';

interface FeedScreenProps {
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
  startInGroupRoom?: boolean;
}

type FeedStage = 'chooser' | 'joining' | 'session';

/**
 * Orchestrates the FEED tab flow beneath the persistent 5-tab navigation bar:
 * 1. Chooser: pick Solo Practice or join 1 of 100+ live Study Group rooms
 * 2. Transition: calm Solo arrival OR live Group matchmaking into Room #142
 * 3. Session: MCQ vertical reel (Solo or Group with room chat & #id sharing)
 */
export const FeedScreen = React.memo(function FeedScreen({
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
  startInGroupRoom = false,
}: FeedScreenProps) {
  const [stage, setStage] = useState<FeedStage>(
    startInGroupRoom ? 'session' : 'chooser'
  );
  const [sessionKind, setSessionKind] = useState<FeedSessionKind>(
    startInGroupRoom ? 'group' : 'solo'
  );
  const [sessionMounted, setSessionMounted] = useState(startInGroupRoom);
  const [sessionFade] = useState(() => new Animated.Value(startInGroupRoom ? 1 : 0));

  const handleSelectMode = useCallback(
    (kind: FeedSessionKind) => {
      setSessionKind(kind);
      setSessionMounted(true);
      sessionFade.stopAnimation();
      sessionFade.setValue(0);
      setStage('joining');
    },
    [sessionFade]
  );

  const handleTransitionComplete = useCallback(() => {
    setStage('session');
    sessionFade.stopAnimation();
    Animated.timing(sessionFade, {
      toValue: 1,
      duration: 145,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [sessionFade]);

  const handleBackToChooser = useCallback(() => {
    if (startInGroupRoom && onExit) {
      onExit();
      return;
    }
    // Flip stage immediately so chooser (already mounted underneath) takes input
    // with zero blank flash or cold-mount stall while Practice slides out
    setStage('chooser');
    sessionFade.stopAnimation();
    Animated.timing(sessionFade, {
      toValue: 0,
      duration: 120,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [onExit, sessionFade, startInGroupRoom]);

  const sessionSlideX = sessionFade.interpolate({
    inputRange: [0, 1],
    outputRange: [20, 0],
  });

  return (
    <View style={styles.root}>
      {/* Always keep chooser mounted underneath so going back is 0ms lag */}
      <View
        style={[
          StyleSheet.absoluteFill,
          { opacity: stage === 'chooser' ? 1 : 0 },
        ]}
        pointerEvents={stage === 'chooser' ? 'auto' : 'none'}
      >
        <FeedModeChooser
          theme={theme}
          isDark={isDark}
          topicCount={topicCount}
          onToggleTheme={onToggleTheme}
          onOpenTopics={onOpenTopics}
          onSelectMode={handleSelectMode}
          onExit={onExit}
        />
      </View>

      {sessionMounted ? (
        <Animated.View
          pointerEvents={stage === 'session' ? 'auto' : 'none'}
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: sessionFade,
              transform: [{ translateX: sessionSlideX }],
            },
          ]}
        >
          <PracticeScreen
            mode="feed"
            feedSessionKind={sessionKind}
            roomNumber={GROUP_ROOM_NUMBER}
            otherPeerCount={GROUP_OTHER_PEERS}
            onBackToFeedChooser={handleBackToChooser}
            theme={theme}
            isDark={isDark}
            onToggleTheme={onToggleTheme}
            language={language}
            onLanguageChange={onLanguageChange}
            chapters={chapters}
            topicCount={topicCount}
            onOpenTopics={onOpenTopics}
            liveElo={liveElo}
            onDeltaElo={onDeltaElo}
          />
        </Animated.View>
      ) : null}

      {stage === 'joining' ? (
        <FeedTransitionScreen
          kind={sessionKind}
          theme={theme}
          isDark={isDark}
          topicCount={topicCount}
          onComplete={handleTransitionComplete}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
  },
});
