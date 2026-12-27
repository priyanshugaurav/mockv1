import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { PlayIcon } from './icons/NavIcons';
import { ThemePalette } from '../theme/colors';

interface SlideToPracticeProps {
  onStart: () => void;
  theme: ThemePalette;
  topicCount?: number;
  language?: string;
  isActive?: boolean;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatNextSprintShort(nowMs: number): {
  topValue: string;
  bottomLabel: string;
  isLiveNow: boolean;
} {
  const now = new Date(nowMs);
  const startToday = new Date(now);
  startToday.setHours(21, 0, 0, 0);
  const liveEndToday = new Date(startToday.getTime() + 15 * 60 * 1000);

  if (nowMs >= startToday.getTime() && nowMs < liveEndToday.getTime()) {
    const remSec = Math.max(
      0,
      Math.ceil((liveEndToday.getTime() - nowMs) / 1000)
    );
    const m = Math.floor(remSec / 60);
    const s = remSec % 60;
    return {
      topValue: 'Live now',
      bottomLabel: `${pad2(m)}:${pad2(s)} LEFT`,
      isLiveNow: true,
    };
  }

  let targetMs = startToday.getTime();
  if (nowMs >= liveEndToday.getTime()) {
    const tomorrow = new Date(startToday);
    tomorrow.setDate(tomorrow.getDate() + 1);
    targetMs = tomorrow.getTime();
  }

  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;

  return {
    topValue: '9 PM',
    bottomLabel:
      hrs > 0 ? `IN ${pad2(hrs)}H ${pad2(mins)}M` : `IN ${pad2(mins)}:${pad2(secs)}`,
    isLiveNow: false,
  };
}

/**
 * Tactile single Play Lobby capsule with honest, scannable signifiers:
 * Left: "4 Modes / PLAY LOBBY" | Center: 3D Play trigger | Right: Live "9 PM" sprint cue.
 */
export const SlideToPractice = React.memo(function SlideToPractice({
  onStart,
  theme,
  isActive = true,
}: SlideToPracticeProps) {
  const [pressAnim] = useState(() => new Animated.Value(0));
  const [pulseAnim] = useState(() => new Animated.Value(0));
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!isActive) return;
    const tick = () => setNowMs(Date.now());
    const now = new Date();
    const startToday = new Date(now);
    startToday.setHours(21, 0, 0, 0);
    const msUntil = startToday.getTime() - now.getTime();
    const intervalMs =
      msUntil > -15 * 60 * 1000 && msUntil < 60 * 60 * 1000 ? 1000 : 15000;
    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
  }, [isActive]);

  useEffect(() => {
    if (!isActive) {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isActive, pulseAnim]);

  const handlePressIn = () => {
    Animated.timing(pressAnim, {
      toValue: 1,
      duration: 45,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.timing(pressAnim, {
      toValue: 0,
      duration: 90,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 3.5],
  });

  const ringScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.13],
  });

  const ringOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.34, 0.06],
  });

  const sprint = formatNextSprintShort(nowMs);
  const sprintColor = sprint.isLiveNow
    ? theme.isDark
      ? '#43A06A'
      : '#2E7D4F'
    : theme.isDark
      ? '#E58072'
      : '#944C44';

  const wellBg = theme.isDark ? '#070709' : '#CBC2B7';
  const cardBg = theme.isDark ? '#18161C' : '#FAF7F2';
  const cardBevel = theme.isDark ? '#2B2832' : '#FFFFFF';
  const playCapLedge = theme.isDark ? '#BDB4A6' : '#090807';

  return (
    <View style={[styles.wrapper, { backgroundColor: wellBg }]}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        <Pressable
          style={[
            styles.card,
            {
              backgroundColor: cardBg,
              borderColor: theme.border,
              borderTopColor: cardBevel,
            },
          ]}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={onStart}
          accessibilityRole="button"
          accessibilityLabel={`Open Play Lobby with 4 game modes. Next 9 PM Sprint ${sprint.bottomLabel}`}
        >
          {/* Left Signifier: What tapping opens */}
          <View style={styles.bookendColumn}>
            <Text
              style={[styles.bookendValue, { color: theme.textPrimary }]}
              numberOfLines={1}
            >
              4 Modes
            </Text>
            <Text
              style={[styles.bookendLabel, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              OPEN LOBBY
            </Text>
          </View>

          {/* Center Tactile Play Keycap */}
          <View style={styles.centerPlaySlot}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.pulseHalo,
                {
                  borderColor: sprint.isLiveNow
                    ? sprintColor
                    : theme.accentCrimson,
                  opacity: ringOpacity,
                  transform: [{ scale: ringScale }],
                },
              ]}
            />
            <View
              style={[
                styles.playLedge,
                { backgroundColor: playCapLedge },
              ]}
            >
              <View
                style={[
                  styles.playCircle,
                  { backgroundColor: theme.activePillBg },
                ]}
              >
                <PlayIcon size={18} color={theme.activePillText} />
              </View>
            </View>
          </View>

          {/* Right Signifier: Live Next Event */}
          <View style={styles.bookendColumn}>
            <View style={styles.sprintValueRow}>
              <View
                style={[styles.liveDot, { backgroundColor: sprintColor }]}
              />
              <Text
                style={[styles.bookendValue, { color: sprintColor }]}
                numberOfLines={1}
              >
                {sprint.topValue}
              </Text>
            </View>
            <Text
              style={[
                styles.bookendLabel,
                styles.tabularLabel,
                { color: theme.textSecondary },
              ]}
              numberOfLines={1}
            >
              {sprint.bottomLabel}
            </Text>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 25,
    paddingBottom: 4,
  },
  card: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 1,
    borderTopWidth: 1.5,
    paddingVertical: 11,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bookendColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  sprintValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  bookendValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15.5,
    letterSpacing: -0.3,
  },
  bookendLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.0,
  },
  tabularLabel: {
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.6,
  },
  centerPlaySlot: {
    width: 78,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  pulseHalo: {
    position: 'absolute',
    width: 76,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
  },
  playLedge: {
    width: 64,
    height: 55,
    borderRadius: 27,
    paddingBottom: 3.5,
  },
  playCircle: {
    width: 64,
    height: 51.5,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 3,
  },
});
