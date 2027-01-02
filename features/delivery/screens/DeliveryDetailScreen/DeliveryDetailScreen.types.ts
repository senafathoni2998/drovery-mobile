import { t } from "@/i18n";
export type StepState = "done" | "current" | "upcoming";

export interface Delivery {
  id: string;
  status: string;
  from: string;
  to: string;
  sender: string;
  receiver: string;
  pickupAt: string;
  pkg: {
    name: string;
    size: string;
    weight: string;
  };
}

export interface StepAction {
  label: string;
  workflowId: string;
}

export interface Step {
  title: string;
  desc: string;
  action?: StepAction;
}

/** The way of a delivery that goes well. `pickupAt` is the day and time the customer booked. */
export const deliverySteps = (pickupAt: string): Step[] => [
  {
    title: t("Pickup Scheduled"),
    desc: t("The pickup starts on {when}. A drone will come to the pickup location.", { when: pickupAt }),
  },
  {
    title: t("Drone on the Way to Pickup"),
    desc: t("A drone has been dispatched and is heading to the pickup location."),
  },
  {
    title: t("Drone Arrived at Pickup Location"),
    desc: t("Drone arrived at pickup location, package is loaded into the drone storage."),
    action: { label: t("Load package"), workflowId: "load_package" },
  },
  {
    title: t("Drone in Delivery"),
    desc: t("The drone is delivering the package to the drop-off point."),
  },
  {
    title: t("Drone Arrived at Drop-off Location"),
    desc: t("The drone has arrived at the destination and is preparing to drop off the package."),
    action: { label: t("Unload package"), workflowId: "unload_package" },
  },
  {
    title: t("Drone Delivered"),
    desc: t("The drone has successfully delivered the package to the destination point."),
  },
];
