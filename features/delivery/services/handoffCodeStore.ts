import * as SecureStore from 'expo-secure-store';

/**
 * On-device cache for a delivery's recipient handoff code. The backend returns
 * the 6-digit code EXACTLY ONCE, when the delivery is ordered, and can only
 * replace it afterwards. So the customer (who is often the recipient) needs a way
 * to re-read their own code at drop-off. We keep it in the OS keychain/keystore
 * (encrypted at rest, same as the auth tokens) for the delivery's active lifetime,
 * then clear it once the delivery settles.
 *
 * Security trade-off (accepted): a plaintext OTP lives in the device's encrypted
 * keychain while the delivery is in flight. It's device-local (not a network
 * surface), never logged, and never synced to the cloud. Possession of the code
 * WITHOUT the owner's account still can't finalize the delivery — the backend
 * enforces a 5-attempt cap and owner-JWT scoping on /confirm-handoff.
 */
const key = (deliveryId: string) => `drovery_handoff_${deliveryId}`;

export function saveHandoffCode(deliveryId: string, code: string): Promise<void> {
  return SecureStore.setItemAsync(key(deliveryId), code);
}

/**
 * Keeps the code that came with a delivery. For the API calls that return one, so that no screen
 * has to think of it. Never throws: the order has gone through, also when this fails.
 */
export async function keepHandoffCode<T extends { id: string; handoffCode?: string }>(
  delivery: T,
): Promise<T> {
  // Without one when the same order was sent again after the customer got a new code.
  if (!delivery.handoffCode) return delivery;
  try {
    await saveHandoffCode(delivery.id, delivery.handoffCode);
  } catch {
    // The customer still sees it once, and can get a new one at drop-off.
  }
  return delivery;
}

export function getHandoffCode(deliveryId: string): Promise<string | null> {
  return SecureStore.getItemAsync(key(deliveryId));
}

export function clearHandoffCode(deliveryId: string): Promise<void> {
  return SecureStore.deleteItemAsync(key(deliveryId));
}
