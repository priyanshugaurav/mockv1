import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, Bookmark, X } from 'lucide-react-native';
import { MathText } from '../MathText';
import { ReviseMistakeItem } from '../../utils/reviseStore';
import { ThemePalette } from '../../theme/colors';
import { hapticLight, hapticMedium } from '../../utils/haptics';

interface SavedCollectionModalProps {
  visible: boolean;
  items: ReviseMistakeItem[];
  theme: ThemePalette;
  onToggleSave: (questionId: string) => void;
  onPressItem: (item: ReviseMistakeItem) => void;
  onPressSimilar: (item: ReviseMistakeItem) => void;
  onClose: () => void;
}

/**
 * Separate Saved Collection sheet displaying only bookmarked questions
 * with quick unsave, walkthrough tap, and "5 Similar →" launcher.
 */
export function SavedCollectionModal({
  visible,
  items,
  theme,
  onToggleSave,
  onPressItem,
  onPressSimilar,
  onClose,
}: SavedCollectionModalProps) {
  const insets = useSafeAreaInsets();
  const isDark = theme.isDark;
  const bg = isDark ? '#0B0A0D' : '#EFECE7';
  const cardBg = isDark ? '#19181E' : '#FAF8F4';
  const border = isDark ? '#2B2933' : '#DDD5C9';
  const amber = theme.accentWarm;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: bg,
              borderColor: border,
              paddingBottom: Math.max(insets.bottom, 16) + 10,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: border }]} />

          <View style={styles.headerRow}>
            <View style={styles.titleBlock}>
              <Text style={[styles.eyebrow, { color: amber }]}>
                COLLECTION
              </Text>
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                {`Saved (${items.length})`}
              </Text>
              <Text style={[styles.sub, { color: theme.textMuted }]}>
                Bookmarked questions for quick pre-exam revision
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => {
                hapticLight();
                onClose();
              }}
              style={[styles.closeBtn, { backgroundColor: cardBg, borderColor: border }]}
              hitSlop={8}
            >
              <X size={16} color={theme.textPrimary} strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          {items.length === 0 ? (
            <View style={[styles.emptyBox, { backgroundColor: cardBg, borderColor: border }]}>
              <Bookmark size={22} color={theme.textMuted} strokeWidth={1.9} />
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                No saved questions yet
              </Text>
              <Text style={[styles.emptySub, { color: theme.textMuted }]}>
                Tap the bookmark icon on any mistake card to keep it in this collection.
              </Text>
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
            >
              {items.map((item) => (
                <Pressable
                  key={`sv-${item.question.id}`}
                  onPress={() => {
                    hapticLight();
                    onClose();
                    onPressItem(item);
                  }}
                  style={({ pressed }) => [
                    styles.card,
                    {
                      backgroundColor: cardBg,
                      borderColor: border,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <View style={styles.cardTop}>
                    <Text style={[styles.topic, { color: theme.textMuted }]}>
                      {item.question.topic}
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        hapticLight();
                        onToggleSave(item.question.id);
                      }}
                      hitSlop={10}
                    >
                      <Bookmark
                        size={15}
                        color={amber}
                        fill={amber}
                        strokeWidth={2}
                      />
                    </TouchableOpacity>
                  </View>

                  <MathText
                    text={item.question.prompt.ENG}
                    color={theme.textPrimary}
                    fontSize={15}
                    lineHeight={22}
                  />

                  <View style={styles.cardFooter}>
                    <Text style={[styles.seeSteps, { color: theme.textSecondary }]}>
                      Open steps
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        hapticMedium();
                        onClose();
                        onPressSimilar(item);
                      }}
                      style={[
                        styles.similarPill,
                        {
                          backgroundColor: isDark ? '#26242E' : '#FFFFFF',
                          borderColor: border,
                        },
                      ]}
                    >
                      <Text style={[styles.similarText, { color: theme.textPrimary }]}>
                        5 Similar
                      </Text>
                      <ArrowRight size={12} color={theme.textPrimary} strokeWidth={2.4} />
                    </TouchableOpacity>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '82%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.4,
  },
  title: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 23,
    letterSpacing: -0.5,
  },
  sub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    gap: 10,
    paddingBottom: 10,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 14,
    gap: 9,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topic: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  seeSteps: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
  },
  similarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  similarText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  emptyBox: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingVertical: 32,
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  emptyTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15.5,
  },
  emptySub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
  },
});
