import { t } from "@/i18n";
import type {
  DeliveryStatus as ApiDeliveryStatus,
  DeliveryFailureReason,
} from "@/services/api/types";

// Tab keys = the server-side list filter (distinct from a per-delivery status).
export type TabKey = "current" | "scheduled" | "completed" | "canceled";
// Back-compat alias: existing imports use DeliveryStatus to mean the tab key.
export type DeliveryStatus = TabKey;

export type DeliveryItem = {
  id: string;       // trackingId — displayed to user
  deliveryId: string; // database UUID — used for API calls
  title: string;
  // The REAL per-delivery status (drives the chip via statusMeta) — NOT the tab.
  status: ApiDeliveryStatus;
  failureReason?: DeliveryFailureReason | null;
  subtitle?: string;
};

export type SortOption = "recent" | "title" | "status";

export const TABS: { key: TabKey; label: string }[] = [
  { key: "current", get label() { return t("Current"); } },
  { key: "scheduled", get label() { return t("Scheduled"); } },
  { key: "completed", get label() { return t("Completed"); } },
  { key: "canceled", get label() { return t("Canceled"); } },
];
