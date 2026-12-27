import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowUpRight, Check, Hash, Send, X } from 'lucide-react-native';
import { MOCK_GAME_CARDS } from '../data/mockGameCards';
import { PRACTICE_QUESTIONS, PracticeQuestion } from '../data/practiceQuestions';
import { ThemePalette } from '../theme/colors';
import { gameCardToStatsQuestion } from '../utils/feedCardAdapter';
import { hapticLight } from '../utils/haptics';

const RUG_TEXTURE = require('../../assets/rug-texture.png');
const PRO_EASE = Easing.bezier(0.22, 1, 0.36, 1);

export interface PeerMember {
  id: string;
  name: string;
  initial: string;
  colorDark: string;
  colorLight: string;
  solvingTopic: string;
}

export const ROOM_PEERS: PeerMember[] = [
  {
    id: 'p-aarav',
    name: 'Aarav',
    initial: 'A',
    colorDark: '#2A2F2C',
    colorLight: '#4A544E',
    solvingTopic: 'Profit & Loss',
  },
  {
    id: 'p-meera',
    name: 'Meera',
    initial: 'M',
    colorDark: '#2D2A27',
    colorLight: '#5E544B',
    solvingTopic: 'Trigonometry',
  },
  {
    id: 'p-rohan',
    name: 'Rohan',
    initial: 'R',
    colorDark: '#262A30',
    colorLight: '#4A525E',
    solvingTopic: 'Algebra',
  },
  {
    id: 'p-sneha',
    name: 'Sneha',
    initial: 'S',
    colorDark: '#2E2827',
    colorLight: '#5E4E4C',
    solvingTopic: 'Geometry',
  },
  {
    id: 'p-kabir',
    name: 'Kabir',
    initial: 'K',
    colorDark: '#29272F',
    colorLight: '#544B5E',
    solvingTopic: 'Mensuration',
  },
];

export interface PeerChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  initial: string;
  avatarColorDark: string;
  avatarColorLight: string;
  isMe: boolean;
  text: string;
  timestamp: string;
}

const QUESTION_ID_REGEX = /#?((?:pyq|game)-[a-z]+-\d+)/gi;

const INITIAL_ROOM_MESSAGES: PeerChatMessage[] = [
  {
    id: 'm-1',
    senderId: 'p-aarav',
    senderName: 'Aarav',
    initial: 'A',
    avatarColorDark: '#2A2F2C',
    avatarColorLight: '#4A544E',
    isMe: false,
    text: 'Anyone solved #pyq-pl-1 under 20s? Kept dividing by 100 instead of 90u.',
    timestamp: '2m',
  },
  {
    id: 'm-2',
    senderId: 'p-meera',
    senderName: 'Meera',
    initial: 'M',
    avatarColorDark: '#2D2A27',
    avatarColorLight: '#5E544B',
    isMe: false,
    text: 'Yeah! 120% - 112.5% = 7.5% = ₹18 straight away. Try #pyq-trig-1 next, sneaky sign flip.',
    timestamp: '1m',
  },
  {
    id: 'm-3',
    senderId: 'p-rohan',
    senderName: 'Rohan',
    initial: 'R',
    avatarColorDark: '#262A30',
    avatarColorLight: '#4A525E',
    isMe: false,
    text: 'Good warm-up set today. #pyq-alg-1 is free marks with k³ − 3k.',
    timestamp: 'now',
  },
  {
    id: 'm-4',
    senderId: 'p-sneha',
    senderName: 'Sneha',
    initial: 'S',
    avatarColorDark: '#2E2827',
    avatarColorLight: '#5E4E4C',
    isMe: false,
    text: 'Quick check on #pyq-geo-1 — incentre is 90° + A/2, not 2A right?',
    timestamp: 'now',
  },
];

const QUESTIONS_BY_ID: Record<string, PracticeQuestion> = Object.fromEntries([
  ...PRACTICE_QUESTIONS.map((q) => [q.id, q]),
  ...MOCK_GAME_CARDS.map((g) => [g.id, gameCardToStatsQuestion(g)]),
]);

