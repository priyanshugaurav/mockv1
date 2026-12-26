import React, { useEffect, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  LayoutChangeEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import {
  FeedIcon,
  HomeIcon,
  MistakesIcon,
  ShieldIcon,
  UserIcon,
} from './icons/NavIcons';
import { ThemePalette } from '../theme/colors';

export type TabId = 'home' | 'feed' | 'rank' | 'mistakes' | 'profile';

interface TabItem {
  id: TabId;
  label: string;
  isHero?: boolean;
  renderIcon: (props: {
    color: string;
    size: number;
    filled: boolean;
    cutoutColor: string;
  }) => React.ReactNode;
}

const TABS: TabItem[] = [
  {
    id: 'home',
    label: 'HOME',
    renderIcon: ({ color, size, filled, cutoutColor }) => (
      <HomeIcon
        color={color}
        size={size}
        strokeWidth={1.85}
        filled={filled}
        cutoutColor={cutoutColor}
      />
    ),
  },
  {
    id: 'feed',
    label: 'FEED',
    renderIcon: ({ color, size, filled, cutoutColor }) => (
      <FeedIcon
        color={color}
        size={size}
        strokeWidth={1.85}
        filled={filled}
        cutoutColor={cutoutColor}
      />
    ),
  },
  {
    id: 'rank',
    label: 'RANK',
    isHero: true,
    renderIcon: ({ color, size, filled, cutoutColor }) => (
      <ShieldIcon
        color={color}
        size={size}
        strokeWidth={1.95}
        filled={filled}
        cutoutColor={cutoutColor}
      />
    ),
  },
  {
    id: 'mistakes',
    label: 'MISTAKES',
    renderIcon: ({ color, size, filled, cutoutColor }) => (
      <MistakesIcon
        color={color}
        size={size}
        strokeWidth={1.85}
        filled={filled}
        cutoutColor={cutoutColor}
      />
    ),
  },
  {
    id: 'profile',
    label: 'PROFILE',
    renderIcon: ({ color, size, filled, cutoutColor }) => (
      <UserIcon
        color={color}
        size={size}
        strokeWidth={1.85}
        filled={filled}
        cutoutColor={cutoutColor}
      />
    ),
  },
];

const CREST_WIDTH = 56;
const TRANSITION_MS = 125;

interface NavTabButtonProps {
  tab: TabItem;
  isActive: boolean;
  badgeCount?: number;
  onPress: () => void;
  theme: ThemePalette;
}

function NavTabButton({
  tab,
  isActive,
  badgeCount = 0,
  onPress,
  theme,
}: NavTabButtonProps) {
  const [activeAnim] = useState(() => new Animated.Value(isActive ? 1 : 0));

  useEffect(() => {
    Animated.timing(activeAnim, {
      toValue: isActive ? 1 : 0,
      duration: TRANSITION_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [isActive, activeAnim]);

  const iconTranslateY = activeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -2],
  });

  const iconScale = activeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1.07],
  });

  const tint = isActive
    ? theme.textPrimary
    : tab.isHero
      ? theme.textSecondary
      : theme.textMuted;

  const iconSize = tab.isHero ? 25 : 22;

  return (
    <TouchableOpacity
      style={styles.tabItem}
      activeOpacity={0.72}
      delayPressIn={0}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: isActive }}
      accessibilityLabel={tab.label}
    >
      <Animated.View
        style={[
          styles.iconSlot,
          tab.isHero && styles.iconSlotHero,
          {
            transform: [{ translateY: iconTranslateY }, { scale: iconScale }],
          },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[styles.activeAura, { opacity: activeAnim }]}
        >
          <Svg width={44} height={44}>
            <Defs>
              <RadialGradient id={`tabAura-${tab.id}`} cx="50%" cy="50%" r="50%">
                <Stop
                  offset="0%"
                  stopColor={theme.accentCrimson}
                  stopOpacity={theme.isDark ? '0.24' : '0.15'}
                />
                <Stop
                  offset="100%"
                  stopColor={theme.accentCrimson}
                  stopOpacity="0"
                />
              </RadialGradient>
            </Defs>
            <Circle cx="22" cy="22" r="22" fill={`url(#tabAura-${tab.id})`} />
          </Svg>
        </Animated.View>

        {tab.renderIcon({
          color: tint,
          size: iconSize,
          filled: isActive,
          cutoutColor: theme.bgEdge,
        })}

        {badgeCount > 0 ? (
          <View
            pointerEvents="none"
            style={[
              styles.terracottaDot,
              {
                backgroundColor: theme.accentCrimson,
                borderColor: theme.bgEdge,
              },
            ]}
          >
            <Text style={styles.terracottaDotText}>
              {badgeCount > 9 ? '9+' : badgeCount}
            </Text>
          </View>
        ) : null}
      </Animated.View>

      <Text
        style={[
          styles.tabLabel,
          { color: tint },
          tab.isHero && !isActive && styles.tabLabelHero,
          isActive && styles.tabLabelActive,
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.78}
      >
        {tab.label}
      </Text>
    </TouchableOpacity>
  );
}

