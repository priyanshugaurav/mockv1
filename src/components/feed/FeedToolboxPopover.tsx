import React, { useCallback, useEffect, useState } from 'react';
import {
  BackHandler,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SlidersHorizontal, X } from 'lucide-react-native';
import { ThemePalette } from '../../theme/colors';
import { FeedRotationMode } from '../../types/feedCards';
import { LangCode } from '../LanguageSwitcher';
import { hapticLight } from '../../utils/haptics';

interface SegmentOption<T extends string> {
  key: T;
  label: string;
  hint: string;
}

const ROTATION_OPTIONS: SegmentOption<FeedRotationMode>[] = [
  { key: 'mix', label: 'Mix', hint: '2:1 mix' },
  { key: 'pyq', label: 'PYQ', hint: '100% PYQ' },
  { key: 'drills', label: 'Drills', hint: 'Games only' },
];

const LANG_OPTIONS: SegmentOption<LangCode>[] = [
  { key: 'HIN', label: 'HIN', hint: 'हिन्दी' },
  { key: 'ENG', label: 'ENG', hint: 'English' },
  { key: 'HING', label: 'HING', hint: 'Hinglish' },
];

const OPEN_SPRING = {
  damping: 19,
  stiffness: 320,
  mass: 0.72,
};

const CLOSE_EASE = Easing.bezier(0.32, 0, 0.67, 0);
const OPEN_FADE_EASE = Easing.bezier(0.22, 1, 0.36, 1);

const THUMB_SPRING = {
  damping: 23,
  stiffness: 400,
  mass: 0.58,
};

const TRACK_PAD = 3;

interface SegmentedSliderProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (next: T) => void;
  theme: ThemePalette;
}

function SegmentedSlider<T extends string>({
  options,
  value,
  onChange,
  theme,
}: SegmentedSliderProps<T>) {
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.key === value)
  );
  const [trackWidth, setTrackWidth] = useState(0);
  const segWidth =
    trackWidth > TRACK_PAD * 2
      ? (trackWidth - TRACK_PAD * 2) / options.length
      : 0;

  const thumbX = useSharedValue(0);
  const didMeasure = useSharedValue(false);

  useEffect(() => {
    if (segWidth <= 0) return;
    const target = activeIndex * segWidth;
    if (!didMeasure.value) {
      thumbX.value = target;
      didMeasure.value = true;
    } else {
      thumbX.value = withSpring(target, THUMB_SPRING);
    }
  }, [activeIndex, didMeasure, segWidth, thumbX]);

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setTrackWidth((prev) => (Math.abs(prev - w) > 0.5 ? w : prev));
  }, []);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: thumbX.value }],
  }));

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.segmentTrack,
        {
          backgroundColor: theme.isDark
            ? 'rgba(255, 255, 255, 0.045)'
            : 'rgba(30, 27, 24, 0.055)',
          borderColor: theme.isDark
            ? 'rgba(255, 255, 255, 0.07)'
            : 'rgba(30, 27, 24, 0.08)',
        },
      ]}
    >
      {segWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.segmentThumb,
            {
              width: segWidth,
              backgroundColor: theme.accentCrimson,
            },
            thumbStyle,
          ]}
        />
      ) : null}

      {options.map((opt) => {
        const active = opt.key === value;
        return (
          <Pressable
            key={opt.key}
            onPress={() => {
              hapticLight();
              if (opt.key !== value) onChange(opt.key);
            }}
            style={({ pressed }) => [
              styles.segmentBtn,
              pressed && !active && { opacity: 0.65 },
            ]}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text
              style={[
                styles.segmentLabel,
                {
                  color: active ? '#FAF8F4' : theme.textSecondary,
                  fontFamily: active
                    ? 'PlusJakartaSans_700Bold'
                    : 'PlusJakartaSans_600SemiBold',
                },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

interface ToolboxTriggerButtonProps {
  open: boolean;
  theme: ThemePalette;
  onPress: () => void;
}

/**
 * Matching rounded-square trigger button whose SlidersHorizontal icon smoothly
 * rotates and cross-fades into X as the toolbox unfolds beneath it.
 */
export const ToolboxTriggerButton = React.memo(function ToolboxTriggerButton({
  open,
  theme,
  onPress,
}: ToolboxTriggerButtonProps) {
  const progress = useSharedValue(open ? 1 : 0);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    progress.value = open
      ? withSpring(1, OPEN_SPRING)
      : withTiming(0, { duration: 165, easing: CLOSE_EASE });
  }, [open, progress]);

  const idleBg = theme.isDark ? '#18181D' : '#FAF8F4';
  const idleBorder = theme.isDark ? '#2D2C35' : '#D9D1C7';

  const containerStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [idleBg, theme.accentCrimson]
    ),
    borderColor: interpolateColor(
      progress.value,
      [0, 1],
      [idleBorder, theme.accentCrimson]
    ),
    transform: [{ scale: pressScale.value }],
  }));

  const slidersStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.55], [1, 0], Extrapolation.CLAMP),
    transform: [
      { rotate: `${interpolate(progress.value, [0, 1], [0, 90])}deg` },
      {
        scale: interpolate(
          progress.value,
          [0, 1],
          [1, 0.55],
          Extrapolation.CLAMP
        ),
      },
    ],
  }));

  const closeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.35, 1], [0, 1], Extrapolation.CLAMP),
    transform: [
      { rotate: `${interpolate(progress.value, [0, 1], [-90, 0])}deg` },
      {
        scale: interpolate(
          progress.value,
          [0, 1],
          [0.55, 1],
          Extrapolation.CLAMP
        ),
      },
    ],
  }));

  const handlePressIn = useCallback(() => {
    pressScale.set(withTiming(0.9, { duration: 70 }));
  }, [pressScale]);

  const handlePressOut = useCallback(() => {
    pressScale.set(withSpring(1, { damping: 16, stiffness: 420 }));
  }, [pressScale]);

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={() => {
        hapticLight();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      accessibilityLabel={
        open
          ? 'Close feed mode and language toolbox'
          : 'Open feed mode and language toolbox'
      }
      hitSlop={6}
    >
      <Animated.View style={[styles.triggerBox, containerStyle]}>
        <Animated.View style={[styles.iconLayer, slidersStyle]}>
          <SlidersHorizontal
            size={15.5}
            color={theme.textPrimary}
            strokeWidth={2.2}
          />
        </Animated.View>
        <Animated.View style={[styles.iconLayer, closeStyle]}>
          <X size={16} color="#FAF8F4" strokeWidth={2.4} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
});

