import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ChatMessage } from '@/lib/chat-thread';
import { fontFamily, radius, spacing, typeScale, useTheme } from '@/theme/tokens';

type MessageBubbleProps = {
  message: ChatMessage;
  mine: boolean;
  timeLabel: string;
  /** Show the "Seen" mark under this message. */
  seen?: boolean;
  /** Replaces "Not sent. Tap to retry" (e.g. when a rate limit refused the message). */
  failedLabel?: string;
  onRetry?: () => void;
};

/** One chat message: mine on the right in turquoise, theirs on the left on the surface color. */
export function MessageBubble({
  message,
  mine,
  timeLabel,
  seen = false,
  failedLabel,
  onRetry,
}: MessageBubbleProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const textColor = mine ? colors.primaryContrast : colors.text;
  const failed = message.status === 'failed';
  const sending = message.status === 'sending';

  return (
    <View style={[styles.wrapper, mine ? styles.mine : styles.theirs]}>
      <View
        style={[
          styles.bubble,
          mine
            ? [styles.bubbleMine, { backgroundColor: colors.primary }]
            : [
                styles.bubbleTheirs,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ],
          (sending || failed) && styles.pending,
        ]}
        testID="message-bubble"
      >
        <Text style={[styles.body, { color: textColor }]} selectable>
          {message.body}
        </Text>
        <View style={styles.meta}>
          {sending ? (
            <Ionicons
              name="time-outline"
              size={12}
              color={textColor}
              accessibilityLabel={t('chat.sending')}
            />
          ) : null}
          <Text
            style={[styles.time, { color: mine ? colors.primaryContrast : colors.textSecondary }]}
          >
            {timeLabel}
          </Text>
        </View>
      </View>
      {failed && onRetry ? (
        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel={failedLabel ?? t('chat.notSent')}
          hitSlop={spacing.two}
          style={styles.status}
        >
          <Ionicons name="alert-circle" size={14} color={colors.error} />
          <Text style={[styles.statusText, styles.statusTextWrap, { color: colors.error }]}>
            {failedLabel ?? t('chat.notSent')}
          </Text>
        </Pressable>
      ) : seen ? (
        <Text style={[styles.statusText, styles.status, { color: colors.textSecondary }]}>
          {t('chat.seen')}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { maxWidth: '80%', gap: spacing.half },
  mine: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  theirs: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  bubble: {
    borderRadius: radius.lg,
    paddingHorizontal: spacing.three,
    paddingTop: spacing.two,
    paddingBottom: spacing.one,
  },
  // The corner next to the sender is squared off, like a speech tail.
  bubbleMine: { borderBottomRightRadius: radius.sm },
  bubbleTheirs: { borderBottomLeftRadius: radius.sm, borderWidth: 1 },
  pending: { opacity: 0.7 },
  body: { ...typeScale.body },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: spacing.half,
    marginTop: spacing.half,
  },
  time: { ...typeScale.caption, fontFamily: fontFamily.regular, fontSize: 11, lineHeight: 14 },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.half, minHeight: 20 },
  statusText: { ...typeScale.caption },
  statusTextWrap: { flexShrink: 1, textAlign: 'right' },
});
