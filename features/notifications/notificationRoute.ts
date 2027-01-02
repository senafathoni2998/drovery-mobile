/** The screen that a notification is about, from the data it came with. */
export function notificationRoute(data: unknown) {
  const { deliveryId, ticketId } = (data ?? {}) as { deliveryId?: unknown; ticketId?: unknown };
  if (typeof deliveryId === 'string') {
    return { pathname: '/delivery-detail', params: { id: deliveryId } } as const;
  }
  if (typeof ticketId === 'string') {
    return { pathname: '/support-ticket', params: { ticketId } } as const;
  }
  return null;
}
