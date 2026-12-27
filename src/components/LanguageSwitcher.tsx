import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ThemePalette } from '../theme/colors';

export type LangCode = 'HIN' | 'ENG' | 'HING';

const LANGUAGES: LangCode[] = ['HIN', 'ENG', 'HING'];

interface LanguageSwitcherProps {
  selectedLang: LangCode;
  onSelectLang: (lang: LangCode) => void;
  theme: ThemePalette;
  compact?: boolean;
}

/**
 * Smooth spring-sliding segmented control for switching between HIN, ENG, and HING.
 */
export const LanguageSwitcher = React.memo(function LanguageSwitcher({
  selectedLang,
  onSelectLang,
  theme,
  compact = false,
}: LanguageSwitcherProps) {
  const segmentWidth = compact ? 44 : 52;
  const activeIndex = Math.max(0, LANGUAGES.indexOf(selectedLang));
  const [slideX] = useState(
    () => new Animated.Value(activeIndex * segmentWidth)
  );

  useEffect(() => {
    Animated.timing(slideX, {
      toValue: activeIndex * segmentWidth,
      duration: 95,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [activeIndex, segmentWidth, slideX]);

  return (
    <View
      style={[
        styles.track,
        compact && styles.trackCompact,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}
    >
      {/* Smooth sliding pill highlight */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.slidingPill,
          compact && styles.slidingPillCompact,
          {
            width: segmentWidth,
            backgroundColor: theme.activePillBg,
            transform: [{ translateX: slideX }],
          },
        ]}
      />

      {LANGUAGES.map((lang) => {
        const isActive = lang === selectedLang;
        return (
          <TouchableOpacity
            key={lang}
            style={[
              styles.segment,
              { width: segmentWidth },
              compact && styles.segmentCompact,
            ]}
            onPress={() => onSelectLang(lang)}
            delayPressIn={0}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
          >
            <Text
              style={[
                styles.label,
                compact && styles.labelCompact,
                { color: theme.textSecondary },
                isActive && [
                  styles.labelActive,
                  { color: theme.activePillText },
                ],
              ]}
            >
              {lang}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    padding: 4,
    borderWidth: 1,
    position: 'relative',
  },
  trackCompact: {
    borderRadius: 12,
    padding: 3,
  },
  slidingPill: {
    position: 'absolute',
    left: 4,
    top: 4,
    bottom: 4,
    borderRadius: 11,
  },
  slidingPillCompact: {
    left: 3,
    top: 3,
    bottom: 3,
    borderRadius: 9,
  },
  segment: {
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  segmentCompact: {
    paddingVertical: 4.5,
  },
  label: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    letterSpacing: 0.4,
  },
  labelCompact: {
    fontSize: 10.5,
    letterSpacing: 0.3,
  },
  labelActive: {
    fontFamily: 'PlusJakartaSans_700Bold',
  },
});