function extractValidQuestionIds(text: string): string[] {
  const seen = new Set<string>();
  const matches = text.matchAll(QUESTION_ID_REGEX);
  for (const m of matches) {
    const id = m[1]?.toLowerCase();
    if (id && QUESTIONS_BY_ID[id]) {
      seen.add(id);
    }
  }
  return Array.from(seen);
}

function cleanPromptSnippet(raw: string): string {
  return raw
    .replace(/\$/g, '')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1/$2')
    .replace(/\\sqrt\{([^}]+)\}/g, '√$1')
    .replace(/\\Delta/g, 'Δ')
    .replace(/\\angle/g, '∠')
    .replace(/\\theta/g, 'θ')
    .replace(/\\%/g, '%')
    .replace(/\\rightarrow/g, '→')
    .replace(/\s+/g, ' ')
    .trim();
}

export function PeerAvatarStack({
  theme,
  ringColor,
  size = 24,
}: {
  theme: ThemePalette;
  ringColor: string;
  size?: number;
}) {
  const visible = ROOM_PEERS.slice(0, 4);
  const overlap = Math.round(size * 0.34);

  return (
    <View style={styles.avatarStack}>
      {visible.map((peer, idx) => (
        <View
          key={peer.id}
          style={[
            styles.avatarCircle,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: theme.isDark ? peer.colorDark : peer.colorLight,
              borderColor: theme.isDark ? '#3F4047' : ringColor,
              marginLeft: idx === 0 ? 0 : -overlap,
              zIndex: visible.length - idx,
            },
          ]}
        >
          <Text
            style={[
              styles.avatarInitial,
              { fontSize: Math.max(9.5, Math.round(size * 0.44)) },
            ]}
          >
            {peer.initial}
          </Text>
        </View>
      ))}
    </View>
  );
}

interface PeerChatSheetProps {
  visible: boolean;
  theme: ThemePalette;
  activeQuestionId: string | null;
  pendingPasteId: string | null;
  onConsumePendingPaste: () => void;
  roomNumber?: number;
  otherPeerCount: number;
  liveRoomsCount?: number;
  onOpenQuestion: (questionId: string) => void;
  onClose: () => void;
}

/**
 * In-tree bottom sheet chat room sharing the Home-dark + emerald rug theme.
 * Supports 1-click pasting of the current question ID and tapping any ID chip
 * in chat to jump directly to that question on screen.
 */
