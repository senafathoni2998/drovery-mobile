# Drovery Mobile — Release Runbook

Android releases are built by `.github/workflows/android-release.yml`: `expo prebuild`
plus Gradle on a GitHub runner, signed with our own upload key, optionally published
to Google Play. No EAS, no build credits, no queue.

**Where the credentials live:** [`docs/CREDENTIALS.md`](./CREDENTIALS.md) — an index of
every key, which cloud project owns it, what breaks without it, and how to replace it.
Read that first if you are picking this project back up.

---

## ⚠️ Two permanent constraints

1. **Do not rename `.github/workflows/android-release.yml`.** `versionCode` comes from
   `github.run_number`, which is counted per workflow file. Renaming or recreating it
   restarts the count at 1, and Play permanently rejects any upload whose `versionCode`
   is not higher than the last one accepted.
2. **Do not lose `~/.drovery-keys/drovery-upload.jks`.** It is not in the repository.
   Keep an offline backup. Recovery is possible only by asking Play support to reset
   the upload key, and only if the app is enrolled in Play App Signing.

---

## One-time setup

### 1. GitHub secrets — required

**Done.** The keystore exists at `~/.drovery-keys/drovery-upload.jks` and all four
secrets are set. Keep an offline backup of that file — it is not in the repository
and cannot be regenerated.

To recreate it from scratch on a new machine:

```bash
./scripts/generate-keystore.sh
```

It is deliberately interactive — passwords are typed at a `keytool` prompt, never
passed as a command-line argument, so they never land in `ps` output or shell
history. It writes `~/.drovery-keys/drovery-upload.jks` and refuses to overwrite an
existing keystore.

Then, Settings → Secrets and variables → Actions → New repository secret:

| Secret | Where it comes from |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 ~/.drovery-keys/drovery-upload.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | the password you chose when running `scripts/generate-keystore.sh` |
| `ANDROID_KEY_ALIAS` | `drovery-upload` |
| `ANDROID_KEY_PASSWORD` | same as `ANDROID_KEYSTORE_PASSWORD` |

Without these the release workflow fails on purpose rather than producing an unsigned bundle.

### 2. GitHub Pages — required before Play submission

Settings → Pages → Build and deployment → Source → **GitHub Actions**.

Then run the **Legal pages** workflow once. It runs `scripts/build-legal-html.mjs`,
which renders the same JSON the in-app Terms/Privacy screen reads into static HTML
under `site/` (gitignored, generated in CI — nothing under `docs/` is committed for
this), and `pages.yml` deploys that to GitHub Pages. The privacy policy URL Play asks
for is:

```
https://senafathoni2998.github.io/drovery-mobile/privacy-policy.html
```

and the address where an account can be deleted without the app, which the data safety form
asks for, is:

```
https://senafathoni2998.github.io/drovery-mobile/delete-account.html
```

### 3. GitHub secrets — each unlocks one feature

| Secret | Unlocks | Consequence if absent |
| --- | --- | --- |
| `GOOGLE_MAPS_API_KEY` | Map rendering | **The release stops.** Android closes an app that draws a map without a key. A build of your own shows a plain surface instead. |
| `GOOGLE_SERVICES_JSON` | Remote push | No FCM token; remote push inert. Local notifications still work. |
| `STRIPE_PUBLISHABLE_KEY` | Native card sheet | The app takes no cards, and says so. |
| `PLAY_SERVICE_ACCOUNT_JSON` | Automated Play upload | Build-only; download the artifact and upload by hand. |

---

## Phase 1 — first release (no Play app yet)

Google will not accept an API upload for an app that has never been uploaded manually.

1. **Actions → Android Release → Run workflow**, `submit: false`.
2. Download the `drovery-<version>-<code>` artifact and unzip it.
3. **Play Console → Create app.** Name `Drovery`, app not game, free.
4. Complete the required declarations: app access, ads, content rating, target audience,
   data safety (use `store/listing/data-safety.md`), and the privacy policy URL above.
