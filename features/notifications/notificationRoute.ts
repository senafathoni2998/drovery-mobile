/** The screen that a notification is about, from the data it came with. */
export function notificationRoute(data: unknown) {
  const { deliveryId, ticketId, recurringDeliveryId } = (data ?? {}) as Record<string, unknown>;
  if (typeof deliveryId === 'string') {
    return { pathname: '/delivery-detail', params: { id: deliveryId } } as const;
  }
  if (typeof ticketId === 'string') {
    return { pathname: '/support-ticket', params: { ticketId } } as const;
  }
  if (typeof recurringDeliveryId === 'string') return { pathname: '/recurring-deliveries' } as const;
  return null;
}
