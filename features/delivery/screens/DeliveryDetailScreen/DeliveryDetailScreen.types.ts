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
    title: "Pickup Scheduled",
    desc: `The pickup starts on ${pickupAt}. A drone will come to the pickup location.`,
  },
  {
    title: "Drone on the Way to Pickup",
    desc: "A drone has been dispatched and is heading to the pickup location.",
  },
  {
    title: "Drone Arrived at Pickup Location",
    desc: "Drone arrived at pickup location, package is loaded into the drone storage.",
    action: { label: "Load package", workflowId: "load_package" },
  },
  {
    title: "Drone in Delivery",
    desc: "The drone is delivering the package to the drop-off point.",
  },
  {
    title: "Drone Arrived at Drop-off Location",
    desc: "The drone has arrived at the destination and is preparing to drop off the package.",
    action: { label: "Unload package", workflowId: "unload_package" },
  },
  {
    title: "Drone Delivered",
    desc: "The drone has successfully delivered the package to the destination point.",
  },
];