export const PeerChatSheet = React.memo(function PeerChatSheet({
  visible,
  theme,
  activeQuestionId,
  pendingPasteId,
  onConsumePendingPaste,
  roomNumber = 142,
  otherPeerCount,
  liveRoomsCount = 142,
  onOpenQuestion,
  onClose,
}: PeerChatSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const sheetHeight = Math.round(screenHeight * 0.72);
  const closedY = sheetHeight + 24;

  const [messages, setMessages] = useState<PeerChatMessage[]>(
    INITIAL_ROOM_MESSAGES
  );
  const [draft, setDraft] = useState('');
  const [justPasted, setJustPasted] = useState(false);
  const [prevPendingPaste, setPrevPendingPaste] = useState<string | null>(null);

  if (visible && pendingPasteId && pendingPasteId !== prevPendingPaste) {
    setPrevPendingPaste(pendingPasteId);
    const token = `#${pendingPasteId}`;
    if (!draft.toLowerCase().includes(pendingPasteId.toLowerCase())) {
      const trimmedEnd = draft.trimEnd();
      setDraft(trimmedEnd.length > 0 ? `${trimmedEnd} ${token} ` : `${token} `);
    }
    setJustPasted(true);
  } else if (!pendingPasteId && prevPendingPaste !== null) {
    setPrevPendingPaste(null);
  }

  const [translateY] = useState(() =>
    new Animated.Value(visible ? 0 : closedY)
  );
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const pasteResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const backdropOpacity = useMemo(
    () =>
      translateY.interpolate({
        inputRange: [0, sheetHeight],
        outputRange: [1, 0],
        extrapolate: 'clamp',
      }),
    [sheetHeight, translateY]
  );

  const animateClose = useCallback(() => {
    Keyboard.dismiss();
    translateY.stopAnimation();
    Animated.timing(translateY, {
      toValue: closedY,
      duration: 165,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        onClose();
      }
    });
  }, [closedY, onClose, translateY]);

  useEffect(() => {
    if (visible) {
      translateY.stopAnimation();
      translateY.setValue(closedY);
      const raf = requestAnimationFrame(() => {
        Animated.timing(translateY, {
          toValue: 0,
          duration: 210,
          easing: PRO_EASE,
          useNativeDriver: true,
        }).start(() => {
          scrollRef.current?.scrollToEnd({ animated: false });
        });
      });
      return () => cancelAnimationFrame(raf);
    }
    translateY.setValue(closedY);
  }, [closedY, translateY, visible]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      animateClose();
      return true;
    });
    return () => sub.remove();
  }, [animateClose, visible]);

  useEffect(() => {
    return () => {
      if (pasteResetRef.current) clearTimeout(pasteResetRef.current);
    };
  }, []);

  const insertQuestionId = useCallback((id: string) => {
    const token = `#${id}`;
    setDraft((prev) => {
      if (prev.toLowerCase().includes(id.toLowerCase())) {
        return prev;
      }
      const trimmedEnd = prev.trimEnd();
      return trimmedEnd.length > 0 ? `${trimmedEnd} ${token} ` : `${token} `;
    });
    hapticLight();
    setJustPasted(true);
    if (pasteResetRef.current) clearTimeout(pasteResetRef.current);
    pasteResetRef.current = setTimeout(() => {
      setJustPasted(false);
    }, 1100);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, []);

  // Side effects when opened with a pre-pasted question ID chip
  useEffect(() => {
    if (!visible || !pendingPasteId) return;
    hapticLight();
    if (pasteResetRef.current) clearTimeout(pasteResetRef.current);
    pasteResetRef.current = setTimeout(() => {
      setJustPasted(false);
    }, 1100);
    const raf = requestAnimationFrame(() => {
      inputRef.current?.focus();
      onConsumePendingPaste();
    });
    return () => cancelAnimationFrame(raf);
  }, [onConsumePendingPaste, pendingPasteId, visible]);

  const handlePanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gs) =>
          gs.dy > 6 && Math.abs(gs.dy) > Math.abs(gs.dx) * 1.2,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, gs) => {
          translateY.setValue(Math.max(0, gs.dy));
        },
        onPanResponderRelease: (_, gs) => {
          if (gs.dy > 80 || gs.vy > 0.55) {
            animateClose();
          } else {
            Animated.timing(translateY, {
              toValue: 0,
              duration: 140,
              easing: PRO_EASE,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.timing(translateY, {
            toValue: 0,
            duration: 140,
            easing: PRO_EASE,
            useNativeDriver: true,
          }).start();
        },
      }),
    [animateClose, translateY]
  );

  const handleSend = useCallback(() => {
    const text = draft.trim();
    if (!text) return;
    const msg: PeerChatMessage = {
      id: `m-me-${Date.now()}`,
      senderId: 'me',
      senderName: 'You',
      initial: 'Y',
      avatarColorDark: '#2E7D4F',
      avatarColorLight: '#1C6E45',
      isMe: true,
      text,
      timestamp: 'now',
    };
    setMessages((prev) => [...prev, msg]);
    setDraft('');
    hapticLight();
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  }, [draft]);

  const handleTapQuestionId = useCallback(
    (questionId: string) => {
      hapticLight();
      Keyboard.dismiss();
      translateY.stopAnimation();
      Animated.timing(translateY, {
        toValue: closedY,
        duration: 150,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          onClose();
          onOpenQuestion(questionId);
        }
      });
    },
    [closedY, onClose, onOpenQuestion, translateY]
  );

  const draftMatchedIds = useMemo(
    () => extractValidQuestionIds(draft),
    [draft]
  );
  const draftPreviewQuestion =
    draftMatchedIds.length > 0 ? QUESTIONS_BY_ID[draftMatchedIds[0]] : null;

  // Neutral Home-dark obsidian with just a whisper of muted sage accent
  const sheetBg = theme.isDark ? '#0C0C0F' : '#E5DDD5';
  const cardBg = theme.isDark ? '#16161B' : '#FAF8F4';
  const cardBorder = theme.isDark ? '#2B2932' : '#D9D1C7';
  const hairline = theme.isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(30, 27, 24, 0.09)';
  const accent = theme.isDark ? '#5BAE7E' : '#2E6B4C';
  const myBubbleBg = theme.isDark ? '#232329' : '#1E1B18';
  const myBubbleBorder = theme.isDark ? '#36353F' : '#2C2824';
  const myTextColor = '#F5F4F2';
  const inkPrimary = theme.isDark ? '#F5F4F2' : '#1E1B18';
  const inkSecondary = theme.isDark ? '#9E9B97' : '#5F625E';
  const inputBg = theme.isDark ? '#131317' : '#FAF8F4';
  const qCardBgPeer = theme.isDark ? '#1E1E24' : '#EFECE6';
  const qCardBorderPeer = theme.isDark ? '#302F38' : '#D5CDC3';

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.overlayRoot]}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'yes' : 'no-hide-descendants'}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          styles.backdrop,
          { opacity: backdropOpacity },
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={animateClose} />
      </Animated.View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardHost}
      >
        <Animated.View
          style={[
            styles.sheet,
            {
              height: sheetHeight,
              backgroundColor: sheetBg,
              borderColor: cardBorder,
              transform: [{ translateY }],
            },
          ]}
        >
          <Image
            source={RUG_TEXTURE}
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              styles.rugTexture,
              { opacity: theme.isDark ? 0.095 : 0.18 },
            ]}
            resizeMode="cover"
          />

          {/* Drag Handle + Room Header */}
          <View {...handlePanResponder.panHandlers}>
            <View style={styles.handleArea}>
              <View
                style={[styles.handlePill, { backgroundColor: cardBorder }]}
              />
            </View>

            <View
              style={[
                styles.headerRow,
                { borderBottomColor: hairline },
              ]}
            >
              <View style={styles.headerLeft}>
                <PeerAvatarStack
                  theme={theme}
                  ringColor={sheetBg}
                  size={28}
                />
                <View style={styles.headerTextCol}>
                  <Text style={[styles.roomTitle, { color: inkPrimary }]}>
                    Room #{roomNumber}
                  </Text>
                  <View style={styles.liveSubRow}>
                    <View
                      style={[styles.liveDot, { backgroundColor: accent }]}
                    />
                    <Text
                      style={[
                        styles.liveSubText,
                        { color: inkSecondary },
                      ]}
                    >
                      {otherPeerCount} others here · {liveRoomsCount} rooms live
                    </Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.closeBtn,
                  { backgroundColor: cardBg, borderColor: cardBorder },
                ]}
                onPress={animateClose}
                activeOpacity={0.7}
                hitSlop={8}
                accessibilityLabel="Close room chat"
              >
                <X size={16} color={inkPrimary} strokeWidth={2.4} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Messages Stream */}
          <ScrollView
            ref={scrollRef}
            style={styles.messagesScroll}
            contentContainerStyle={styles.messagesContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {messages.map((msg) => {
              const linkedIds = extractValidQuestionIds(msg.text);

              return (
                <View
                  key={msg.id}
                  style={[
                    styles.messageRow,
                    msg.isMe ? styles.messageRowMe : styles.messageRowPeer,
                  ]}
                >
                  {!msg.isMe ? (
                    <View
                      style={[
                        styles.msgAvatar,
                        {
                          backgroundColor: theme.isDark
                            ? msg.avatarColorDark
                            : msg.avatarColorLight,
                        },
                      ]}
                    >
                      <Text style={styles.msgAvatarText}>{msg.initial}</Text>
                    </View>
                  ) : null}

                  <View
                    style={[
                      styles.bubbleCol,
                      msg.isMe ? styles.bubbleColMe : styles.bubbleColPeer,
                    ]}
                  >
                    {!msg.isMe ? (
                      <View style={styles.senderMetaRow}>
                        <Text
                          style={[styles.senderName, { color: inkSecondary }]}
                        >
                          {msg.senderName}
                        </Text>
                        <Text
                          style={[styles.timestamp, { color: inkSecondary }]}
                        >
                          · {msg.timestamp}
                        </Text>
                      </View>
                    ) : null}

                    <View
                      style={[
                        styles.bubble,
                        msg.isMe
                          ? {
                              backgroundColor: myBubbleBg,
                              borderColor: myBubbleBorder,
                            }
                          : {
                              backgroundColor: cardBg,
                              borderColor: cardBorder,
                            },
                      ]}
                    >
                      <Text
                        style={[
                          styles.bubbleText,
                          { color: msg.isMe ? myTextColor : inkPrimary },
                        ]}
                      >
                        {msg.text}
                      </Text>

                      {linkedIds.length > 0 ? (
                        <View style={styles.linkedCardsWrap}>
                          {linkedIds.map((qId) => {
                            const q = QUESTIONS_BY_ID[qId];
                            if (!q) return null;
                            const snippet = cleanPromptSnippet(q.prompt.ENG);

                            return (
                              <Pressable
                                key={`${msg.id}-${qId}`}
                                onPress={() => handleTapQuestionId(qId)}
                                style={({ pressed }) => [
                                  styles.qRefCard,
                                  {
                                    backgroundColor: msg.isMe
                                      ? 'rgba(255, 255, 255, 0.08)'
                                      : qCardBgPeer,
                                    borderColor: msg.isMe
                                      ? 'rgba(255, 255, 255, 0.16)'
                                      : qCardBorderPeer,
                                    opacity: pressed ? 0.72 : 1,
                                  },
                                ]}
                                accessibilityRole="button"
                                accessibilityLabel={`Open question ${qId}`}
                              >
                                <View style={styles.qRefTopRow}>
                                  <Text
                                    style={[
                                      styles.qRefId,
                                      {
                                        color: msg.isMe
                                          ? '#FFFFFF'
                                          : inkPrimary,
                                      },
                                    ]}
                                  >
                                    #{qId}
                                  </Text>
                                  <Text
                                    style={[
                                      styles.qRefTopic,
                                      {
                                        color: msg.isMe
                                          ? 'rgba(255,255,255,0.72)'
                                          : inkSecondary,
                                      },
                                    ]}
                                    numberOfLines={1}
                                  >
                                    {q.topic}
                                  </Text>
                                  <ArrowUpRight
                                    size={13.5}
                                    color={
                                      msg.isMe
                                        ? 'rgba(255,255,255,0.85)'
                                        : accent
                                    }
                                    strokeWidth={2.3}
                                  />
                                </View>
                                <Text
                                  style={[
                                    styles.qRefSnippet,
                                    {
                                      color: msg.isMe
                                        ? 'rgba(255,255,255,0.9)'
                                        : inkPrimary,
                                    },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {snippet}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      ) : null}
                    </View>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Composer Footer with 1-Click Question ID Paste */}
          <View
            style={[
              styles.composerBar,
              {
                borderTopColor: hairline,
                backgroundColor: theme.isDark
                  ? 'rgba(12, 12, 15, 0.95)'
                  : 'rgba(229, 221, 213, 0.95)',
                paddingBottom: Math.max(insets.bottom, 12),
              },
            ]}
          >
            <View style={styles.quickActionRow}>
              {activeQuestionId ? (
                <TouchableOpacity
                  style={[
                    styles.pasteIdChip,
                    {
                      backgroundColor: justPasted ? accent : cardBg,
                      borderColor: justPasted ? accent : cardBorder,
                    },
                  ]}
                  onPress={() => insertQuestionId(activeQuestionId)}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={`Paste question ID ${activeQuestionId}`}
                >
                  {justPasted ? (
                    <Check
                      size={12.5}
                      color={theme.isDark ? '#0A140E' : '#FFFFFF'}
                      strokeWidth={2.8}
                    />
                  ) : (
                    <Hash size={12.5} color={accent} strokeWidth={2.4} />
                  )}
                  <Text
                    style={[
                      styles.pasteIdText,
                      {
                        color: justPasted
                          ? theme.isDark
                            ? '#0A140E'
                            : '#FFFFFF'
                          : accent,
                      },
                    ]}
                  >
                    {justPasted ? 'Pasted ID' : `Paste ${activeQuestionId}`}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {draftPreviewQuestion ? (
                <Text
                  style={[styles.draftPreviewText, { color: inkSecondary }]}
                  numberOfLines={1}
                >
                  {draftPreviewQuestion.topic} ·{' '}
                  {cleanPromptSnippet(draftPreviewQuestion.prompt.ENG)}
                </Text>
              ) : null}
            </View>

            <View style={styles.inputRow}>
              <TextInput
                ref={inputRef}
                value={draft}
                onChangeText={setDraft}
                placeholder="Ask the room or share a #question-id..."
                placeholderTextColor={inkSecondary}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: inputBg,
                    borderColor: cardBorder,
                    color: inkPrimary,
                  },
                ]}
                returnKeyType="send"
                onSubmitEditing={handleSend}
                maxLength={240}
              />

              <TouchableOpacity
                style={[
                  styles.sendBtn,
                  {
                    backgroundColor: draft.trim() ? accent : cardBg,
                    borderColor: draft.trim() ? accent : cardBorder,
                  },
                ]}
                disabled={!draft.trim()}
                onPress={handleSend}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Send message"
              >
                <Send
                  size={16}
                  color={
                    draft.trim()
                      ? theme.isDark
                        ? '#0A140E'
                        : '#FFFFFF'
                      : inkSecondary
                  }
                  strokeWidth={2.2}
                />
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
});

const styles = StyleSheet.create({
  overlayRoot: {
    justifyContent: 'flex-end',
    zIndex: 950,
    elevation: 950,
  },
  backdrop: {
    backgroundColor: 'rgba(6, 10, 8, 0.56)',
  },
  keyboardHost: {
    width: '100%',
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    overflow: 'hidden',
  },
  rugTexture: {
    width: '100%',
    height: '100%',
  },
  handleArea: {
    paddingTop: 10,
    paddingBottom: 6,
    alignItems: 'center',
  },
  handlePill: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTextCol: {
    gap: 1,
  },
  roomTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    letterSpacing: -0.3,
  },
  liveSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveSubText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: '#FAF8F4',
  },
  messagesScroll: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    gap: 12,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  messageRowPeer: {
    justifyContent: 'flex-start',
  },
  messageRowMe: {
    justifyContent: 'flex-end',
  },
  msgAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  msgAvatarText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    color: '#FAF8F4',
  },
  bubbleCol: {
    maxWidth: '82%',
    gap: 3,
  },
  bubbleColPeer: {
    alignItems: 'flex-start',
  },
  bubbleColMe: {
    alignItems: 'flex-end',
  },
  senderMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 4,
  },
  senderName: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
  },
  timestamp: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
  },
  bubble: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
    gap: 8,
  },
  bubbleText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 14,
    lineHeight: 19.5,
  },
  linkedCardsWrap: {
    gap: 6,
  },
  qRefCard: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 3,
  },
  qRefTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  qRefId: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  qRefTopic: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 0.7,
  },
  qRefSnippet: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
  },
  composerBar: {
    borderTopWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 10,
    gap: 8,
  },
  quickActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pasteIdChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pasteIdText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  draftPreviewText: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  textInput: {
    flex: 1,
    height: 42,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 15,
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 14,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
