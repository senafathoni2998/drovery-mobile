import type { ApiCreatedDelivery } from '@/services/api/types';

/** Where every way to order ends: the screen with the price and the handoff code to share. */
export function orderPlaced(delivery: ApiCreatedDelivery) {
  return {
    pathname: '/delivery-congratulations',
    params: {
      deliveryId: delivery.id,
      orderId: delivery.trackingId,
      from: delivery.fromAddress,
      to: delivery.toAddress,
      receiver: delivery.receiver,
      pickupDate: delivery.pickupDate.slice(0, 10), // midnight UTC on the wire
      pickupTime: delivery.pickupTime,
      price: String(delivery.estimatedPrice),
      handoffCode: delivery.handoffCode,
    },
  } as const;
}
