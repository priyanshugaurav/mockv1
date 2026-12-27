import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Check } from 'lucide-react-native';
import { CharacterMascot } from './CharacterMascot';
import {
  FeedBackdrop,
  getFeedAccentColor,
  getFeedEdgeColor,
} from './FeedBackdrop';
import {
  ACTIVE_STUDYING_COUNT,
  FeedSessionKind,
  GROUP_OTHER_PEERS,
  GROUP_ROOM_NUMBER,
  LIVE_ROOMS_COUNT,
} from './FeedModeChooser';
import { ROOM_PEERS } from './PeerChatSheet';
import { ThemePalette } from '../theme/colors';
import { hapticSuccess } from '../utils/haptics';

const PRO_EASE = Easing.bezier(0.22, 1, 0.36, 1);
const SCANNING_ROOMS = [118, 129, 136, GROUP_ROOM_NUMBER];

interface FeedTransitionScreenProps {
  kind: FeedSessionKind;
  theme: ThemePalette;
  isDark: boolean;
  topicCount: number;
  onComplete: () => void;
}

/**
 * Intentional intermission screen bridging the Practice chooser and the reel:
 * - Solo: calm mascot arrival + hairline rule settle (~820ms)
 * - Group: live matchmaking pulse across 142 rooms, landing in Room #142
 *   with staggered peer avatar pop-ins for 12 others (~1.75s)
 */
