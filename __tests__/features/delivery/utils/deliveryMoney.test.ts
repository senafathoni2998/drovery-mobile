import { deliveryMoney } from '@/features/delivery/utils/deliveryMoney';
import type { ApiDelivery } from '@/services/api/types';

const paid = { status: 'COMPLETED', amount: 16.33 };
const money = (delivery: Record<string, unknown>) =>
  deliveryMoney({
    status: 'IN_TRANSIT',
    estimatedPrice: 16.33,
    failureReason: null,
    payment: paid,
    money: { creditsUsed: 0, returned: 0 },
    ...delivery,
  } as unknown as ApiDelivery);

describe('deliveryMoney', () => {
  describe('on its way, or arrived', () => {
    it.each([
      ['a card that paid', { payment: paid }, 'Paid', 'success'],
      ['a payment that is not there yet', { payment: { ...paid, status: 'PENDING' } }, 'Pending', 'warning'],
      ['a payment that is being made', { payment: { ...paid, status: 'PROCESSING' } }, 'Processing', 'warning'],
      ['a payment that failed', { payment: { ...paid, status: 'FAILED' } }, 'Failed', 'danger'],
      ['an order without a payment yet', { payment: null }, 'Pending', 'warning'],
    ])('tells %s', (_what, delivery, label, tone) => {
      expect(money(delivery)).toMatchObject({ label, tone, price: 16.33, note: null });
    });

    it('does not wait for a payment when credits covered everything', () => {
      expect(
        money({ estimatedPrice: 0, payment: null, money: { creditsUsed: 16.33, returned: 0 } }),
      ).toMatchObject({ label: 'Paid', price: 0, credits: 16.33 });
    });

    it('does not wait for one when a promo did either', () => {
      expect(money({ estimatedPrice: 0, payment: null })).toMatchObject({ label: 'Free', note: null });
    });

    it('tells what support gave back, without calling all of it refunded', () => {
      expect(money({ status: 'DELIVERED', money: { creditsUsed: 0, returned: 5 } })).toMatchObject({
        label: 'Paid',
        returned: 5,
        note: null,
      });
    });
  });

  describe('not arrived', () => {
    it.each([['CANCELED'], ['DELIVERY_FAILED'], ['RETURNING'], ['RETURNED_TO_BASE']])(
      'says how much is back, for %s',
      (status) => {
        expect(
          money({
            status,
            payment: { ...paid, status: 'REFUNDED' },
            money: { creditsUsed: 2, returned: 18.33 },
          }),
        ).toMatchObject({ label: 'Refunded', note: '$18.33 is back in your Drovery wallet.' });
      },
    );

    it.each([
      ['the payment was never made', { ...paid, status: 'PENDING' }],
      ['the payment failed', { ...paid, status: 'FAILED' }],
      ['there is no payment on record', null],
    ])('says that nothing was charged when %s', (_why, payment) => {
      expect(money({ status: 'CANCELED', payment })).toMatchObject({
        label: 'Not charged',
        note: 'You were not charged.',
      });
    });

    it('sends the customer to support when the money is not back', () => {
      const note = 'Your payment has not been returned yet. Please contact support.';
      expect(money({ status: 'CANCELED' }).note).toBe(note);
      expect(money({ status: 'DELIVERY_FAILED', failureReason: 'WEATHER_ABORT' }).note).toBe(note);
      // Credits are money too.
      expect(
        money({ status: 'CANCELED', payment: null, money: { creditsUsed: 4, returned: 0 } }).note,
      ).toBe(note);
    });

    it('does not promise a refund for the one failure that has none', () => {
      expect(money({ status: 'DELIVERY_FAILED', failureReason: 'RECIPIENT_UNAVAILABLE' }).note).toBe(
        'The price was not returned. Contact support if you need a refund.',
      );
    });
  });

  it('still says where a refund went when the server does not say how much', () => {
    expect(
      money({ status: 'CANCELED', payment: { ...paid, status: 'REFUNDED' }, money: undefined }).note,
    ).toBe('Your refund is in your Drovery wallet.');
  });
});
