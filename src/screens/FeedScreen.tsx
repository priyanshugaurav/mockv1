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
}: FeedScreenProps) {
  const [stage, setStage] = useState<FeedStage>('chooser');
  const [sessionKind, setSessionKind] = useState<FeedSessionKind>('solo');
  const [sessionMounted, setSessionMounted] = useState(false);
  const [sessionFade] = useState(() => new Animated.Value(0));

  const handleSelectMode = useCallback((kind: FeedSessionKind) => {
    setSessionKind(kind);
    setSessionMounted(true);
    sessionFade.setValue(0);
    setStage('joining');
  }, [sessionFade]);

  const handleTransitionComplete = useCallback(() => {
    setStage('session');
    Animated.timing(sessionFade, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [sessionFade]);

  const handleBackToChooser = useCallback(() => {
    Animated.timing(sessionFade, {
      toValue: 0,
      duration: 150,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setStage('chooser');
      }
    });
  }, [sessionFade]);

  return (
    <View style={styles.root}>
      {stage === 'chooser' ? (
        <FeedModeChooser
          theme={theme}
          isDark={isDark}
          topicCount={topicCount}
          onToggleTheme={onToggleTheme}
          onOpenTopics={onOpenTopics}
          onSelectMode={handleSelectMode}
        />
      ) : null}

      {sessionMounted ? (
        <Animated.View
          pointerEvents={stage === 'session' ? 'auto' : 'none'}
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: stage === 'chooser' ? 0 : sessionFade,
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
