import { uuid } from 'expo';
import { orderOnce, orderProblem } from '@/features/delivery/utils/orderOnce';
import { ApiError } from '@/services/api/apiClient';
import type { ApiCreatedDelivery } from '@/services/api/types';

jest.mock('expo', () => ({ uuid: { v4: jest.fn() } }));

const DELIVERY = { id: 'd-1' } as ApiCreatedDelivery;
const noAnswer = () => new ApiError(0, { message: 'Network error. Please check your connection.' });

/** A server that gives these answers, one for each time it is asked, and writes down the keys. */
function server(...answers: (ApiCreatedDelivery | Error)[]) {
  const keys: string[] = [];
  const send = (key: string) => {
    keys.push(key);
    const answer = answers.shift();
    return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer!);
  };
  return { keys, send };
}

/** Each test orders something else, because what was not answered is remembered. */
let what: string;
let nth = 0;
beforeEach(() => {
  jest.useFakeTimers();
  what = `order ${++nth}`;
  let made = 0;
  (uuid.v4 as jest.Mock).mockImplementation(() => `${what}, key ${++made}`);
});
afterEach(() => jest.useRealTimers());

/** Settles an order, with the pause before the second try. */
async function settle<T>(order: Promise<T>) {
  const result = order.then(
    (delivery) => ({ delivery }),
    (error: unknown) => ({ error }),
  );
  await jest.runAllTimersAsync();
  return result;
}

describe('orderOnce', () => {
  it('gives every order a key of its own', async () => {
    const { keys, send } = server(DELIVERY, DELIVERY);
    expect(await settle(orderOnce(what, send))).toEqual({ delivery: DELIVERY });
    await settle(orderOnce(what, send));
    expect(keys).toEqual([`${what}, key 1`, `${what}, key 2`]);
  });

  it('asks again by itself when no answer comes, with the same key', async () => {
    const { keys, send } = server(noAnswer(), DELIVERY);
    expect(await settle(orderOnce(what, send))).toEqual({ delivery: DELIVERY });
    expect(keys).toEqual([`${what}, key 1`, `${what}, key 1`]);
  });

  it('does the same when something in front of the server gave up on it', async () => {
    const { keys, send } = server(new ApiError(504, null), DELIVERY);
    expect(await settle(orderOnce(what, send))).toEqual({ delivery: DELIVERY });
    expect(keys).toEqual([`${what}, key 1`, `${what}, key 1`]);
  });

  it('does not ask again when our own server says no', async () => {
    const { keys, send } = server(new ApiError(503, { message: 'The weather is too bad to fly' }));
    await settle(orderOnce(what, send));
    expect(keys).toHaveLength(1);
  });

  it('keeps the key for when the customer tries again, also from another screen', async () => {
    const { keys, send } = server(noAnswer(), noAnswer(), DELIVERY);
    expect(await settle(orderOnce(what, send))).toEqual({ error: noAnswer() });
    await settle(orderOnce(what, send));
    expect(new Set(keys)).toEqual(new Set([`${what}, key 1`]));
  });

  it('does not ask again when the server said no', async () => {
    const refusal = new ApiError(409, { message: 'Promo code used' });
    const { keys, send } = server(refusal);
    expect(await settle(orderOnce(what, send))).toEqual({ error: refusal });
    expect(keys).toHaveLength(1);
  });

  it('keeps the orders apart', async () => {
    const { keys, send } = server(noAnswer(), noAnswer(), DELIVERY);
    await settle(orderOnce(what, send));
    await settle(orderOnce(`${what}, another`, send));
    expect(keys[2]).not.toBe(keys[0]);
  });

  it('takes it for a new order after ten minutes', async () => {
    const { keys, send } = server(noAnswer(), noAnswer(), DELIVERY);
    await settle(orderOnce(what, send));
    jest.advanceTimersByTime(10 * 60_000);
    await settle(orderOnce(what, send));
    expect(keys[2]).not.toBe(keys[0]);
  });

  it('sends two taps at once as one order', async () => {
    const { keys, send } = server(DELIVERY, DELIVERY);
    await Promise.all([settle(orderOnce(what, send)), settle(orderOnce(what, send))]);
    expect(new Set(keys).size).toBe(1);
  });
});

describe('orderProblem', () => {
  it('does not say that it failed when nobody knows', () => {
    const [title, message] = orderProblem(noAnswer());
    expect(title).toBe('No answer');
    expect(message).toMatch(/may have gone through/);
    expect(message).toMatch(/will not be ordered twice/);
  });

  it('gives the reason of the server when it said no', () => {
    expect(orderProblem(new ApiError(409, { message: 'Promo code used' }))).toEqual([
      "Couldn't place the order",
      'Promo code used',
    ]);
  });
});