interface FeedToolboxBackdropProps {
  open: boolean;
  theme: ThemePalette;
  onClose: () => void;
}

/**
 * Smoothly fading full-screen dismiss scrim sitting beneath the top header.
 */
export const FeedToolboxBackdrop = React.memo(function FeedToolboxBackdrop({
  open,
  theme,
  onClose,
}: FeedToolboxBackdropProps) {
  const opacity = useSharedValue(open ? 1 : 0);

  useEffect(() => {
    opacity.value = open
      ? withTiming(1, { duration: 175, easing: OPEN_FADE_EASE })
      : withTiming(0, { duration: 145, easing: CLOSE_EASE });
  }, [open, opacity]);

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      pointerEvents={open ? 'auto' : 'none'}
      style={[
        StyleSheet.absoluteFill,
        styles.backdrop,
        {
          backgroundColor: theme.isDark
            ? 'rgba(5, 5, 8, 0.42)'
            : 'rgba(30, 27, 24, 0.14)',
        },
        scrimStyle,
      ]}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => {
          hapticLight();
          onClose();
        }}
        accessibilityLabel="Close toolbox"
      />
    </Animated.View>
  );
});

interface FeedToolboxPopoverProps {
  open: boolean;
  theme: ThemePalette;
  rotationMode: FeedRotationMode;
  language: LangCode;
  onChangeRotationMode: (next: FeedRotationMode) => void;
  onLanguageChange: (next: LangCode) => void;
  onClose: () => void;
}

/**
 * UI-thread Reanimated popover that unfolds downward from the top-right trigger
 * button with damped spring physics, staggered inner sections, and gliding
 * terracotta thumbs. Switching modes or languages keeps it open so users can
 * dial both controls effortlessly before dismissing.
 */
