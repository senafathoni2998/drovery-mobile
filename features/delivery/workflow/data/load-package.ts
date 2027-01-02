import { t } from "@/i18n";
import { palette } from "@/styles/palette";
import type { Workflow } from "../types";

export const loadPackageWorkflow: Workflow = {
  id: "load_package",
  get title() { return t("Load package"); },
  get subtitle() { return t("Follow the steps to load your package to the drone"); },
  steps: [
    {
      id: "prepare_drone",
      type: "checklist",
      get title() { return t("Prepare drone"); },
      get instruction() { return t("Before you continue, confirm that the drone meets all of these conditions:"); },
      items: [
        { id: "on_ground", get label() { return t("Drone is on the ground"); } },
        { id: "propeller_stopped", get label() { return t("Propeller has completely stopped"); } },
        { id: "led_yellow", get label() { return t("Drone LED is showing yellow"); } },
      ],
      get next_label() { return t("All conditions met"); },
    },
    {
      id: "show_qr",
      type: "qr_display",
      get title() { return t("Show your QR code"); },
      get instruction() { return t("Hold your phone up to the drone camera. The drone scans your QR code and opens the storage box automatically."); },
      get hint() { return t("Keep the screen bright and steady for the drone camera to scan."); },
      get next_label() { return t("Box is open"); },
    },
    {
      id: "scan_drone_qr",
      type: "qr_scan",
      get title() { return t("Scan drone QR code"); },
      get instruction() { return t("Scan the QR code on the drone's screen to confirm this is the right drone for your delivery."); },
      get hint() { return t("Point your camera at the QR code shown on the drone display."); },
      get next_label() { return t("I've scanned the QR"); },
    },
    {
      id: "put_package",
      type: "instruction",
      get title() { return t("Put package in box"); },
      get instruction() { return t("Carefully place your package into the open drone box. Make sure it is secured inside before closing."); },
      icon: "cube-outline",
      icon_color: palette.greenDark,
      get next_label() { return t("Package is in the box"); },
    },
    {
      id: "press_button_verify",
      type: "drone_button",
      get title() { return t("Press drone button"); },
      get instruction() { return t("Press the physical button on the drone to confirm you have placed the package inside the storage box."); },
      icon: "locate-outline",
      get next_label() { return t("Button pressed"); },
    },
    {
      id: "check_led_green",
      type: "status_check",
      get title() { return t("Check drone LED"); },
      get instruction() { return t("Check the drone LED indicator. A green LED means the package has been registered and the drone is ready for delivery."); },
      indicator: {
        get label() { return t("LED is green"); },
        color: palette.greenGlow,
        get description() { return t("Package registered, ready to deliver"); },
      },
      get next_label() { return t("LED is green"); },
    },
    {
      id: "confirm_takeoff",
      type: "drone_button",
      get title() { return t("Confirm and step back"); },
      get instruction() { return t("Press the drone button one more time to confirm, then step back at least 3 meters right away so the drone has clear space to take off safely."); },
      icon: "locate-outline",
      get next_label() { return t("Done"); },
    },
  ],
};
