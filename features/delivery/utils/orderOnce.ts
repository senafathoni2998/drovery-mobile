import { uuid } from 'expo';
import { ApiError } from '@/services/api/apiClient';
import type { ApiCreatedDelivery } from '@/services/api/types';

const SECOND_TRY_MS = 1_500;
const REMEMBER_MS = 10 * 60_000;

/** The keys of orders that are on their way, or whose answer never came. */
const open = new Map<string, { key: string; since: number }>();

const isUnanswered = (error: unknown) => error instanceof ApiError && error.status === 0;

/**
 * Places an order once, however often it has to be sent. The server knows it by its key: the same
 * key gives the delivery that was made the first time.
 *
 * An answer can get lost after the order went through, so without one it is sent again with the
 * same key: once by itself, and then whenever the customer tries again. `what` is how this order
 * is recognised until then, like `again:<delivery id>`.
 */
export async function orderOnce(
  what: string,
  send: (key: string) => Promise<ApiCreatedDelivery>,
): Promise<ApiCreatedDelivery> {
  let order = open.get(what);
  if (!order || Date.now() - order.since >= REMEMBER_MS) {
    order = { key: uuid.v4(), since: Date.now() };
    open.set(what, order);
  }
  const { key } = order;

  const delivery = await send(key).catch(async (error) => {
    if (!isUnanswered(error)) throw error;
    await new Promise((resolve) => setTimeout(resolve, SECOND_TRY_MS));
    return send(key);
  });
  open.delete(what);
  return delivery;
}

/** The title and the text for an order that did not work out. */
export function orderProblem(error: unknown): [title: string, message: string] {
  return isUnanswered(error)
    ? [
        'No answer',
        'We could not reach Drovery, so your order may have gone through or not. Try again: it will not be ordered twice.',
      ]
    : ["Couldn't place the order", error instanceof Error ? error.message : 'Please try again.'];
}
