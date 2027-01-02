import type { Draft } from "@/features/delivery/utils/draft";

export interface CreateDeliveryFormData extends Draft {
  /** Whether the customer chooses a time. Otherwise the drone comes as soon as possible. */
  later: boolean;
}
