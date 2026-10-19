import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type NativeSyntheticEvent,
  type TextInputKeyPressEventData,
} from 'react-native';

import { MESSAGE_MAX_LENGTH } from '@/lib/chat-thread';
import { radius, spacing, typeScale, useTheme } from '@/theme/tokens';

/** The counter appears once the message gets close to the limit. */
const COUNTER_THRESHOLD = MESSAGE_MAX_LENGTH - 200;
const MAX_INPUT_HEIGHT = 120;
const BUTTON_SIZE = 44;

type ChatComposerProps = {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
};

/** Multi-line message field with a send button. On web, Enter sends and Shift+Enter adds a line. */
export function ChatComposer({ value, onChangeText, onSend }: ChatComposerProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const canSend = value.trim().length > 0;

  const handleKeyPress = (event: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
    const { key, shiftKey } = event.nativeEvent as TextInputKeyPressEventData & {
      shiftKey?: boolean;
    };
    if (key === 'Enter' && !shiftKey) {
      event.preventDefault();
      if (canSend) onSend();
    }
  };

  return (
    <View style={[styles.container, { borderTopColor: colors.border }]}>
      <View style={styles.row}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={t('chat.typeMessage')}
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel={t('chat.typeMessage')}
          multiline
          maxLength={MESSAGE_MAX_LENGTH}
          onKeyPress={Platform.OS === 'web' ? handleKeyPress : undefined}
          style={[
            styles.input,
            { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
          ]}
          testID="chat-composer-input"
        />
        <Pressable
          onPress={onSend}
          disabled={!canSend}
          accessibilityRole="button"
          accessibilityLabel={t('chat.send')}
          accessibilityState={{ disabled: !canSend }}
          testID="chat-composer-send"
          style={({ pressed }) => [
            styles.send,
            { backgroundColor: canSend ? colors.primary : colors.border },
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name="send"
            size={20}
            color={canSend ? colors.primaryContrast : colors.textSecondary}
          />
        </Pressable>
      </View>
      {value.length >= COUNTER_THRESHOLD ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[
            styles.counter,
            { color: value.length >= MESSAGE_MAX_LENGTH ? colors.error : colors.textSecondary },
          ]}
        >
          {t('publish.charCount', { count: value.length, max: MESSAGE_MAX_LENGTH })}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.two,
    paddingBottom: spacing.two,
    gap: spacing.one,
  },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.two },
  input: {
    ...typeScale.body,
    flex: 1,
    minHeight: BUTTON_SIZE,
    maxHeight: MAX_INPUT_HEIGHT,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.three,
    paddingTop: spacing.two + spacing.one,
    paddingBottom: spacing.two + spacing.one,
  },
  send: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.85 },
  counter: { ...typeScale.caption, alignSelf: 'flex-end' },
});
