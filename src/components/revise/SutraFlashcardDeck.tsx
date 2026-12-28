import React, { useCallback, useMemo, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, RotateCcw } from 'lucide-react-native';
import { MathText } from '../MathText';
import {
  FORMULA_CATEGORIES,
  FormulaCategory,
  SUTRA_FORMULAS,
} from '../../data/sutraFormulas';
import { ThemePalette } from '../../theme/colors';
import { hapticError, hapticLight, hapticSuccess } from '../../utils/haptics';

interface SutraFlashcardDeckProps {
  theme: ThemePalette;
  masteredIds: string[];
  onSetMastered: (formulaId: string, mastered: boolean) => void;
}

/**
 * Interactive Sutra Flashcard Deck:
 * - Progress bar "{mastered} / {total} Mastered"
 * - Topic filter chips (All, Arithmetic, Algebra, Trig, Geometry, Mensuration)
 * - Tap to flip between concept prompt and MathText formula + shortcut + trap
 * - Swipe left ("Again") or right ("Got It"), or use the dual bottom buttons
 */
export function SutraFlashcardDeck({
  theme,
  masteredIds,
  onSetMastered,
}: SutraFlashcardDeckProps) {
  const [category, setCategory] = useState<FormulaCategory>('All');
  const [cursor, setCursor] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [dragX] = useState(() => new Animated.Value(0));

  const filtered = useMemo(() => {
    if (category === 'All') return SUTRA_FORMULAS;
    return SUTRA_FORMULAS.filter((f) => f.category === category);
  }, [category]);

  const safeIdx = filtered.length > 0 ? cursor % filtered.length : 0;
  const activeCard = filtered[safeIdx];
  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);
  const totalMastered = masteredIds.length;
  const progressPct = Math.round((totalMastered / SUTRA_FORMULAS.length) * 100);

  const isDark = theme.isDark;
  const surface = isDark ? 'rgba(20, 20, 24, 0.86)' : 'rgba(250, 248, 244, 0.92)';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(30,27,24,0.09)';
  const emerald = isDark ? '#4C9A7A' : '#2D6E52';
  const crimson = isDark ? '#C86D63' : '#9E473D';

  const commitGrade = useCallback(
    (gotIt: boolean) => {
      if (!activeCard) return;
      if (gotIt) hapticSuccess();
      else hapticError();
      onSetMastered(activeCard.id, gotIt);

      Animated.timing(dragX, {
        toValue: gotIt ? 360 : -360,
        duration: 180,
        useNativeDriver: true,
      }).start(() => {
        dragX.setValue(0);
        setFlipped(false);
        setCursor((prev) => prev + 1);
      });
    },
    [activeCard, dragX, onSetMastered]
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gs) =>
          Math.abs(gs.dx) > 12 && Math.abs(gs.dx) > Math.abs(gs.dy),
        onPanResponderMove: (_, gs) => {
          dragX.setValue(gs.dx);
        },
        onPanResponderRelease: (_, gs) => {
          if (gs.dx > 90 || gs.vx > 0.65) {
            commitGrade(true);
          } else if (gs.dx < -90 || gs.vx < -0.65) {
            commitGrade(false);
          } else {
            Animated.spring(dragX, {
              toValue: 0,
              damping: 16,
              stiffness: 260,
              useNativeDriver: true,
            }).start();
          }
        },
      }),
    [commitGrade, dragX]
  );

  const rotate = dragX.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: ['-7deg', '0deg', '7deg'],
  });

  const isMastered = activeCard ? masteredSet.has(activeCard.id) : false;

  return (
    <View style={styles.container}>
      {/* Compact mastery progress bar */}
      <View style={styles.progressHeader}>
        <Text style={[styles.progressLabel, { color: theme.textSecondary }]}>
          {`${totalMastered} / ${SUTRA_FORMULAS.length} Mastered`}
        </Text>
        <Text style={[styles.progressPct, { color: emerald }]}>
          {`${progressPct}%`}
        </Text>
      </View>
      <View
        style={[
          styles.progressTrack,
          {
            backgroundColor: isDark
              ? 'rgba(255,255,255,0.08)'
              : 'rgba(30,27,24,0.09)',
          },
        ]}
      >
        <View
          style={[
            styles.progressFill,
            { width: `${progressPct}%`, backgroundColor: emerald },
          ]}
        />
      </View>

      {/* Topic filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
        style={styles.chipScroll}
      >
        {FORMULA_CATEGORIES.map((cat) => {
          const active = cat === category;
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => {
                hapticLight();
                setCategory(cat);
                setCursor(0);
                setFlipped(false);
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: active
                    ? isDark
                      ? '#F4F0E8'
                      : '#1E1B18'
                    : surface,
                  borderColor: active ? 'transparent' : border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color: active
                      ? isDark
                        ? '#141215'
                        : '#FAF8F4'
                      : theme.textSecondary,
                  },
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Swipeable / Tap-to-flip Sutra card */}
      {activeCard ? (
        <View style={styles.deckStage}>
          <Animated.View
            {...panResponder.panHandlers}
            style={[
              styles.cardWrap,
              { transform: [{ translateX: dragX }, { rotate }] },
            ]}
          >
            <Pressable
              onPress={() => {
                hapticLight();
                setFlipped((prev) => !prev);
              }}
              style={[
                styles.card,
                {
                  backgroundColor: surface,
                  borderColor: flipped
                    ? isDark
                      ? 'rgba(76, 154, 122, 0.34)'
                      : 'rgba(45, 110, 82, 0.28)'
                    : border,
                },
              ]}
            >
              <View style={styles.cardTopRow}>
                <Text style={[styles.cardKicker, { color: emerald }]}>
                  {`${activeCard.category.toUpperCase()} · ${activeCard.topic}`}
                </Text>
                <Text style={[styles.cardIndex, { color: theme.textMuted }]}>
                  {`${safeIdx + 1}/${filtered.length}`}
                </Text>
              </View>

              {!flipped ? (
                <View style={styles.frontBody}>
                  <View
                    style={[
                      styles.glyphBadge,
                      {
                        backgroundColor: isDark
                          ? 'rgba(255,255,255,0.05)'
                          : 'rgba(30,27,24,0.05)',
                        borderColor: border,
                      },
                    ]}
                  >
                    <Text style={[styles.glyphText, { color: theme.textPrimary }]}>
                      {activeCard.glyph}
                    </Text>
                  </View>
                  <Text style={[styles.promptText, { color: theme.textPrimary }]}>
                    {activeCard.prompt}
                  </Text>
                  {isMastered ? (
                    <Text style={[styles.masteredTag, { color: emerald }]}>
                      Mastered
                    </Text>
                  ) : null}
                </View>
              ) : (
                <View style={styles.backBody}>
                  <View
                    style={[
                      styles.formulaBox,
                      {
                        backgroundColor: isDark
                          ? 'rgba(76, 154, 122, 0.08)'
                          : 'rgba(45, 110, 82, 0.07)',
                        borderColor: isDark
                          ? 'rgba(76, 154, 122, 0.22)'
                          : 'rgba(45, 110, 82, 0.2)',
                      },
                    ]}
                  >
                    <MathText
                      text={activeCard.formula}
                      color={theme.textPrimary}
                      fontSize={18}
                      lineHeight={28}
                      mathMode
                    />
                  </View>

                  <View style={styles.noteBlock}>
                    <Text style={[styles.noteLabel, { color: emerald }]}>
                      EXAM SHORTCUT
                    </Text>
                    <Text style={[styles.noteText, { color: theme.textPrimary }]}>
                      {activeCard.shortcut}
                    </Text>
                  </View>

                  <View style={styles.noteBlock}>
                    <Text style={[styles.noteLabel, { color: crimson }]}>
                      COMMON TRAP
                    </Text>
                    <Text style={[styles.noteText, { color: theme.textSecondary }]}>
                      {activeCard.trap}
                    </Text>
                  </View>
                </View>
              )}

              <Text style={[styles.tapHint, { color: theme.textMuted }]}>
                {flipped
                  ? 'Swipe left (Again) · right (Got It)'
                  : 'Tap card to reveal formula & shortcut'}
              </Text>
            </Pressable>
          </Animated.View>
        </View>
      ) : null}

      {/* Bottom dual grading actions */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          activeOpacity={0.82}
          onPress={() => commitGrade(false)}
          style={[
            styles.gradeBtn,
            {
              backgroundColor: isDark
                ? 'rgba(200, 109, 99, 0.14)'
                : 'rgba(158, 71, 61, 0.1)',
              borderColor: isDark
                ? 'rgba(200, 109, 99, 0.34)'
                : 'rgba(158, 71, 61, 0.28)',
            },
          ]}
        >
          <RotateCcw size={15} color={crimson} strokeWidth={2.4} />
          <Text style={[styles.gradeText, { color: crimson }]}>Again</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.82}
          onPress={() => commitGrade(true)}
          style={[
            styles.gradeBtn,
            {
              backgroundColor: isDark
                ? 'rgba(76, 154, 122, 0.18)'
                : 'rgba(45, 110, 82, 0.12)',
              borderColor: isDark
                ? 'rgba(76, 154, 122, 0.38)'
                : 'rgba(45, 110, 82, 0.3)',
            },
          ]}
        >
          <Check size={16} color={emerald} strokeWidth={2.6} />
          <Text style={[styles.gradeText, { color: emerald }]}>Got It</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 10,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  progressLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  progressPct: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  chipScroll: {
    flexGrow: 0,
  },
  chipRow: {
    gap: 7,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
  },
  deckStage: {
    flex: 1,
    justifyContent: 'center',
  },
  cardWrap: {
    flex: 1,
    maxHeight: 390,
  },
  card: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 18,
    justifyContent: 'space-between',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  cardIndex: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  frontBody: {
    alignItems: 'center',
    gap: 16,
    paddingVertical: 12,
  },
  glyphBadge: {
    width: 58,
    height: 58,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyphText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
  },
  promptText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 19,
    lineHeight: 27,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  masteredTag: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  backBody: {
    gap: 14,
    paddingVertical: 6,
  },
  formulaBox: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  noteBlock: {
    gap: 3,
  },
  noteLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  noteText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13.5,
    lineHeight: 19,
  },
  tapHint: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  gradeBtn: {
    flex: 1,
    height: 50,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  gradeText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
  },
});