5. Store listing: copy from `store/listing/`, upload `store/icon-512.png`,
   `store/feature-graphic.png`, and the six screenshots in `store/screenshots/`.
   Then **Manage translations → Indonesian**, with the texts of `store/listing/id/`
   and the pictures of `store/screenshots/id/`.

   The screenshots are committed and ready. To re-capture them after a UI change you
   need a booted emulator, ImageMagick (its `identify` verifies each capture), and a
   person tapping through the app, followed by a compositing step:
   ```bash
   ./scripts/capture-screenshots.sh boot       # 1. boot an emulator at 1080x1920
   ./scripts/capture-screenshots.sh install    # 2. build + install the release APK

   # 3. Sign in, go to each of the six screens by hand, and capture it. These are
   #    RAW frames. They land in store/screenshots/raw/, which is not in git, and
   #    they are NOT the files you upload to Play.
   ./scripts/capture-screenshots.sh shot 01    # 01..06 -> raw/01.png .. raw/06.png

   # 4. Profile -> Language -> Bahasa Indonesia, and the same six once more.
   ./scripts/capture-screenshots.sh shot id/01 # -> raw/id/01.png .. raw/id/06.png

   ./scripts/capture-screenshots.sh list       # 5. confirm that all twelve are there

   npm run assets                              # 6. composite: puts each frame under its caption
                                                #    and writes store/screenshots/NN.png and
                                                #    store/screenshots/id/NN.png, 1080x1920.
                                                #    THESE are the files you upload to Play.
   ```

   | | Screen |
   |---|---|
   | 01 | Home, with a drone on its way |
   | 02 | Price estimate, filled in |
   | 03 | The details of a delivery in transit |
   | 04 | The same, scrolled to the card for the receiver |
   | 05 | Orders, the current ones |
   | 06 | Recurring deliveries |

   The captions live in `screenshot-captions.txt` next to the texts of each language,
   and are read at compositing time, so wording can change without re-shooting.

   None of the six shows the map, because that needs a build with a Google Maps key. To
   add one, capture it as `07` and give it a line in both caption files.
6. **Release → Testing → Internal testing → Create new release.** Upload the `.aab`.
7. When prompted, **accept Play App Signing.** This is what makes the upload key
   recoverable.

### Verify the first build before you trust it

Downloaded artifact in hand:

```bash
keytool -printcert -jarfile app-release.aab | grep -E 'Owner|SHA256'
```

`Owner` must read `CN=Drovery, …`. If it says `CN=Android Debug`, do not upload it.

---

## Phase 2 — automated publishing

1. Google Cloud Console → create a service account → enable the
   **Google Play Android Developer API** → create a JSON key.
   Walkthrough: <https://github.com/expo/fyi/blob/main/creating-google-service-account.md>
2. Play Console → **Users and permissions** → invite the service-account email →
   grant **Release to testing tracks** for **this app only**. Least privilege: it should
   not be able to touch any other app or account setting.
3. GitHub secret `PLAY_SERVICE_ACCOUNT_JSON` ← the entire JSON file contents, verbatim.
4. **Actions → Android Release → Run workflow**, `submit: true`, `track: internal`,
   `release_status: draft`. Confirm the draft appears in Play Console, then promote it there.

Once you trust the flow, widen it: `track: production`, `release_status: completed`.

---

## Releasing

**Tagged release** — builds and submits to the internal track as a draft:

```bash
# bump "version" in app.json first — that is the versionName users see
git tag v1.0.1
git push origin v1.0.1
```

**Manual release** — Actions → Android Release → Run workflow. Choose the track and
status. `versionName` comes from `app.json`; `versionCode` from the run number either way.

---

## ⚠️ Play policy check before planning a production date

Personal Play developer accounts created after late 2023 must run a closed test with at
least **12 testers opted in continuously for 14 days** before they may apply for
production access. Verify whether this applies to your account in Play Console before
promising a launch date — it is a policy gate, not a technical one, and this pipeline
cannot shorten it. Internal-track releases are unaffected.

---

## Enabling the deferred features

### Google Maps

1. Google Cloud Console → enable **Maps SDK for Android**.
2. Create an API key, then restrict it: Application restrictions → Android apps →
   add package `com.drovery.mobile` with the SHA-1 of the upload key:
   ```bash
   keytool -list -v -keystore ~/.drovery-keys/drovery-upload.jks -alias drovery-upload | grep SHA1
   ```
   Also add the SHA-1 Google shows under **Play App Signing**, or maps will work in your
   local builds and break for real users.
