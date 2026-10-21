import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { MessageBubble } from '@/components/message-bubble';
import { formatDayLabel, formatMessageTime, isSameDay, type ChatMessage } from '@/lib/chat-thread';
import { rateLimitMessage } from '@/lib/rate-limits';
import { reportHref } from '@/lib/reports';
import { radius, spacing, typeScale, useTheme } from '@/theme/tokens';

type ChatMessageItemProps = {
  message: ChatMessage;
  /** The message shown just above (older), to know when a new day starts. */
  older: ChatMessage | undefined;
  mine: boolean;
  seen: boolean;
  now: Date;
  onRetry: (message: ChatMessage) => void;
};

/** One message, with a "Today" / "Yesterday" / date label when a new day starts. */
export function ChatMessageItem({
  message,
  older,
  mine,
  seen,
  now,
  onRetry,
}: ChatMessageItemProps) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const locale = i18n.resolvedLanguage || 'en';
  const startsDay = !older || !isSameDay(older.created_at, message.created_at);
  const limit = message.failedLimit;

  return (
    <View style={styles.item}>
      {startsDay ? (
        <View style={styles.dayRow}>
          <Text
            style={[styles.day, { color: colors.textSecondary, backgroundColor: colors.surface }]}
            accessibilityRole="header"
          >
            {formatDayLabel(message.created_at, now, locale, {
              today: t('chat.today'),
              yesterday: t('chat.yesterday'),
            })}
          </Text>
        </View>
      ) : null}
      <MessageBubble
        message={message}
        mine={mine}
        timeLabel={formatMessageTime(message.created_at, locale)}
        seen={seen}
        failedLabel={
          limit ? t(`chat.notSentLimit.${limit}`, rateLimitMessage(limit).values) : undefined
        }
        onRetry={() => onRetry(message)}
        onReport={
          !mine && message.status === 'sent'
            ? () => router.push(reportHref({ type: 'message', id: message.id }))
            : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  item: { gap: spacing.two, paddingTop: spacing.two },
  dayRow: { alignItems: 'center', paddingVertical: spacing.one },
  day: {
    ...typeScale.caption,
    paddingHorizontal: spacing.three,
    paddingVertical: spacing.one,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});
