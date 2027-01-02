import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FadeInDown } from 'react-native-reanimated';
import { Animated, Button, IconBubble, Notice, Text, TextField } from '@/components/ui';
import { t } from '@/i18n';
import { colors, radius, textStyles } from '@/styles/common';
import { usePromoValidate } from '@/features/promo/hooks/usePromoValidate';
import type { PromoPreview } from '@/features/promo/services/promoApi';
import { formatCurrency } from '@/utils/currency';

interface PromoCodeInputProps {
  /** Null while the server quote is loading — Apply stays disabled until it lands. */
  orderTotal: number | null;
  onApplied?: (preview: PromoPreview) => void;
  onCleared?: () => void;
}

// Reusable checkout input: text field + "Apply" button. On a successful preview
// it shows the discount inline and bubbles it up via onApplied; on a rejected
// code it shows the reject message inline.
export function PromoCodeInput({ orderTotal, onApplied, onCleared }: PromoCodeInputProps) {
  const { preview, validating, error, validate, clear } = usePromoValidate();
  const [code, setCode] = useState('');

  const applied = preview?.valid === true ? preview : null;
  const rejected = preview?.valid === false ? preview : null;

  // A discount can only be previewed against a known total, and the total is the
  // server's — so Apply waits for the quote rather than validating against a guess.
  const canApply = orderTotal != null && !!code.trim() && !validating;

  const handleApply = async () => {
    if (orderTotal == null) return;
    const result = await validate(code, orderTotal);
    if (result?.valid) {
      onApplied?.(result);
    }
  };

  const handleClear = () => {
    setCode('');
    clear();
    onCleared?.();
  };

  // ── Applied state: show the locked-in discount with a remove action ──
  if (applied) {
    return (
      <Animated.View entering={FadeInDown.duration(300)} style={s.appliedCard}>
        <IconBubble icon="pricetag-outline" tone="white" size={40} />
        <View style={s.appliedBody}>
          <Text style={s.appliedCode}>{applied.code}</Text>
          <Text style={s.appliedSavings}>{t("You save {amount}", { amount: formatCurrency(applied.discountAmount ?? 0) })}</Text>
        </View>
        <View style={s.appliedRight}>
          <Text style={s.appliedTotal}>{formatCurrency(applied.finalTotal ?? orderTotal)}</Text>
          <Button label={t('Remove')} variant="text" size="sm" danger flush onPress={handleClear} />
        </View>
      </Animated.View>
    );
  }

  // ── Entry state: input + Apply button ──
  const hasProblem = !!(rejected || error);

  return (
    <View style={s.wrapper}>
      <View style={s.inputRow}>
        <TextField
          accessibilityLabel={t('Promo code')}
          placeholder={t('Promo code')}
          value={code}
          onChangeText={setCode}
          autoCapitalize="characters"
          autoCorrect={false}
          editable={!validating}
          returnKeyType="done"
          onSubmitEditing={handleApply}
          containerStyle={s.field}
          boxStyle={hasProblem ? s.fieldBoxError : undefined}
        />
        <Button
          label={t('Apply')}
          variant="secondary"
          style={s.applyButton}
          loading={validating}
          disabled={!canApply && !validating}
          onPress={handleApply}
        />
      </View>

      {hasProblem && (
        <Animated.View entering={FadeInDown.duration(250)}>
          <Notice tone="error" icon="alert-circle">
            {rejected?.message ?? error ?? t('This code cannot be applied')}
          </Notice>
        </Animated.View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: {
    gap: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  field: {
    flex: 1,
    minWidth: 0,
  },
  fieldBoxError: {
    borderColor: colors.border.error,
  },
  applyButton: {
    flexShrink: 0,
    paddingHorizontal: 22,
  },
  // Applied state
  appliedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.tile,
    backgroundColor: colors.mint,
  },
  appliedBody: {
    flex: 1,
    gap: 2,
  },
  appliedCode: {
    ...textStyles.bodyStrong,
    letterSpacing: 1,
  },
  appliedSavings: {
    ...textStyles.label,
    color: colors.primary.dark,
  },
  appliedRight: {
    alignItems: 'flex-end',
  },
  appliedTotal: {
    ...textStyles.bodyStrong,
  },
});
