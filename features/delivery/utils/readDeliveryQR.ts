import { reasonOf } from '@/hooks/useLoaded';
import { workflowApi } from '../services/workflowApi';
import { t } from '@/i18n';

/** The delivery that a scanned QR code belongs to, by the word of the server. Or why not. */
export async function readDeliveryQR(
  data: string,
): Promise<{ deliveryId: string; problem?: undefined } | { problem: string }> {
  try {
    const { valid, deliveryId, reason } = await workflowApi.validateQR(data);
    if (valid && deliveryId) return { deliveryId };
    return {
      problem:
        reason === 'expired'
          ? t('This QR code is too old. Ask for a new one.')
          : t('This is not the QR code of a Drovery delivery.'),
    };
  } catch (failure) {
    return { problem: reasonOf(failure) };
  }
}
