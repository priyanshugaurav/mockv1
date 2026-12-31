import React, { useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { ThemePalette } from '../theme/colors';
import { hapticLight, hapticMedium } from '../utils/haptics';

interface SlideToPracticeProps {
  onStart: () => void;
  theme: ThemePalette;
  topicCount?: number;
  language?: string;
  isActive?: boolean;
}

/**
 * Full-width tactile Home CTA matching RankScreen's "Play Match" button
 * geometry, depth ledge, spring press physics, and muted accent contrast
 * in Home's warm terracotta theme.
 */
export const SlideToPractice = React.memo(function SlideToPractice({
  onStart,
  theme,
}: SlideToPracticeProps) {
  const { height: screenHeight } = useWindowDimensions();
  const isCompact = screenHeight < 740;
  const isDark = theme.isDark;
  const [ctaPress] = useState(() => new Animated.Value(0));

  const ctaTranslateY = ctaPress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 3.5],
  });

  const wellBg = isDark ? '#3D1D1A' : '#5A2A26';
  const btnBg = isDark ? '#6B3631' : '#8A453E';
  const btnBorder = isDark
    ? 'rgba(186, 98, 89, 0.35)'
    : 'rgba(148, 76, 68, 0.45)';
  const ink = '#F7F3EE';

  return (
    <View style={[styles.playWell, { backgroundColor: wellBg }]}>
      <Animated.View style={{ transform: [{ translateY: ctaTranslateY }] }}>
        <Pressable
          onPressIn={() => {
            hapticLight();
            Animated.timing(ctaPress, {
              toValue: 1,
              duration: 50,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }).start();
          }}
          onPressOut={() => {
            Animated.spring(ctaPress, {
              toValue: 0,
              damping: 12,
              stiffness: 380,
              useNativeDriver: true,
            }).start();
          }}
          onPress={() => {
            hapticMedium();
            onStart();
          }}
          style={[
            styles.playBtn,
            isCompact && styles.playBtnCompact,
            {
              backgroundColor: btnBg,
              borderColor: btnBorder,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Start Playing and open mode lobby"
        >
          <Text style={[styles.playBtnText, { color: ink }]}>
            Start Playing
          </Text>
          <ArrowRight size={17} color={ink} strokeWidth={2.5} />
        </Pressable>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  playWell: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 17,
    paddingBottom: 4,
  },
  playBtn: {
    width: '100%',
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  playBtnCompact: {
    height: 48,
  },
  playBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15,
    letterSpacing: 0.2,
  },
});