interface FloatingBottomNavProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  theme: ThemePalette;
  mistakesCount?: number;
}

/**
 * Refined pill-free 5-tab hairline notch bottom navigation bar matching the warm
 * parchment editorial aesthetic, with fast (<150ms) transitions and center hero Rank crest.
 */
export function FloatingBottomNav({
  activeTab,
  onTabChange,
  theme,
  mistakesCount = 3,
}: FloatingBottomNavProps) {
  const insets = useSafeAreaInsets();
  const initialWidth = Math.min(410, Dimensions.get('window').width - 28);
  const [rowWidth, setRowWidth] = useState(initialWidth);

  const activeIndex = Math.max(
    0,
    TABS.findIndex((t) => t.id === activeTab)
  );
  const tabSlotWidth = rowWidth / TABS.length;
  const targetOffset =
    tabSlotWidth * activeIndex + tabSlotWidth / 2 - CREST_WIDTH / 2;

  const [crestX] = useState(() => new Animated.Value(targetOffset));

  useEffect(() => {
    Animated.timing(crestX, {
      toValue: targetOffset,
      duration: TRANSITION_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [targetOffset, crestX]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - rowWidth) > 1) {
      setRowWidth(w);
    }
  };

  return (
    <View
      style={[
        styles.wrapper,
        { paddingBottom: Math.max(insets.bottom, 10) },
      ]}
    >
      <View style={styles.innerContainer} onLayout={handleLayout}>
        <View style={styles.horizonTrack}>
          <View
            style={[
              styles.horizonLine,
              {
                backgroundColor: theme.border,
                opacity: theme.isDark ? 0.55 : 0.75,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.crestMarker,
              { transform: [{ translateX: crestX }] },
            ]}
            pointerEvents="none"
          >
            <Svg width={CREST_WIDTH} height={15} viewBox="0 0 76 16">
              <Defs>
                <LinearGradient id="crestFade" x1="0%" y1="0%" x2="100%" y2="0%">
                  <Stop offset="0%" stopColor={theme.textPrimary} stopOpacity="0" />
                  <Stop offset="25%" stopColor={theme.textPrimary} stopOpacity="0.95" />
                  <Stop offset="75%" stopColor={theme.textPrimary} stopOpacity="0.95" />
                  <Stop offset="100%" stopColor={theme.textPrimary} stopOpacity="0" />
                </LinearGradient>
              </Defs>

              <Path
                d="M2 13 L24 13 L38 2 L52 13 L74 13"
                fill="none"
                stroke="url(#crestFade)"
                strokeWidth={1.8}
                strokeLinejoin="miter"
                strokeMiterlimit={4}
              />

              <Polygon
                points="38,7.5 41.5,11 38,14.5 34.5,11"
                fill={theme.accentCrimson}
              />
            </Svg>
          </Animated.View>
        </View>

        <View style={styles.tabRow}>
          {TABS.map((tab) => (
            <NavTabButton
              key={tab.id}
              tab={tab}
              isActive={tab.id === activeTab}
              badgeCount={tab.id === 'mistakes' ? mistakesCount : 0}
              onPress={() => onTabChange(tab.id)}
              theme={theme}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  innerContainer: {
    width: '100%',
    maxWidth: 410,
  },
  horizonTrack: {
    width: '100%',
    height: 15,
    justifyContent: 'flex-end',
    position: 'relative',
    marginBottom: 4,
  },
  horizonLine: {
    width: '100%',
    height: 1,
    marginBottom: 2.5,
  },
  crestMarker: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: CREST_WIDTH,
    height: 15,
  },
  tabRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 2,
    gap: 3,
  },
  iconSlot: {
    minWidth: 28,
    minHeight: 28,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconSlotHero: {
    transform: [{ translateY: -1 }],
  },
  activeAura: {
    position: 'absolute',
    top: -8,
    left: -8,
    width: 44,
    height: 44,
  },
  terracottaDot: {
    position: 'absolute',
    top: -2,
    right: -6,
    minWidth: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    paddingHorizontal: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  terracottaDotText: {
    color: '#FAF8F4',
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 8,
    lineHeight: 10,
    fontVariant: ['tabular-nums'],
  },
  tabLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 9.5,
    lineHeight: 14,
    letterSpacing: 0.7,
    textAlign: 'center',
  },
  tabLabelHero: {
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  tabLabelActive: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
});
