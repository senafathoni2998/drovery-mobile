import { t } from '@/i18n';
import type { ApiDelivery } from '@/services/api/types';
import { statusMeta } from '@/services/deliveryStatus';
import { formatCurrency } from '@/utils/currency';

export interface DeliveryMoney {
  /** How the payment stands, in a word or two. */
  label: string;
  tone: 'success' | 'neutral' | 'warning' | 'danger';
  /** The part of the price that is not paid with credits. */
  price: number;
  /** The part that was paid with credits. */
  credits: number;
  /** What went back to the wallet so far. */
  returned: number;
  /** For a delivery that did not arrive: what happened to the money. */
  note: string | null;
}

/** What a delivery cost, and where that money is now. */
export function deliveryMoney(delivery: ApiDelivery): DeliveryMoney {
  const payment = delivery.payment ?? null;
  const meta = statusMeta(delivery.status);
  const isOffTrack = meta.kind === 'canceled' || meta.exception;

  const price = payment?.amount ?? delivery.estimatedPrice ?? 0;
  const credits = delivery.money?.creditsUsed ?? 0;
  const returned = delivery.money?.returned ?? 0;
  const isRefunded = payment?.status === 'REFUNDED';
  const isCharged = payment?.status === 'COMPLETED' || isRefunded;
  const gaveNothing = !isCharged && credits === 0;

  let chip: Pick<DeliveryMoney, 'label' | 'tone'>;
  if (isRefunded) chip = { label: t('Refunded'), tone: 'neutral' };
  else if (isCharged) chip = { label: t('Paid'), tone: 'success' };
  // Nothing was left to pay, so there is no payment to wait for.
  else if (price === 0) chip = { label: credits > 0 ? t('Paid') : t('Free'), tone: 'success' };
  else if (isOffTrack) chip = { label: t('Not charged'), tone: 'neutral' };
  else if (payment?.status === 'FAILED') chip = { label: t('Failed'), tone: 'danger' };
  else if (payment?.status === 'PROCESSING') chip = { label: t('Processing'), tone: 'warning' };
  else chip = { label: t('Pending'), tone: 'warning' };

  let note: string | null = null;
  if (isOffTrack) {
    if (returned > 0) note = t('{amount} is back in your Drovery wallet.', { amount: formatCurrency(returned) });
    else if (isRefunded) note = t('Your refund is in your Drovery wallet.');
    else if (gaveNothing) note = t('You were not charged.');
    // The one failure that the server does not return the price for.
    else if (meta.kind !== 'canceled' && delivery.failureReason === 'RECIPIENT_UNAVAILABLE') {
      note = t('The price was not returned. Contact support if you need a refund.');
    } else note = t('Your payment has not been returned yet. Please contact support.');
  }

  return { ...chip, price, credits, returned, note };
}