3. Add it as the `GOOGLE_MAPS_API_KEY` secret and re-run the release workflow.

### Push notifications

Nothing in the app or the backend needs changing. `PushRegistrar` (mounted in
`app/_layout.tsx`) already registers a token after sign-in, and the backend already
delivers through Expo's push API — `notifications.service.ts` posts to
`https://exp.host/--/api/v2/push/send`. What is missing is credentials.

Delivery runs through three parties, and it stays silent until all three line up:

```
app  --FCM token-->  Expo push service  --FCM v1-->  Firebase  -->  device
      needs                needs                     needs
 google-services.json   EAS project id        FCM service account key
```

**1. Expo project id**

**Already done.** `app.json` carries it:

```json
"extra": { "eas": { "projectId": "bf5da723-0e06-4bd7-9dcf-1cc16abd98b8" } },
"owner": "senafathonis-team"
```

It lives in `app.json` rather than a secret because it is not one — the project id
ships inside every APK, and Expo's own docs keep it in the config. One source of
truth means a local build and a CI build register against the same project without
any extra wiring. `app.config.ts` still honours an `EAS_PROJECT_ID` environment
variable as an override, so the workflow's line is a harmless escape hatch, not a
requirement.

If you ever need to redo this: the package is `eas-cli`, not `eas` — `npx eas init`
fails with "could not determine executable to run". Use `npx eas-cli@latest init`,
or install globally and run plain `eas init`. Note that `eas init` will offer to
overwrite `slug` with whatever the Expo project is called; the correct value here is
`drovery-mobile`.

**2. Firebase project and `google-services.json`**

Firebase Console → Add project → Add app → **Android**, package name exactly
`com.drovery.mobile`. Download `google-services.json`.

Add its **entire contents, verbatim** as the GitHub secret `GOOGLE_SERVICES_JSON` —
plain JSON, not base64. The release workflow writes it to a temp file, parses it to
catch a malformed paste, passes the path to `expo prebuild`, and deletes it in an
`if: always()` step.

`google-services.json` is gitignored on purpose. For a local build, export the path
instead:

```bash
export GOOGLE_SERVICES_JSON_PATH=./google-services.json
```

**3. FCM v1 service account key uploaded to Expo**

Firebase Console → Project settings → **Service accounts** → Generate new private key.
Then upload that JSON to your Expo project's Android push credentials.

Use the **Expo dashboard** for this: expo.dev → your project → Credentials → Android
→ FCM V1 service account key → Upload. The `eas credentials` CLI needs an `eas.json`,
which this repo deliberately does not have — it was removed so that no second,
divergent signing path can exist alongside the Gradle build. Do not add one back just
to upload a credential.

This is the step people skip. Without it the app gets an FCM token and the backend
sends to Expo happily, but Expo has no credential to hand Firebase, so nothing is
delivered — and no error surfaces anywhere in your logs.

**4. Re-run the release workflow**

The verify step now asserts the Firebase config actually reached the bundle: it fails
the build if `GOOGLE_SERVICES_JSON` was supplied but no `google_app_id` resource is
present. If the secret is absent it emits a warning instead, and the build proceeds
with remote push inert.

**Verifying it works.** Install from the internal testing track on a real device, sign
in, and change a delivery's status from the admin console or the backend. The
notification should arrive within seconds. Testing on an emulator is unreliable —
Google Play services push delivery to emulators is inconsistent.

---

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| `Version code N has already been used` | `run_number` regressed — the workflow file was renamed. Bump past the highest used code. |
| Upload rejected, wrong signing key | The bundle was debug-signed. Check the workflow's verify step and `plugins/withAndroidSigning.js`. |
| Maps grey in production only | The API key is not restricted to the **Play App Signing** SHA-1, only to your upload key. |
| Push works in a dev build, not in production | FCM credentials are missing from the Expo project. |
| `withAndroidSigning: no signingConfigs block` | Expo bumped its Android template. Refresh `__tests__/fixtures/app-build.gradle.txt` and update the transform. |
