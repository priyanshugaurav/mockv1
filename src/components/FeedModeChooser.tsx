import React, { useCallback, useEffect, useId } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { ArrowLeft, ArrowRight, User } from 'lucide-react-native';
import { CharacterMascot } from './CharacterMascot';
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
  onExit?: () => void;
}

/**
 * Pure radial-lit Knight medallion matching Calc Blitz & Home's DottedStatsRing:
 * soft RadialGradient stage, grounded floor shadow ellipse, crisp circular
 * track & terracotta accent arc with glowing tip dot.
 */
const PracticeMedallion = React.memo(function PracticeMedallion({
  theme,
  size,
  accentColor,
  children,
}: {
  theme: ThemePalette;
  size: number;
  accentColor: string;
  children: React.ReactNode;
}) {
  const rawUid = useId();
  const gradId = `pracGlow-${rawUid.replace(/[^a-zA-Z0-9]/g, '')}`;
  const center = size / 2;
  const strokeWidth = 4;
  const radius = center - strokeWidth - 5;
  const medallionRadius = radius - 7;
  const circumference = 2 * Math.PI * radius;
  const progress = 0.72;
  const strokeDashoffset = circumference * (1 - progress);

  const tipAngle = progress * 2 * Math.PI - Math.PI / 2;
  const tipX = center + radius * Math.cos(tipAngle);
  const tipY = center + radius * Math.sin(tipAngle);

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg
        width={size}
        height={size}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={gradId} cx="50%" cy="46%" r="55%">
            <Stop
              offset="0%"
              stopColor={theme.medallionCenter}
              stopOpacity="1"
            />
            <Stop
              offset="100%"
              stopColor={theme.medallionEdge}
              stopOpacity="1"
            />
          </RadialGradient>
        </Defs>

        <Circle
          cx={center}
          cy={center}
          r={medallionRadius}
          fill={`url(#${gradId})`}
          stroke={theme.border}
          strokeWidth={1}
        />

        <Ellipse
          cx={center}
          cy={center + medallionRadius * 0.62}
          rx={medallionRadius * 0.38}
          ry={Math.max(4, medallionRadius * 0.085)}
          fill={theme.isDark ? '#060508' : '#C9BFB2'}
          opacity={theme.isDark ? 0.62 : 0.42}
        />

        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={theme.track}
          strokeWidth={strokeWidth}
        />

        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={accentColor}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference}`}
          strokeDashoffset={`${strokeDashoffset}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${center} ${center})`}
        />

        <Circle
          cx={tipX}
          cy={tipY}
          r={strokeWidth * 1.9}
          fill={accentColor}
          opacity={0.18}
        />
        <Circle cx={tipX} cy={tipY} r={strokeWidth * 0.95} fill={accentColor} />
      </Svg>

      {children}
    </View>
  );
});

/**
 * Subtle concentric live-room pulse rings softly clipped inside the top-right
 * corner of the Study Group keycap card (mirroring Calc Blitz's etched mark).
 */
const RoomSignalMark = React.memo(function RoomSignalMark({
  ink,
  accent,
}: {
  ink: string;
  accent: string;
}) {
  return (
    <Svg
      width={112}
      height={112}
      viewBox="0 0 112 112"
      style={styles.roomMark}
      pointerEvents="none"
    >
      <Circle
        cx={78}
        cy={34}
        r={52}
        fill="none"
        stroke={ink}
        strokeOpacity={0.055}
        strokeWidth={1.2}
      />
      <Circle
        cx={78}
        cy={34}
        r={35}
        fill="none"
        stroke={ink}
        strokeOpacity={0.075}
        strokeWidth={1.2}
      />
      <Circle
        cx={78}
        cy={34}
        r={18}
        fill={accent}
        fillOpacity={0.08}
        stroke={accent}
        strokeOpacity={0.22}
        strokeWidth={1.2}
      />
    </Svg>
  );
});

interface KeycapCardProps {
  children: React.ReactNode;
  bg: string;
  ledge: string;
  border: string;
  variant: 'hero' | 'compact';
  onPress: () => void;
  accessibilityLabel: string;
}

const KeycapCard = React.memo(function KeycapCard({
  children,
  bg,
  ledge,
  border,
  variant,
  onPress,
  accessibilityLabel,
}: KeycapCardProps) {
  const pressSV = useSharedValue(0);
  const depth = variant === 'hero' ? 4.5 : 3.5;

  const faceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pressSV.value * depth }],
  }));

  const handlePressIn = useCallback(() => {
    pressSV.set(withTiming(1, { duration: 42 }));
  }, [pressSV]);

  const handlePressOut = useCallback(() => {
    pressSV.set(withSpring(0, { damping: 18, stiffness: 420 }));
  }, [pressSV]);

  const handlePress = useCallback(() => {
    hapticLight();
    onPress();
  }, [onPress]);

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <View
        style={[
          variant === 'hero' ? styles.heroWell : styles.compactWell,
          { backgroundColor: ledge },
        ]}
      >
        <Animated.View
          style={[
            variant === 'hero' ? styles.heroFace : styles.compactFace,
            { backgroundColor: bg, borderColor: border },
            faceStyle,
          ]}
        >
          {children}
        </Animated.View>
      </View>
    </Pressable>
  );
});

/**
 * Practice mode entry hub unified with Calc Blitz & Home's visual language:
 * pure radial-lit Knight medallion + grounded 3D physical keyWell cards
 * (inverted hero Study Group card + calm matte Solo Practice card).
 */
export const FeedModeChooser = React.memo(function FeedModeChooser({
  theme,
  isDark,
  topicCount,
  onToggleTheme,
  onOpenTopics,
  onSelectMode,
  onExit,
}: FeedModeChooserProps) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const isCompact = screenHeight < 710;
  const mascotFloatY = useSharedValue(0);

  useEffect(() => {
    mascotFloatY.set(
      withRepeat(
        withSequence(
          withTiming(-4, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );
  }, [mascotFloatY]);

  const mascotFloatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: mascotFloatY.value }],
  }));

  const accent = theme.accentCrimson;

  // Featured Study Group: matte obsidian card (calm dark minimalism) with crisp inverted Join Room pill
  const groupBg = isDark ? '#1D1C22' : '#FAF8F4';
  const groupLedge = isDark ? '#0B0A0E' : '#CBC2B6';
  const groupBorder = isDark ? '#2E2C36' : '#DDD5C9';
  const groupInk = theme.textPrimary;
  const groupMuted = theme.textSecondary;
  const groupDivider = isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(30, 27, 24, 0.08)';
  const joinPillBg = isDark ? '#EFECE6' : '#1E1B18';
  const joinPillText = isDark ? '#141215' : '#FAF8F4';

  // Secondary Solo Practice: quieter recessed matte keycap
  const soloBg = isDark ? '#15141A' : '#F3EFE9';
  const soloLedge = isDark ? '#0A090D' : '#CFC6BA';
  const soloBorder = isDark ? '#27252E' : '#DDD5C9';
  const soloMuted = theme.textMuted;

  const heroRingSize = isCompact ? 150 : 176;
  const mascotSize = Math.round(heroRingSize * 0.66);

  return (
    <View style={styles.root}>
      <View
        style={[
          styles.inner,
          { paddingTop: Math.max(insets.top, 12) + 6 },
        ]}
      >
        {/* Minimal airy header matching Calc Blitz */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            {onExit ? (
              <ScaleButton
                style={styles.bareBackBtn}
                onPress={onExit}
                accessibilityLabel="Back to Home"
              >
                <ArrowLeft size={19} color={theme.textPrimary} strokeWidth={2.2} />
              </ScaleButton>
            ) : null}
            <Text style={[styles.brandText, { color: theme.textPrimary }]}>
              Practice
            </Text>
          </View>

          <View style={styles.headerRight}>
            <ScaleButton
              style={styles.bareHeaderAction}
              onPress={onOpenTopics}
              accessibilityLabel="Filter Maths Topics"
            >
              <Text
                style={[styles.bareActionText, { color: theme.textSecondary }]}
              >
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

        {/* Centered Pure Home/Calc-Blitz Knight Medallion */}
        <View style={styles.heroStage}>
          <PracticeMedallion
            theme={theme}
            size={heroRingSize}
            accentColor={accent}
          >
            <Animated.View style={mascotFloatStyle}>
              <CharacterMascot size={mascotSize} />
            </Animated.View>
          </PracticeMedallion>

          <View style={styles.liveCountLine}>
            <View style={[styles.liveDot, { backgroundColor: accent }]} />
            <Text style={[styles.liveCountText, { color: theme.textSecondary }]}>
              {ACTIVE_STUDYING_COUNT.toLocaleString('en-US')}+ studying across{' '}
              {LIVE_ROOMS_COUNT} live rooms
            </Text>
          </View>

          <Text style={[styles.heroTitle, { color: theme.textPrimary }]}>
            How do you want to drill?
          </Text>
        </View>

        {/* Grounded 3D Physical Keycap Deck */}
        <View style={styles.cardsStack}>
          {/* Featured Inverted Card: Study Group */}
          <KeycapCard
            bg={groupBg}
            ledge={groupLedge}
            border={groupBorder}
            variant="hero"
            onPress={() => onSelectMode('group')}
            accessibilityLabel="Join Study Group Room 142 with 12 others"
          >
            <RoomSignalMark ink={groupInk} accent={accent} />

            <View style={styles.groupTopRow}>
              <PeerAvatarStack
                theme={theme}
                ringColor={groupBg}
                size={29}
              />

              <View style={styles.liveRoomMeta}>
                <View style={[styles.liveDot, { backgroundColor: accent }]} />
                <Text style={[styles.liveRoomLabel, { color: groupMuted }]}>
                  {LIVE_ROOMS_COUNT} live rooms
                </Text>
              </View>
            </View>

            <View style={styles.groupBody}>
              <Text style={[styles.groupTitle, { color: groupInk }]}>
                Study Group
              </Text>
              <Text style={[styles.groupDesc, { color: groupMuted }]}>
                Join {GROUP_OTHER_PEERS} others solving live · share questions
                in chat
              </Text>
            </View>

            <View
              style={[
                styles.groupFooter,
                { borderTopColor: groupDivider },
              ]}
            >
              <Text style={[styles.roomTagText, { color: groupMuted }]}>
                Room #{GROUP_ROOM_NUMBER} open
              </Text>

              <View style={[styles.joinCta, { backgroundColor: joinPillBg }]}>
                <Text style={[styles.joinCtaText, { color: joinPillText }]}>
                  Join Room
                </Text>
                <ArrowRight size={13.5} color={joinPillText} strokeWidth={2.6} />
              </View>
            </View>
          </KeycapCard>

          {/* Compact Matte 3D Card: Solo Practice */}
          <KeycapCard
            bg={soloBg}
            ledge={soloLedge}
            border={soloBorder}
            variant="compact"
            onPress={() => onSelectMode('solo')}
            accessibilityLabel="Start Solo Practice"
          >
            <View style={styles.soloLeft}>
              <View
                style={[
                  styles.soloIconWell,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255, 255, 255, 0.05)'
                      : 'rgba(30, 27, 24, 0.055)',
                    borderColor: isDark
                      ? 'rgba(255, 255, 255, 0.08)'
                      : 'rgba(30, 27, 24, 0.08)',
                  },
                ]}
              >
                <User size={17} color={theme.textPrimary} strokeWidth={2.1} />
              </View>

              <View style={styles.soloTextCol}>
                <Text style={[styles.soloTitle, { color: theme.textPrimary }]}>
                  Solo Practice
                </Text>
                <Text style={[styles.soloDesc, { color: soloMuted }]}>
                  Own pace · {topicCount} topics ready
                </Text>
              </View>
            </View>

            <View style={styles.soloAction}>
              <Text
                style={[styles.soloActionText, { color: theme.textSecondary }]}
              >
                Start
              </Text>
              <View
                style={[
                  styles.soloArrowCircle,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255, 255, 255, 0.07)'
                      : 'rgba(30, 27, 24, 0.06)',
                  },
                ]}
              >
                <ArrowRight
                  size={15}
                  color={theme.textPrimary}
                  strokeWidth={2.3}
                />
              </View>
            </View>
          </KeycapCard>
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
    paddingHorizontal: 22,
    paddingBottom: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 38,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bareBackBtn: {
    height: 36,
    paddingRight: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.6,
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

  // PURE KNIGHT MEDALLION HERO
  heroStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 6,
  },
  liveCountLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveCountText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    letterSpacing: -0.1,
    fontVariant: ['tabular-nums'],
  },
  heroTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 26,
    letterSpacing: -0.75,
    textAlign: 'center',
    marginTop: 4,
  },

  // GROUNDED 3D KEYCAP DECK
  cardsStack: {
    gap: 12,
  },
  heroWell: {
    width: '100%',
    borderRadius: 23,
    paddingBottom: 5,
  },
  heroFace: {
    width: '100%',
    borderRadius: 21,
    borderWidth: 1,
    paddingHorizontal: 19,
    paddingTop: 18,
    paddingBottom: 15,
    gap: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  roomMark: {
    position: 'absolute',
    right: -14,
    top: -12,
  },
  compactWell: {
    width: '100%',
    borderRadius: 20,
    paddingBottom: 4,
  },
  compactFace: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  groupTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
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
    gap: 3,
    zIndex: 2,
  },
  groupTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.5,
  },
  groupDesc: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
    lineHeight: 18,
  },
  groupFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    zIndex: 2,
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
    gap: 12,
    minWidth: 0,
  },
  soloIconWell: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soloTextCol: {
    flex: 1,
    gap: 1.5,
    minWidth: 0,
  },
  soloTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    letterSpacing: -0.3,
  },
  soloDesc: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  soloAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  soloActionText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
  },
  soloArrowCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
