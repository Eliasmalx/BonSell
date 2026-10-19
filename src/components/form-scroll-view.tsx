import type { Ref } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  type ScrollViewProps,
} from 'react-native';

import { Spacing } from '@/constants/theme';

type FormScrollViewProps = ScrollViewProps & { ref?: Ref<ScrollView> };

export function FormScrollView({
  contentContainerStyle,
  children,
  ref,
  ...props
}: FormScrollViewProps) {
  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        {...props}
        ref={ref}
        style={[styles.flex, props.style]}
        contentContainerStyle={[styles.content, contentContainerStyle]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: Spacing.six },
});
