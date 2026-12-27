import React, { useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, User } from 'lucide-react-native';
import { CharacterMascot } from './CharacterMascot';
import {
  FeedBackdrop,
  getFeedAccentColor,
  getFeedEdgeColor,
} from './FeedBackdrop';
import { MoonIcon, SunIcon } from './icons/NavIcons';
import { PeerAvatarStack } from './PeerChatSheet';
import { ScaleButton } from './ScaleButton';
import { ThemePalette } from '../theme/colors';
import { hapticLight } from '../utils/haptics';

export type FeedSessionKind = 'solo' | 'group';

export const LIVE_ROOMS_COUNT = 142;
export const ACTIVE_STUDYING_COUNT = 1840;
export const GROUP_ROOM_NUMBER = 142;
export const GROUP_OTHER_PEERS = 12;

interface FeedModeChooserProps {
  theme: ThemePalette;
  isDark: boolean;
  topicCount: number;
  onToggleTheme: () => void;
  onOpenTopics: () => void;
  onSelectMode: (kind: FeedSessionKind) => void;
}

const EASE_OUT = Easing.out(Easing.cubic);

interface TactileCardProps {
  children: React.ReactNode;
  bg: string;
  ledge: string;
  border: string;
  bevel: string;
  padding?: 'hero' | 'compact';
  onPress: () => void;
  accessibilityLabel: string;
}

function TactileCard({
  children,
  bg,
  ledge,
  border,
  bevel,
  padding = 'hero',
  onPress,
  accessibilityLabel,
}: TactileCardProps) {
  const [pressAnim] = useState(() => new Animated.Value(0));

  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 3],
  });

  return (
    <View style={[styles.cardWell, { backgroundColor: ledge }]}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        <Pressable
          style={[
            padding === 'hero' ? styles.heroCard : styles.compactCard,
            {
              backgroundColor: bg,
              borderColor: border,
              borderTopColor: bevel,
            },
          ]}
          onPressIn={() => {
            Animated.timing(pressAnim, {
              toValue: 1,
              duration: 40,
              easing: EASE_OUT,
              useNativeDriver: true,
            }).start();
          }}
          onPressOut={() => {
            Animated.timing(pressAnim, {
              toValue: 0,
              duration: 110,
              easing: EASE_OUT,
              useNativeDriver: true,
            }).start();
          }}
          onPress={() => {
            hapticLight();
            onPress();
          }}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
        >
          {children}
        </Pressable>
      </Animated.View>
    </View>
  );
}

/**
 * Editorial, pill-free entry hub on the FEED tab contrasting a featured
 * Study Group room card (142 live rooms, 1,840+ studying) against a calm
 * compact Solo Practice strip.
 */
