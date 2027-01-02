import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '@/i18n';
import { commonStyles } from '@/styles/common';
import { KeyboardSpace } from './KeyboardSpace';
import { Text } from './Text';

export type SheetProps = {
  visible: boolean;
  /** For the back button of the phone, and a tap beside the sheet. */
  onClose: () => void;
  /** Left out when the content has a header of its own. */
  title?: string;
  children: React.ReactNode;
  testID?: string;
};

/** A panel from the bottom of the screen, for a short form or a choice. */
export function Sheet({ visible, onClose, title, children, testID }: SheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
      testID={testID}
    >
      {/* Never higher than the clock, also when the keyboard takes half of the screen. */}
      <KeyboardSpace style={[commonStyles.scrim, { paddingTop: insets.top + 8 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Close')}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View style={[commonStyles.sheet, styles.sheet, { paddingBottom: 20 + insets.bottom }]}>
          <View style={commonStyles.sheetHandle} />
          {title ? (
            <Text accessibilityRole="header" style={commonStyles.sheetTitle}>
              {title}
            </Text>
          ) : null}
          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={styles.content}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardSpace>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // With the keyboard there is little room left: then the content scrolls.
  sheet: {
    flexShrink: 1,
  },
  content: {
    flexGrow: 0,
  },
});
