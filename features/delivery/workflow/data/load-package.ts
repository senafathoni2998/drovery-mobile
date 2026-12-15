import { palette } from "@/styles/palette";
import type { Workflow } from "../types";

export const loadPackageWorkflow: Workflow = {
  id: "load_package",
  title: "Load package",
  subtitle: "Follow the steps to load your package to the drone",
  steps: [
    {
      id: "prepare_drone",
      type: "checklist",
      title: "Prepare drone",
      instruction:
        "Before you continue, confirm that the drone meets all of these conditions:",
      items: [
        { id: "on_ground", label: "Drone is on the ground" },
        { id: "propeller_stopped", label: "Propeller has completely stopped" },
        { id: "led_yellow", label: "Drone LED is showing yellow" },
      ],
      next_label: "All conditions met",
    },
    {
      id: "show_qr",
      type: "qr_display",
      title: "Show your QR code",
      instruction:
        "Hold your phone up to the drone camera. The drone scans your QR code and opens the storage box automatically.",
      hint: "Keep the screen bright and steady for the drone camera to scan.",
      next_label: "Box is open",
    },
    {
      id: "scan_drone_qr",
      type: "qr_scan",
      title: "Scan drone QR code",
      instruction:
        "Scan the QR code on the drone's screen to confirm this is the right drone for your delivery.",
      hint: "Point your camera at the QR code shown on the drone display.",
      next_label: "I've scanned the QR",
    },
    {
      id: "put_package",
      type: "instruction",
      title: "Put package in box",
      instruction:
        "Carefully place your package into the open drone box. Make sure it is secured inside before closing.",
      icon: "cube-outline",
      icon_color: palette.greenDark,
      next_label: "Package is in the box",
    },
    {
      id: "press_button_verify",
      type: "drone_button",
      title: "Press drone button",
      instruction:
        "Press the physical button on the drone to confirm you have placed the package inside the storage box.",
      icon: "locate-outline",
      next_label: "Button pressed",
    },
    {
      id: "check_led_green",
      type: "status_check",
      title: "Check drone LED",
      instruction:
        "Check the drone LED indicator. A green LED means the package has been registered and the drone is ready for delivery.",
      indicator: {
        label: "LED is green",
        color: palette.greenGlow,
        description: "Package registered, ready to deliver",
      },
      next_label: "LED is green",
    },
    {
      id: "confirm_takeoff",
      type: "drone_button",
      title: "Confirm and step back",
      instruction:
        "Press the drone button one more time to confirm, then step back at least 3 meters right away so the drone has clear space to take off safely.",
      icon: "locate-outline",
      next_label: "Done",
    },
  ],
};