export function FeedTransitionScreen({
  kind,
  theme,
  isDark,
  topicCount,
  onComplete,
}: FeedTransitionScreenProps) {
  const isGroup = kind === 'group';
  const accent = getFeedAccentColor(isDark);
  const edge = getFeedEdgeColor(isDark);
  const subtleInk = isDark ? '#9E9B97' : '#5F625E';

  const [matched, setMatched] = useState(false);
  const [scanIdx, setScanIdx] = useState(0);

  const [enterAnim] = useState(() => new Animated.Value(0));
  const [ruleAnim] = useState(() => new Animated.Value(0));
  const [pulseA] = useState(() => new Animated.Value(0));
  const [pulseB] = useState(() => new Animated.Value(0));
  const [matchPop] = useState(() => new Animated.Value(0));
  const [avatarAnims] = useState(() =>
    [0, 1, 2, 3, 4].map(() => new Animated.Value(0))
  );
  const [exitAnim] = useState(() => new Animated.Value(1));

  const finishedRef = useRef(false);
  const finishNow = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    Animated.timing(exitAnim, {
      toValue: 0,
      duration: 210,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      onComplete();
    });
  }, [exitAnim, onComplete]);

  useEffect(() => {
    let active = true;

    Animated.parallel([
      Animated.timing(enterAnim, {
        toValue: 1,
        duration: 280,
        easing: PRO_EASE,
        useNativeDriver: true,
      }),
      Animated.timing(ruleAnim, {
        toValue: 1,
        duration: 460,
        easing: PRO_EASE,
        useNativeDriver: true,
      }),
    ]).start();

    if (!isGroup) {
      const doneTimer = setTimeout(() => {
        if (active) finishNow();
      }, 820);
      return () => {
        active = false;
        clearTimeout(doneTimer);
      };
    }

    // Group mode: delicate concentric pulse rings across 142 live rooms
    const loopA = Animated.loop(
      Animated.timing(pulseA, {
        toValue: 1,
        duration: 1450,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      })
    );
    const loopB = Animated.loop(
      Animated.sequence([
        Animated.delay(650),
        Animated.timing(pulseB, {
          toValue: 1,
          duration: 1450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ])
    );
    loopA.start();
    loopB.start();

    const scanTimer = setInterval(() => {
      if (!active) return;
      setScanIdx((prev) =>
        prev < SCANNING_ROOMS.length - 1 ? prev + 1 : prev
      );
    }, 175);

    const matchTimer = setTimeout(() => {
      if (!active) return;
      clearInterval(scanTimer);
      setMatched(true);
      hapticSuccess();

      Animated.spring(matchPop, {
        toValue: 1,
        damping: 13,
        stiffness: 220,
        useNativeDriver: true,
      }).start();

      Animated.stagger(
        60,
        avatarAnims.map((a) =>
          Animated.spring(a, {
            toValue: 1,
            damping: 12,
            stiffness: 240,
            useNativeDriver: true,
          })
        )
      ).start();
    }, 640);

    const doneTimer = setTimeout(() => {
      if (active) finishNow();
    }, 1750);

    return () => {
      active = false;
      loopA.stop();
      loopB.stop();
      clearInterval(scanTimer);
      clearTimeout(matchTimer);
      clearTimeout(doneTimer);
    };
  }, [
    avatarAnims,
    enterAnim,
    finishNow,
    isGroup,
    matchPop,
    pulseA,
    pulseB,
    ruleAnim,
  ]);

  const enterScale = enterAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.88, 1],
  });
  const enterY = enterAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
  });
  const ruleScaleX = ruleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.05, 1],
  });

  const pulseAScale = pulseA.interpolate({
    inputRange: [0, 1],
    outputRange: [0.7, 2.3],
  });
  const pulseAOpacity = pulseA.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [0, 0.22, 0],
  });
  const pulseBScale = pulseB.interpolate({
    inputRange: [0, 1],
    outputRange: [0.7, 2.3],
  });
  const pulseBOpacity = pulseB.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [0, 0.18, 0],
  });

  const currentRoomNum = matched
    ? GROUP_ROOM_NUMBER
    : SCANNING_ROOMS[scanIdx] ?? GROUP_ROOM_NUMBER;
  const visiblePeers = ROOM_PEERS.slice(0, 4);

  return (
    <Pressable
      onPress={finishNow}
      style={[StyleSheet.absoluteFill, styles.root, { backgroundColor: edge }]}
      accessibilityLabel={
        isGroup ? 'Joining study group room, tap to skip' : 'Starting solo practice'
      }
    >
      <FeedBackdrop isDark={isDark} />

      <Animated.View
        style={[
          styles.centerStage,
          {
            opacity: exitAnim,
            transform: [
              { translateY: enterY },
              {
                scale: exitAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.96, 1],
                }),
              },
            ],
          },
        ]}
      >
        {/* Mascot + Concentric Pulse Rings (Group) */}
        <View style={styles.mascotWrap}>
          {isGroup ? (
            <>
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.pulseRing,
                  {
                    borderColor: accent,
                    opacity: pulseAOpacity,
                    transform: [{ scale: pulseAScale }],
                  },
                ]}
              />
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.pulseRing,
                  {
                    borderColor: accent,
                    opacity: pulseBOpacity,
                    transform: [{ scale: pulseBScale }],
                  },
                ]}
              />
            </>
          ) : null}

          <Animated.View style={{ transform: [{ scale: enterScale }] }}>
            <CharacterMascot size={78} />
          </Animated.View>
        </View>

        {/* Status Kicker Pill */}
        {isGroup ? (
          <View
            style={[
              styles.kickerPill,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.045)'
                  : 'rgba(30, 27, 24, 0.045)',
                borderColor: isDark
                  ? 'rgba(91, 174, 126, 0.22)'
                  : 'rgba(46, 107, 76, 0.20)',
              },
            ]}
          >
            {matched ? (
              <Check size={12} color={accent} strokeWidth={3} />
            ) : (
              <View style={[styles.liveDot, { backgroundColor: accent }]} />
            )}
            <Text
              style={[
                styles.kickerText,
                { color: isDark ? '#B7CEC0' : '#2E6B4C' },
              ]}
            >
              {matched
                ? `ROOM #${GROUP_ROOM_NUMBER} LOCKED`
                : `${LIVE_ROOMS_COUNT} LIVE ROOMS · ${ACTIVE_STUDYING_COUNT.toLocaleString('en-US')}+ STUDYING`}
            </Text>
          </View>
        ) : null}

        {/* Headline */}
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          {isGroup
            ? matched
              ? `Joined Room #${GROUP_ROOM_NUMBER}`
              : `Matching Room #${currentRoomNum}...`
            : 'Solo Practice'}
        </Text>

        {/* Expanding Hairline Accent Rule */}
        <Animated.View
          style={[
            styles.rule,
            {
              backgroundColor: accent,
              transform: [{ scaleX: ruleScaleX }],
            },
          ]}
        />

        {/* Subtitle / Matched Peer Avatars */}
        {isGroup ? (
          <View style={styles.groupMatchBox}>
            <Text style={[styles.subtitle, { color: subtleInk }]}>
              {matched
                ? `Joining with ${GROUP_OTHER_PEERS} others solving now`
                : 'Picking an active SSC CGL room near your level'}
            </Text>

            {matched ? (
              <Animated.View
                style={[
                  styles.peersShowcase,
                  {
                    opacity: matchPop,
                    transform: [
                      {
                        translateY: matchPop.interpolate({
                          inputRange: [0, 1],
                          outputRange: [8, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={styles.avatarsRow}>
                  {visiblePeers.map((peer, idx) => (
                    <Animated.View
                      key={peer.id}
                      style={[
                        styles.peerAvatar,
                        {
                          backgroundColor: isDark
                            ? peer.colorDark
                            : peer.colorLight,
                          borderColor: edge,
                          marginLeft: idx === 0 ? 0 : -10,
                          zIndex: 10 - idx,
                          opacity: avatarAnims[idx],
                          transform: [
                            {
                              scale: avatarAnims[idx].interpolate({
                                inputRange: [0, 1],
                                outputRange: [0.45, 1],
                              }),
                            },
                          ],
                        },
                      ]}
                    >
                      <Text style={styles.peerInitial}>{peer.initial}</Text>
                    </Animated.View>
                  ))}

                  <Animated.View
                    style={[
                      styles.moreChip,
                      {
                        backgroundColor: accent,
                        borderColor: edge,
                        marginLeft: -10,
                        opacity: avatarAnims[4],
                        transform: [
                          {
                            scale: avatarAnims[4].interpolate({
                              inputRange: [0, 1],
                              outputRange: [0.45, 1],
                            }),
                          },
                        ],
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.moreChipText,
                        { color: isDark ? '#08120C' : '#FFFFFF' },
                      ]}
                    >
                      +8
                    </Text>
                  </Animated.View>
                </View>

                <Text style={[styles.namesCaption, { color: subtleInk }]}>
                  Aarav, Meera, Rohan, Sneha & 8 more
                </Text>
              </Animated.View>
            ) : null}
          </View>
        ) : (
          <Text style={[styles.subtitle, { color: subtleInk }]}>
            {topicCount} topics ready · take your time
          </Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 40,
  },
  centerStage: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 12,
  },
  mascotWrap: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  pulseRing: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 1.25,
  },
  kickerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  kickerText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.1,
    fontVariant: ['tabular-nums'],
  },
  title: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 28,
    letterSpacing: -0.7,
    textAlign: 'center',
  },
  rule: {
    width: 108,
    height: 1.5,
    borderRadius: 1,
    opacity: 0.72,
    marginVertical: 2,
  },
  subtitle: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13.5,
    textAlign: 'center',
  },
  groupMatchBox: {
    alignItems: 'center',
    gap: 16,
    minHeight: 92,
  },
  peersShowcase: {
    alignItems: 'center',
    gap: 9,
  },
  avatarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  peerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  peerInitial: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
    color: '#FAF8F4',
  },
  moreChip: {
    height: 36,
    minWidth: 38,
    paddingHorizontal: 8,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreChipText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  namesCaption: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
  },
});
