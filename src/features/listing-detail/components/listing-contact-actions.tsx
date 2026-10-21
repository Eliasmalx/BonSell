import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ThemedButton } from '@/components/themed-button';
import { detailStyles } from '@/features/listing-detail/components/styles';
import { useTheme } from '@/theme/tokens';

type ListingContactActionsProps = {
  listingId: string;
  isOwner: boolean;
  /** Deleted or removed: the owner can no longer edit it. */
  locked: boolean;
  busy: boolean;
  whatsappDigits: string | null;
  onChat: () => void;
  onWhatsApp: () => void;
};

/**
 * The main actions: "Edit" for the owner, "Chat" (plus WhatsApp when the
 * seller shares it) for everyone else. Null when the owner has nothing to do.
 */
export function ListingContactActions(props: ListingContactActionsProps) {
  const { listingId, isOwner, locked, busy, whatsappDigits, onChat, onWhatsApp } = props;
  const { t } = useTranslation();
  const { colors } = useTheme();

  if (isOwner) {
    return locked ? null : (
      <ThemedButton
        title={t('listing.edit')}
        onPress={() => router.push(`/profile/edit/${listingId}`)}
        fullWidth
        icon={<Ionicons name="create-outline" size={20} color={colors.primaryContrast} />}
      />
    );
  }

  return (
    <View style={detailStyles.actionRow}>
      <View style={detailStyles.actionItem}>
        <ThemedButton
          title={t('listing.chat')}
          onPress={onChat}
          disabled={busy}
          fullWidth
          icon={<Ionicons name="chatbubbles-outline" size={20} color={colors.primaryContrast} />}
        />
      </View>
      {whatsappDigits ? (
        <View style={detailStyles.actionItem}>
          <ThemedButton
            title={t('listing.whatsapp')}
            onPress={onWhatsApp}
            variant="outline"
            fullWidth
            icon={<Ionicons name="logo-whatsapp" size={20} color={colors.primary} />}
          />
        </View>
      ) : null}
    </View>
  );
}
