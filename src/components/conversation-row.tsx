import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ListingImagePlaceholder } from '@/components/listing-image-placeholder';
import { UserAvatar } from '@/components/user-avatar';
import type { ConversationItem } from '@/lib/conversations';
import { fontFamily, radius, spacing, typeScale, useTheme } from '@/theme/tokens';

type ConversationRowProps = {
  conversation: ConversationItem;
  /** Already formatted last-activity label ("09:05", "Yesterday"…). */
  timeLabel: string;
  onPress: () => void;
};

const THUMB_SIZE = 56;
const AVATAR_SIZE = 26;

/**
 * Inbox row: listing photo with the other person's avatar, their name and the
 * time, the listing title, and the last message. Unread rows are bolder and
 * carry a count badge.
 */
export function ConversationRow({ conversation, timeLabel, onPress }: ConversationRowProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const unread = conversation.unreadCount > 0;
  const name = conversation.otherUserName || t('chat.unknownUser');
  const listingTitle = conversation.listingTitle || t('chat.listingUnavailable');
  const preview = conversation.lastMessage
    ? conversation.lastMessageIsMine
      ? t('chat.youPrefix', { message: conversation.lastMessage })
      : conversation.lastMessage
    : t('chat.noMessagesYet');

  const accessibilityLabel = [
    t('chat.accessibilityLabel', { user: name, listing: listingTitle }),
    unread ? t('chat.unreadCount', { count: conversation.unreadCount }) : null,
    preview,
    timeLabel,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      testID="conversation-row"
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? colors.primarySoft : 'transparent' },
      ]}
    >
      <View style={styles.media}>
        {conversation.listingImageUrl && !imageFailed ? (
          <Image
            source={{ uri: conversation.listingImageUrl }}
            style={styles.thumb}
            contentFit="cover"
            onError={() => setImageFailed(true)}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <ListingImagePlaceholder markSize={22} style={styles.thumb} />
        )}
        <View style={[styles.avatar, { borderColor: colors.background }]}>
          <UserAvatar
            name={conversation.otherUserName}
            url={conversation.otherUserAvatarUrl}
            size={AVATAR_SIZE}
          />
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.line}>
          <Text
            style={[
              styles.name,
              { color: colors.text, fontFamily: unread ? fontFamily.bold : fontFamily.semibold },
            ]}
            numberOfLines={1}
          >
            {name}
          </Text>
          <Text
            style={[
              styles.time,
              {
                color: unread ? colors.primary : colors.textSecondary,
                fontFamily: unread ? fontFamily.semibold : fontFamily.regular,
              },
            ]}
          >
            {timeLabel}
          </Text>
        </View>
        <Text style={[styles.listing, { color: colors.textSecondary }]} numberOfLines={1}>
          {listingTitle}
        </Text>
        <View style={styles.line}>
          <Text
            style={[
              styles.preview,
              {
                color: unread ? colors.text : colors.textSecondary,
                fontFamily: unread ? fontFamily.medium : fontFamily.regular,
              },
            ]}
            numberOfLines={1}
          >
            {preview}
          </Text>
          {unread ? (
            <View
              style={[styles.badge, { backgroundColor: colors.primary }]}
              testID="conversation-unread-badge"
            >
              <Text style={[styles.badgeText, { color: colors.primaryContrast }]}>
                {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.three,
    paddingVertical: spacing.three,
    paddingHorizontal: spacing.two,
    borderRadius: radius.md,
  },
  media: {
    width: THUMB_SIZE + spacing.one,
    height: THUMB_SIZE + spacing.one,
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  avatar: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    borderWidth: 2,
    borderRadius: AVATAR_SIZE,
  },
  body: { flex: 1, minWidth: 0, gap: spacing.half },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.two },
  name: { ...typeScale.body, flex: 1, minWidth: 0 },
  time: { ...typeScale.caption },
  listing: { ...typeScale.caption, fontFamily: fontFamily.regular },
  preview: { ...typeScale.bodySmall, flex: 1, minWidth: 0 },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: spacing.one,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { ...typeScale.caption, fontFamily: fontFamily.bold, fontSize: 12, lineHeight: 16 },
});
