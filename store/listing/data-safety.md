# Play Data Safety — Drovery

Fill the Play Console form from this. Every entry below was checked against the
permissions the app actually requests and the data the backend actually stores.

## Data collected and shared

| Data type | Collected | Shared | Purpose | Optional? |
| --- | --- | --- | --- | --- |
| Name | Yes | No | Account management, delivery handoff | Required |
| Email address | Yes | No | Account management, transactional email | Required |
| Phone number | Yes | No | Delivery coordination | Required |
| Physical address | Yes | No | Pickup and delivery points | Required |
| Approximate location | Yes | No | Address entry and price estimation | Required |
| Precise location | Yes | No | Pickup/drop-off pinning, live tracking map | Required |
| Payment info | Yes | Yes — payment processor (Stripe) | Processing delivery charges | Required |
| Purchase history | Yes | No | Order history, support, disputes | Required |
| Photos | Yes | No | Proof of delivery | Required for the handoff step |
| App interactions | Yes | No | Delivery status and app functionality | Required |
| Device or other IDs | Yes | No | Delivering push notifications | Required for the notifications feature |
| Crash logs / diagnostics | No | No | — | — |
| Advertising ID | No | No | — | — |

## Answers to the form's other questions

- **Is data encrypted in transit?** Yes — TLS on all API and WebSocket traffic.
- **Can users request data deletion?** Yes — via `privacy@drovery.com`, per the
  "Your Rights" section of the privacy policy.
- **Is data collected required, or can users opt out?** The items above are
  required to perform a delivery. Notifications are optional.
- **Is any data used for advertising or marketing?** No.
- **Is any data sold?** No.

## Location specifics

The app declares `ACCESS_FINE_LOCATION` and `ACCESS_COARSE_LOCATION`,
requested through `expo-location` with a foreground usage string. There is
**no** `ACCESS_BACKGROUND_LOCATION`, so the prominent-disclosure flow for
background location does not apply. Do not tick background location on the
form.

## Notes to check before submitting

- Payment card data is handled by Stripe's SDK; card numbers do not reach the
  Drovery backend. Declare payment info as shared with a processor.
- If the Stripe key ships empty, the app falls back to a manual card form.
  Confirm what that form transmits before declaring anything different.
- The "Device or other IDs" row is the Expo push token registered in
  `services/notifications/push.ts` (`notificationApi.registerDevice`) — it
  identifies the device for delivering push notifications, not for
  advertising. It is not an advertising identifier; the "Advertising ID: No"
  row above is unaffected.