export const FeedModeChooser = React.memo(function FeedModeChooser({
  theme,
  isDark,
  topicCount,
  onToggleTheme,
  onOpenTopics,
  onSelectMode,
}: FeedModeChooserProps) {
  const insets = useSafeAreaInsets();
  const accent = getFeedAccentColor(isDark);
  const edge = getFeedEdgeColor(isDark);

  const groupBg = isDark ? '#16171A' : '#FAF8F4';
  const groupLedge = isDark ? '#070709' : '#CBC3B8';
  const groupBorder = isDark
    ? 'rgba(91, 174, 126, 0.24)'
    : 'rgba(46, 107, 76, 0.22)';
  const groupBevel = isDark ? '#32343A' : '#FFFFFF';

  const soloBg = isDark ? '#131317' : '#F3EFE9';
  const soloLedge = isDark ? '#070709' : '#CBC3B8';
  const soloBorder = isDark ? '#25252B' : '#DCD4C9';
  const soloBevel = isDark ? '#2F2F37' : '#FAF8F4';

  const mutedInk = isDark ? '#96938D' : '#66615B';

  return (
    <View style={[styles.root, { backgroundColor: edge }]}>
      <FeedBackdrop isDark={isDark} />

      <View
        style={[
          styles.inner,
          { paddingTop: Math.max(insets.top, 14) + 6 },
        ]}
      >
        {/* Bare Editorial Header (no floating pills) */}
        <View style={styles.headerRow}>
          <Text style={[styles.brandText, { color: theme.textPrimary }]}>
            Practice
          </Text>

          <View style={styles.headerRight}>
            <ScaleButton
              style={styles.bareHeaderAction}
              onPress={onOpenTopics}
              accessibilityLabel="Filter Maths Topics"
            >
              <Text style={[styles.bareActionText, { color: mutedInk }]}>
                {topicCount} Topics
              </Text>
            </ScaleButton>

            <ScaleButton
              style={styles.bareThemeBtn}
              onPress={onToggleTheme}
              accessibilityLabel="Toggle dark and light mode"
            >
              {isDark ? (
                <SunIcon size={16.5} color={theme.accentWarm} />
              ) : (
                <MoonIcon size={16} color={theme.textPrimary} />
              )}
            </ScaleButton>
          </View>
        </View>

        {/* Centered Mascot Hero with Live Platform Pulse */}
        <View style={styles.heroBlock}>
          <CharacterMascot size={102} />

          <Text style={[styles.heroTitle, { color: theme.textPrimary }]}>
            How do you want to drill?
          </Text>

          <View style={styles.liveCountLine}>
            <View style={[styles.liveDot, { backgroundColor: accent }]} />
            <Text style={[styles.liveCountText, { color: mutedInk }]}>
              {ACTIVE_STUDYING_COUNT.toLocaleString('en-US')}+ studying across{' '}
              {LIVE_ROOMS_COUNT} live rooms
            </Text>
          </View>
        </View>

        {/* Asymmetric Two-Choice Stack: Featured Study Group + Calm Solo Strip */}
        <View style={styles.cardsStack}>
          {/* Featured Card: Study Group */}
          <TactileCard
            bg={groupBg}
            ledge={groupLedge}
            border={groupBorder}
            bevel={groupBevel}
            padding="hero"
            onPress={() => onSelectMode('group')}
            accessibilityLabel="Join Study Group Room 142 with 12 others"
          >
            <View style={styles.groupTopRow}>
              <PeerAvatarStack
                theme={theme}
                ringColor={groupBg}
                size={29}
              />

              <View style={styles.liveRoomMeta}>
                <View style={[styles.liveDot, { backgroundColor: accent }]} />
                <Text style={[styles.liveRoomLabel, { color: mutedInk }]}>
                  {LIVE_ROOMS_COUNT} live rooms
                </Text>
              </View>
            </View>

            <View style={styles.groupBody}>
              <Text style={[styles.groupTitle, { color: theme.textPrimary }]}>
                Study Group
              </Text>
              <Text style={[styles.groupDesc, { color: mutedInk }]}>
                Join {GROUP_OTHER_PEERS} others solving live · share questions
                in chat
              </Text>
            </View>

            <View
              style={[
                styles.groupFooter,
                {
                  borderTopColor: isDark
                    ? 'rgba(255,255,255,0.07)'
                    : 'rgba(30,27,24,0.08)',
                },
              ]}
            >
              <Text style={[styles.roomTagText, { color: mutedInk }]}>
                Room #{GROUP_ROOM_NUMBER} open
              </Text>

              <View style={[styles.joinCta, { backgroundColor: accent }]}>
                <Text
                  style={[
                    styles.joinCtaText,
                    { color: isDark ? '#0B0F0D' : '#FFFFFF' },
                  ]}
                >
                  Join Room
                </Text>
                <ArrowRight
                  size={13.5}
                  color={isDark ? '#0B0F0D' : '#FFFFFF'}
                  strokeWidth={2.6}
                />
              </View>
            </View>
          </TactileCard>

          {/* Compact Secondary Card: Solo Practice */}
          <TactileCard
            bg={soloBg}
            ledge={soloLedge}
            border={soloBorder}
            bevel={soloBevel}
            padding="compact"
            onPress={() => onSelectMode('solo')}
            accessibilityLabel="Start Solo Practice"
          >
            <View style={styles.soloLeft}>
              <User
                size={19}
                color={theme.textSecondary}
                strokeWidth={2}
              />
              <View style={styles.soloTextCol}>
                <Text style={[styles.soloTitle, { color: theme.textPrimary }]}>
                  Solo Practice
                </Text>
                <Text style={[styles.soloDesc, { color: mutedInk }]}>
                  Own pace · {topicCount} topics ready
                </Text>
              </View>
            </View>

            <View style={styles.soloAction}>
              <Text style={[styles.soloActionText, { color: theme.textSecondary }]}>
                Start
              </Text>
              <ArrowRight
                size={15}
                color={theme.textSecondary}
                strokeWidth={2.2}
              />
            </View>
          </TactileCard>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
  },
  inner: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 22,
    justifyContent: 'space-between',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 36,
  },
  brandText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 21,
    letterSpacing: -0.5,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  bareHeaderAction: {
    height: 36,
    justifyContent: 'center',
  },
  bareActionText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  bareThemeBtn: {
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginVertical: 6,
  },
  heroTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 27,
    letterSpacing: -0.75,
    textAlign: 'center',
    marginTop: 4,
  },
  liveCountLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveCountText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  cardsStack: {
    gap: 12,
  },
  cardWell: {
    width: '100%',
    borderRadius: 21,
    paddingBottom: 3.5,
  },
  heroCard: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1,
    borderTopWidth: 1.5,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    gap: 16,
  },
  compactCard: {
    width: '100%',
    borderRadius: 19,
    borderWidth: 1,
    borderTopWidth: 1.25,
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  groupTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveRoomMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveRoomLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  groupBody: {
    gap: 4,
  },
  groupTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 23,
    letterSpacing: -0.5,
  },
  groupDesc: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13.5,
    lineHeight: 19,
  },
  groupFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 13,
  },
  roomTagText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  joinCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  joinCtaText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
  },
  soloLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    minWidth: 0,
  },
  soloTextCol: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  soloTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 17.5,
    letterSpacing: -0.3,
  },
  soloDesc: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  soloAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  soloActionText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
  },
});