export const FeedToolboxPopover = React.memo(function FeedToolboxPopover({
  open,
  theme,
  rotationMode,
  language,
  onChangeRotationMode,
  onLanguageChange,
  onClose,
}: FeedToolboxPopoverProps) {
  const progress = useSharedValue(open ? 1 : 0);
  const fade = useSharedValue(open ? 1 : 0);

  useEffect(() => {
    if (open) {
      progress.value = withSpring(1, OPEN_SPRING);
      fade.value = withTiming(1, { duration: 135, easing: OPEN_FADE_EASE });
    } else {
      progress.value = withTiming(0, { duration: 165, easing: CLOSE_EASE });
      fade.value = withTiming(0, { duration: 120, easing: CLOSE_EASE });
    }
  }, [fade, open, progress]);

  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose, open]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [
      { translateY: interpolate(progress.value, [0, 1], [-10, 0]) },
      { scaleX: interpolate(progress.value, [0, 1], [0.88, 1]) },
      { scaleY: interpolate(progress.value, [0, 1], [0.76, 1]) },
    ],
  }));

  const modeSectionStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      fade.value,
      [0, 0.25, 1],
      [0, 0.45, 1],
      Extrapolation.CLAMP
    ),
    transform: [
      {
        translateY: interpolate(
          fade.value,
          [0, 1],
          [5, 0],
          Extrapolation.CLAMP
        ),
      },
    ],
  }));

  const langSectionStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      fade.value,
      [0, 0.45, 1],
      [0, 0.2, 1],
      Extrapolation.CLAMP
    ),
    transform: [
      {
        translateY: interpolate(
          fade.value,
          [0, 1],
          [9, 0],
          Extrapolation.CLAMP
        ),
      },
    ],
  }));

  const activeModeHint =
    ROTATION_OPTIONS.find((o) => o.key === rotationMode)?.hint ?? '';
  const activeLangHint =
    LANG_OPTIONS.find((o) => o.key === language)?.hint ?? '';

  return (
    <Animated.View
      pointerEvents={open ? 'auto' : 'none'}
      style={[
        styles.popover,
        {
          backgroundColor: theme.isDark ? '#1A1920' : '#FAF8F4',
          borderColor: theme.isDark ? '#32303B' : '#D9D1C7',
        },
        cardStyle,
      ]}
    >
      <Animated.View style={[styles.section, modeSectionStyle]}>
        <View style={styles.eyebrowRow}>
          <Text style={[styles.eyebrow, { color: theme.textMuted }]}>
            FEED MODE
          </Text>
          <Text
            style={[
              styles.hintText,
              {
                color: theme.isDark
                  ? 'rgba(247, 245, 242, 0.56)'
                  : 'rgba(30, 27, 24, 0.54)',
              },
            ]}
          >
            {activeModeHint}
          </Text>
        </View>
        <SegmentedSlider
          options={ROTATION_OPTIONS}
          value={rotationMode}
          onChange={onChangeRotationMode}
          theme={theme}
        />
      </Animated.View>

      <View
        style={[
          styles.divider,
          {
            backgroundColor: theme.isDark
              ? 'rgba(255, 255, 255, 0.08)'
              : 'rgba(30, 27, 24, 0.08)',
          },
        ]}
      />

      <Animated.View style={[styles.section, langSectionStyle]}>
        <View style={styles.eyebrowRow}>
          <Text style={[styles.eyebrow, { color: theme.textMuted }]}>
            LANGUAGE
          </Text>
          <Text
            style={[
              styles.hintText,
              {
                color: theme.isDark
                  ? 'rgba(247, 245, 242, 0.56)'
                  : 'rgba(30, 27, 24, 0.54)',
              },
            ]}
          >
            {activeLangHint}
          </Text>
        </View>
        <SegmentedSlider
          options={LANG_OPTIONS}
          value={language}
          onChange={onLanguageChange}
          theme={theme}
        />
      </Animated.View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  triggerBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconLayer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    zIndex: 18,
  },
  popover: {
    position: 'absolute',
    top: 44,
    right: 20,
    width: 252,
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    gap: 11,
    zIndex: 40,
    transformOrigin: 'top right',
  },
  section: {
    gap: 7,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 1,
  },
  eyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.2,
  },
  hintText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  segmentTrack: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 11,
    borderWidth: 1,
    padding: TRACK_PAD,
  },
  segmentThumb: {
    position: 'absolute',
    left: TRACK_PAD,
    top: TRACK_PAD,
    bottom: TRACK_PAD,
    borderRadius: 8,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentLabel: {
    fontSize: 12,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
});
