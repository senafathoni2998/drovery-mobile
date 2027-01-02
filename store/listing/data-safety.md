# Play Data Safety — Drovery

Fill the Play Console form from this. Every entry below was checked against the
permissions the app actually requests and the data the backend actually stores.

## Data collected and shared

| Data type | Collected | Shared | Purpose | Optional? |
| --- | --- | --- | --- | --- |
| Name | Yes | No | Account management, delivery handoff | Required |
| Email address | Yes | No | Account management, transactional email | Required |
| Phone number | Yes | No | Delivery coordination: of the customer, and of the receiver | Optional |
| Physical address | Yes | No | Pickup and delivery points | Required |
| Approximate location | Yes | No | "Use my current location" for an address | Optional |
| Precise location | Yes | No | "Use my current location" for an address | Optional |
| Payment info | No, until the Stripe key ships | — | — | — |
| Purchase history | Yes | No | Order history, support, disputes | Required |
| Photos | Yes | No | A photo of a delivered package, that the customer can add | Optional |
| Messages to support | Yes | No | Answering them | Optional |
| App interactions | Yes | No | Delivery status and app functionality | Required |
| Device or other IDs | Yes | No | Delivering push notifications | Required for the notifications feature |
| Crash logs / diagnostics | No | No | — | — |
| Advertising ID | No | No | — | — |

## Answers to the form's other questions

- **Is data encrypted in transit?** Yes — TLS on all API and WebSocket traffic.
- **Can users request data deletion?** Yes — in the app (Profile → Delete account).
  The form also asks for a web address for it:
  `https://senafathoni2998.github.io/drovery-mobile/delete-account.html`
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

- Cards are entered in the sheet of Stripe, or not at all: the app has no form for them
  any more. With `STRIPE_PUBLISHABLE_KEY` in the release, declare "Payment info" as
  collected and as shared with a processor.
- An address that is typed or tapped on the map goes to our own server, which asks
  OpenStreetMap (Nominatim) for its place. That is the address and nothing about the
  customer.
- The "Device or other IDs" row is the Expo push token registered in
  `services/notifications/push.ts` (`notificationApi.registerDevice`) — it
  identifies the device for delivering push notifications, not for
  advertising. It is not an advertising identifier; the "Advertising ID: No"
  row above is unaffected.
