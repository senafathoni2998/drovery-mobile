import type { IoniconName } from "@/components/ui";
import type { DeliveryTime } from "@/features/delivery/utils/deliveryTime";

export interface Delivery {
  id: string;         // trackingId — displayed to user
  deliveryId: string; // database UUID — used for API/navigation
  title: string;
  status: string;     // the API status (IN_TRANSIT, …) — the shared StatusChip turns it into a label and tone
  exception: boolean; // RETURNING etc.: the progress bar must not read as normal happy-path progress
  progress: number;
  when: DeliveryTime | null; // the arrival if known, else the pickup; its label says which
  receiver: string;
  fromAddress: string;
  toAddress: string;
}

export interface RecentItem {
  id: string;         // trackingId — displayed to user
  deliveryId: string; // database UUID — used for API/navigation
  title: string;
  sub: string;
}

export type QuickActionKey = "new" | "workflow" | "track" | "price";

export interface QuickAction {
  key: QuickActionKey;
  label: string;
  icon: IoniconName;
}
