/** The screen with what a notification is about, or null when that has none. */
export function notificationRoute(data: unknown) {
  const { deliveryId } = (data ?? {}) as { deliveryId?: unknown };
  if (typeof deliveryId !== 'string') return null;
  return { pathname: '/delivery-detail', params: { id: deliveryId } } as const;
}
