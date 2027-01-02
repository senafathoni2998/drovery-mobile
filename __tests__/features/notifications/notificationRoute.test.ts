import { notificationRoute } from '@/features/notifications/notificationRoute';

describe('notificationRoute', () => {
  it('leads to the delivery or to the talk with support', () => {
    expect(notificationRoute({ deliveryId: 'd-1', status: 'DELIVERED' })).toEqual({
      pathname: '/delivery-detail',
      params: { id: 'd-1' },
    });
    expect(notificationRoute({ ticketId: 't-1' })).toEqual({
      pathname: '/support-ticket',
      params: { ticketId: 't-1' },
    });
  });

  it('leads to the schedules when one of them could not be ordered', () => {
    expect(notificationRoute({ recurringDeliveryId: 'r-1' })).toEqual({ pathname: '/recurring-deliveries' });
  });

  it.each([[undefined], [null], ['d-1'], [{}], [{ deliveryId: 7 }], [{ ticketId: null }]])(
    'leads nowhere for %p',
    (data) => expect(notificationRoute(data)).toBeNull(),
  );
});
