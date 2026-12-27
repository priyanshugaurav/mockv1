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
import { ArrowRight, User, Users } from 'lucide-react-native';
import { CharacterMascot } from './CharacterMascot';
import {
  FeedBackdrop,
  getFeedAccentColor,
  getFeedBorderColor,
  getFeedEdgeColor,
  getFeedSurfaceColor,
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

interface TactileChoiceCardProps {
  children: React.ReactNode;
  bg: string;
  ledge: string;
  border: string;
  bevel: string;
  onPress: () => void;
  accessibilityLabel: string;
}

function TactileChoiceCard({
  children,
  bg,
  ledge,
  border,
  bevel,
  onPress,
  accessibilityLabel,
}: TactileChoiceCardProps) {
  const [pressAnim] = useState(() => new Animated.Value(0));

  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 3.5],
  });

  return (
    <View style={[styles.cardWell, { backgroundColor: ledge }]}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        <Pressable
          style={[
            styles.choiceCard,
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
 * Calm, dark-home entry hub shown on the FEED tab asking students to choose
 * between Solo Practice or joining one of 100+ live Study Group rooms.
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
  const surface = getFeedSurfaceColor(isDark);
  const border = getFeedBorderColor(isDark);
  const edge = getFeedEdgeColor(isDark);

  const soloBg = isDark ? '#151419' : '#FAF8F4';
  const soloLedge = isDark ? '#070709' : '#CFC7BC';
  const soloBorder = isDark ? '#27262E' : '#DBD3C8';
  const soloBevel = isDark ? '#383642' : '#FFFFFF';

  const groupBg = isDark ? '#151717' : '#F8F9F6';
  const groupLedge = isDark ? '#070808' : '#C6CCC6';
  const groupBorder = isDark
    ? 'rgba(91, 174, 126, 0.22)'
    : 'rgba(46, 107, 76, 0.20)';
  const groupBevel = isDark ? 'rgba(255, 255, 255, 0.14)' : '#FFFFFF';

  const subtleInk = isDark ? '#9E9B97' : '#5F625E';

  return (
    <View style={[styles.root, { backgroundColor: edge }]}>
      <FeedBackdrop isDark={isDark} />

      <View
        style={[
          styles.inner,
          { paddingTop: Math.max(insets.top, 14) + 6 },
        ]}
      >
        {/* Minimal Top Header */}
        <View style={styles.headerRow}>
          <View style={styles.brandRow}>
            <View style={[styles.brandDot, { backgroundColor: accent }]} />
            <Text style={[styles.brandText, { color: theme.textPrimary }]}>
              Practice
            </Text>
          </View>

          <View style={styles.headerRight}>
            <ScaleButton
              style={[
                styles.topicPill,
                { backgroundColor: surface, borderColor: border },
              ]}
              onPress={onOpenTopics}
              accessibilityLabel="Filter Maths Topics"
            >
              <Text
                style={[styles.topicPillText, { color: theme.textPrimary }]}
              >
                {topicCount} Topics
              </Text>
            </ScaleButton>

            <ScaleButton
              style={[
                styles.themeBtn,
                { backgroundColor: surface, borderColor: border },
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

        {/* Quiet Editorial Center Hero */}
        <View style={styles.heroBlock}>
          <CharacterMascot size={82} />
          <Text style={[styles.heroTitle, { color: theme.textPrimary }]}>
            Pick your vibe
          </Text>
          <Text style={[styles.heroSub, { color: subtleInk }]}>
            Unlimited PYQs · zero ELO pressure
          </Text>
        </View>

        {/* Two Distinct Tactile Mode Cards */}
        <View style={styles.cardsStack}>
          {/* 1. Solo Practice */}
          <TactileChoiceCard
            bg={soloBg}
            ledge={soloLedge}
            border={soloBorder}
            bevel={soloBevel}
            onPress={() => onSelectMode('solo')}
            accessibilityLabel="Start Solo Practice"
          >
            <View style={styles.cardTopRow}>
              <View
                style={[
                  styles.iconBadge,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.06)'
                      : 'rgba(30,27,24,0.06)',
                    borderColor: soloBorder,
                  },
                ]}
              >
                <User size={18} color={theme.textPrimary} strokeWidth={2.1} />
              </View>

              <View
                style={[
                  styles.arrowCircle,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.06)'
                      : 'rgba(30,27,24,0.06)',
                  },
                ]}
              >
                <ArrowRight
                  size={15}
                  color={theme.textPrimary}
                  strokeWidth={2.4}
                />
              </View>
            </View>

            <View style={styles.cardTextBlock}>
              <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
                Solo Practice
              </Text>
              <Text style={[styles.cardDesc, { color: subtleInk }]}>
                Quiet focus at your own pace
              </Text>
            </View>

            <View
              style={[
                styles.cardFooter,
                {
                  borderTopColor: isDark
                    ? 'rgba(255,255,255,0.07)'
                    : 'rgba(30,27,24,0.08)',
                },
              ]}
            >
              <Text style={[styles.footerMeta, { color: subtleInk }]}>
                {topicCount} topics ready · instant solutions
              </Text>
            </View>
          </TactileChoiceCard>

          {/* 2. Study Group (100+ live rooms, joining 12 others) */}
          <TactileChoiceCard
            bg={groupBg}
            ledge={groupLedge}
            border={groupBorder}
            bevel={groupBevel}
            onPress={() => onSelectMode('group')}
            accessibilityLabel="Join a Study Group room with 12 others"
          >
            <View style={styles.cardTopRow}>
              <View style={styles.groupBadgeRow}>
                <View
                  style={[
                    styles.iconBadge,
                    {
                      backgroundColor: isDark
                        ? 'rgba(91, 174, 126, 0.10)'
                        : 'rgba(46, 107, 76, 0.08)',
                      borderColor: groupBorder,
                    },
                  ]}
                >
                  <Users size={18} color={accent} strokeWidth={2.1} />
                </View>

                <View
                  style={[
                    styles.liveRoomsPill,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255, 255, 255, 0.045)'
                        : 'rgba(30, 27, 24, 0.045)',
                      borderColor: border,
                    },
                  ]}
                >
                  <View
                    style={[styles.liveDot, { backgroundColor: accent }]}
                  />
                  <Text
                    style={[
                      styles.liveRoomsText,
                      { color: isDark ? '#CBD4CE' : '#3E4B44' },
                    ]}
                  >
                    {LIVE_ROOMS_COUNT} live rooms
                  </Text>
                </View>
              </View>

              <View
                style={[styles.arrowCircle, { backgroundColor: accent }]}
              >
                <ArrowRight
                  size={15}
                  color={isDark ? '#0B0F0D' : '#FFFFFF'}
                  strokeWidth={2.5}
                />
              </View>
            </View>

            <View style={styles.cardTextBlock}>
              <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
                Study Group
              </Text>
              <Text style={[styles.cardDesc, { color: subtleInk }]}>
                Join {GROUP_OTHER_PEERS} others · share #question-ids in chat
              </Text>
            </View>

            <View
              style={[
                styles.cardFooter,
                styles.groupFooterRow,
                {
                  borderTopColor: isDark
                    ? 'rgba(255, 255, 255, 0.07)'
                    : 'rgba(30, 27, 24, 0.08)',
                },
              ]}
            >
              <View style={styles.avatarCluster}>
                <PeerAvatarStack
                  theme={theme}
                  ringColor={groupBg}
                  size={23}
                />
                <View
                  style={[
                    styles.moreCountChip,
                    {
                      backgroundColor: isDark ? '#202226' : '#E7E4DE',
                      borderColor: groupBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.moreCountText,
                      { color: theme.textPrimary },
                    ]}
                  >
                    +8
                  </Text>
                </View>
              </View>

              <Text
                style={[
                  styles.footerMetaStrong,
                  { color: isDark ? '#A8C4B4' : '#2E6B4C' },
                ]}
              >
                Room #{GROUP_ROOM_NUMBER} · {GROUP_OTHER_PEERS} solving
              </Text>
            </View>
          </TactileChoiceCard>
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
    paddingBottom: 20,
    justifyContent: 'space-between',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  brandDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  brandText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 20,
    letterSpacing: -0.4,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topicPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  topicPillText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
  },
  themeBtn: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginVertical: 8,
  },
  heroTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 27,
    letterSpacing: -0.7,
    marginTop: 4,
  },
  heroSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13.5,
  },
  cardsStack: {
    gap: 14,
  },
  cardWell: {
    width: '100%',
    borderRadius: 23,
    paddingBottom: 4,
  },
  choiceCard: {
    width: '100%',
    borderRadius: 22,
    borderWidth: 1,
    borderTopWidth: 1.5,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    gap: 14,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  groupBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveRoomsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5.5,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveRoomsText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  arrowCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTextBlock: {
    gap: 3,
  },
  cardTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 21,
    letterSpacing: -0.45,
  },
  cardDesc: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13.5,
    lineHeight: 18,
  },
  cardFooter: {
    borderTopWidth: 1,
    paddingTop: 11,
  },
  groupFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  avatarCluster: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  moreCountChip: {
    height: 23,
    minWidth: 26,
    paddingHorizontal: 5,
    borderRadius: 12,
    borderWidth: 1.5,
    marginLeft: -7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreCountText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 9.5,
    fontVariant: ['tabular-nums'],
  },
  footerMeta: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  footerMetaStrong: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
});
