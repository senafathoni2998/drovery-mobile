# Drovery Mobile — Release Runbook

Android releases are built by `.github/workflows/android-release.yml`: `expo prebuild`
plus Gradle on a GitHub runner, signed with our own upload key, optionally published
to Google Play. No EAS, no build credits, no queue.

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

**Nothing in this runbook works until this is done.** The keystore has not been
generated yet — no key exists, and none of the four secrets below are set.

Generate it once, locally:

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

### 3. GitHub secrets — optional, each unlocks one feature

| Secret | Unlocks | Consequence if absent |
| --- | --- | --- |
| `GOOGLE_MAPS_API_KEY` | Map rendering | **Map screens render grey.** Tracking still works; you just cannot see it. |
| `EAS_PROJECT_ID` | Expo push token | `getExpoPushTokenAsync` is skipped; no remote push. |
| `STRIPE_PUBLISHABLE_KEY` | Native card sheet | Falls back to the manual card form. |
| `PLAY_SERVICE_ACCOUNT_JSON` | Automated Play upload | Build-only; download the artifact and upload by hand. |

---

## Phase 1 — first release (no Play app yet)

Google will not accept an API upload for an app that has never been uploaded manually.

1. **Actions → Android Release → Run workflow**, `submit: false`.
2. Download the `drovery-<version>-<code>` artifact and unzip it.
3. **Play Console → Create app.** Name `Drovery`, app not game, free.
4. Complete the required declarations: app access, ads, content rating, target audience,
   data safety (use `store/listing/data-safety.md`), and the privacy policy URL above.
5. Store listing: copy from `store/listing/`, upload `store/icon-512.png` and
   `store/feature-graphic.png`. **The eight screenshots have not been captured yet** —
   `store/screenshots/` does not exist in the repo. The capture tooling is committed
   and tested, but it needs a booted emulator, ImageMagick installed locally (its
   `identify` command verifies each capture and the final composited sizes), and a
   person tapping through the app, followed by a compositing step — six steps, in
   this order:
   ```bash
   ./scripts/capture-screenshots.sh boot       # 1. boot an emulator at 1080x1920
   ./scripts/capture-screenshots.sh install    # 2. build + install the release APK

   # 3. Sign in (demo@drovery.com / demo123), navigate to each of the eight
   #    screens by hand, and capture it. These are RAW frames — they land in
   #    store/screenshots/raw/, an intermediate, gitignored directory, NOT the
   #    files you upload to Play.
   ./scripts/capture-screenshots.sh shot 01    # repeat for 01..08 -> raw/01.png .. raw/08.png

   ./scripts/capture-screenshots.sh list       # 4. confirm all eight raw frames were captured

   npm run assets                              # 5. composite: reads store/screenshots/raw/NN.png +
                                                #    store/listing/screenshot-captions.txt, writes the
                                                #    captioned 1080x1920 files to store/screenshots/NN.png
                                                #    -- THESE are the files you upload to Play.

   identify -format '%f %wx%h\n' store/screenshots/0*.png   # 6. verify all eight are exactly 1080x1920
   ```
   Captions for each are in `store/listing/screenshot-captions.txt`. Upload the
   composited `store/screenshots/01.png` … `08.png` — not the `raw/` frames — to
   the store listing.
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

1. Create an Expo account, run `npx eas init` locally once to obtain a project id,
   and add it as the `EAS_PROJECT_ID` secret.
2. Create a Firebase project, add an Android app with package `com.drovery.mobile`,
   and upload the **FCM v1 service account key** to your Expo project's Android
   credentials.
3. Re-run the release workflow. `registerForPushNotifications()` already handles the
   absent case, so nothing in the app changes.

---

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| `Version code N has already been used` | `run_number` regressed — the workflow file was renamed. Bump past the highest used code. |
| Upload rejected, wrong signing key | The bundle was debug-signed. Check the workflow's verify step and `plugins/withAndroidSigning.js`. |
| Maps grey in production only | The API key is not restricted to the **Play App Signing** SHA-1, only to your upload key. |
| Push works in a dev build, not in production | FCM credentials are missing from the Expo project. |
| `withAndroidSigning: no signingConfigs block` | Expo bumped its Android template. Refresh `__tests__/fixtures/app-build.gradle.txt` and update the transform. |
