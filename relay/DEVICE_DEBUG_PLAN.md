# Devices, debugging, speed and cleanup · plan and checklists

**Status: PLAN, waiting for owner approval.** Written 10 December 2026 for branch `design/premium-b-scroll`. Nothing in this plan has been built yet.

The plan collects the owner's requests from 10 December:
- a debug logging system for the app and website, with an on/off switch
- iPhone testing from the owner's Mac
- phone Back never closes a flow
- an iPhone checklist
- speed under 500 ms
- the real Rhythm Biome app on the emulator, opening Variant B
- the opening animation
- removing the legacy app and website

It also adds items the owner did not list.

## What I found

| Item | Current state |
|---|---|
| App on the emulator | `com.rhythmbiome.d0specimen` is the old 27 November APK. Variant B runs only inside **Expo Go**, which has Expo's icon. |
| App name and icon | `app.json` names the app **"Rhythm Biome D0"**. The Rhythm Biome icon and adaptive icon are already set and would appear in a real build. |
| Dev build support | `expo-dev-client` is already installed, so a branded development build is possible without new dependencies. |
| Opening animation | `LaunchSplash` already turns the logo and shows a progress bar during updates. `brandMotion.nativeOpening = 'daily'` plays it **once per day**. Expo Go also shows its own splash first. |
| Legacy code | `/home/riki/Documents/ChatGPT/rhythm_biome` is **not a git checkout**. It holds the legacy `design-lab`, `apps` and `packages`, but also files to keep: CLAUDE.md, the planning pack, `assets`, the references and the relay history. The git repository with `main` (legacy) and `design/premium-b-scroll` (Variant B) is `.variant-b-recovery/checkout`. |
| Servers running now | Website on port 3293 (Variant B production build) and Metro on port 8103 (Variant B, no file watching). |

---

## 1 · Debug logging system

**Goal:** when debugging is on, every meaningful step in the app, website and server is logged with its timing. When debugging is off, nothing is logged, and store builds contain no debug code at all.

### Design

- **One logger** in `design-lab/shared`, used by the app, the website and the API.
  - Each entry has: time, level, area, event, duration where it has one, screen, platform, build, and a session id.
- **Levels:** `debug` (every step), `info` (actions and results), `warn` and `error`.
- **Areas:** each can be switched separately, so you can say "only cart, in full detail". The areas are:
  - `nav`, `api`, `kit-finder`, `checkin`, `cart`, `checkout`, `auth`, `catalog`, `care`, `images`, `perf` and `app` (start-up, background and foreground)
- **Automatic logging, rather than print statements on every line:**
  - every screen change, with where it came from and how long it took to draw
  - every server request: method, path, status, duration and a request id that matches the server's log
  - every error boundary, unhandled promise and crash
  - app start timings: splash shown, fonts loaded, first screen drawn
- **Detailed steps in the important flows:**
  - kit finder: each question shown, answered (the answer **id only**), and the result target
  - check-in: save, queue, sync, conflict and retry
  - cart and checkout: add, quantity, quote and payment step
  - sign-in and sign-out
  - catalogue: loading, cache hit and error
- **Personal data is removed before anything is written.** The logger drops or masks:
  - moods and answer values beyond their ids
  - report contents
  - names, emails, phone numbers and addresses
  - passwords, tokens and cookies
  - free text

  A test fails if a known personal field reaches a log entry.

### Switches

| Build | How debugging is controlled |
|---|---|
| Development (Expo Go or dev build, `next dev`) | On by default. Settings → Reviewer tools → Debug logging: Off / Errors / Info / Everything, plus area toggles. |
| Test or preview builds | Off by default. The same switch in Reviewer tools turns it on. |
| Website | Off by default. A hidden switch for reviewers: `?debug=1` stored in the browser, or the Reviewer panel. Refused on the production domain unless an environment flag allows it. |
| **Store / production builds** | **Debug code is removed when the app is built** (`__DEV__` and environment checks, plus a build step that strips `debug` and `info` calls). It costs nothing, and nothing debug-related ships. |
| All builds | Errors are always recorded in a small, personal-data-free error report. Sending it off the phone in the store build needs the owner's choice of service and the customer's consent. |

**Why the switch is not enough on its own:** a switched-off logger still runs a tiny check, and its arguments are still built, on every call. Removing the code at build time is what makes store builds truly free of it.

### Live feed to this computer

- A small **log collector** runs here, for example on port 8199. It is development-only and never deployed.
- The Android emulator, the iPhone Simulator on the Mac and the website send their debug entries to it in batches.
- It writes one combined file per day, `design-lab/.debug-logs/` (git-ignored), and shows a live view in the terminal. Claude reads that feed directly.
- Metro already streams app errors and `console` output to this computer, as long as the app loads from Metro here.

---

## 2 · Back always goes to the previous page

**Rule for every screen on Android and iPhone:** the phone's Back (the Android button or gesture, and the iPhone swipe from the left edge) goes to the **previous page or step**. It never closes a whole flow, and never leaves the app from a page inside it.

- [ ] **Kit finder: use one back handler for every kind of Back.** The handler (React Navigation's `usePreventRemove` / `beforeRemove`) catches Android Back, the iPhone swipe and the header arrow. Each one steps back one question; only on the intro screen does Back leave. Close (✕) is the only control that leaves straight away. The current Android-only `BackHandler` is replaced.
- [ ] **Kit finder on iPhone:** check that a swipe from the left edge moves back one question rather than dismissing the screen. If iOS can't step back gracefully, turn off the swipe-to-close gesture on this screen.
- [ ] **Checkout, sign-in and other multi-step screens:** audit every screen that keeps steps in its own state and apply the same rule.
- [ ] **Direct links with no history** (for example a cold link to `/kit-finder` or a journey) go back to the right parent page (`coldBackDestinations`) instead of closing the app.
- [ ] **Tabs:** Back from Solutions, Shop, Log or Account returns to Home. Back from Home leaves the app, which is normal on Android.
- [ ] **Website:** the browser Back button steps through the kit finder questions once it is built there. Each step changes the page address.

---

## 3 · iPhone checklist (run on the Mac's Simulator, then on a real iPhone)

### Setup

**On the Mac (the owner does these):**
1. Install Xcode, open it once, and install an iOS Simulator runtime.
   - **On macOS 15 (Sequoia):** the App Store only offers Xcode 27, which needs macOS Tahoe 26.6, so it refuses to install. There are two ways round this:
     - Upgrade to macOS Tahoe if the Mac supports it.
     - Or update to the newest macOS 15 (15.6 or later), then get **Xcode 26.3** from developer.apple.com/download/all with a free Apple ID. That version works with our Expo SDK 54.
2. Use the same Wi-Fi as this computer.
3. Optional: turn on Remote Login (SSH) so Claude can take Simulator screenshots and read its logs. It gives remote access to the Mac, so it is the owner's choice.

**On this computer:**
- Start Metro so devices on the network can reach it, instead of `--localhost`.
- Give the owner the address to open in Expo Go in the Simulator.

### Screens and areas to check

- [ ] **Top of the screen:** the notch / Dynamic Island and the status bar. Check that no text sits under it on any screen. The opaque strip under the status bar must work on iPhone too.
- [ ] **Bottom of the screen:** the home indicator. The tab bar, footer buttons (kit finder, Log, cart, checkout) and sheets must sit above it.
- [ ] **Fonts:** Hanken Grotesk loads on iOS with all four weights, and the mono font shows prices. No text falls back to the system font or gets cut off.
- [ ] **Shadows and borders:** cards, buttons and sheets look the same as on Android. iOS uses `shadow*` styles where Android uses `elevation`.
- [ ] **Keyboard:** the sign-in, address and checkout fields stay visible above the keyboard, and the footer button stays reachable. Test both the Return key and tapping outside the field.
- [ ] **Scrolling:** the Home carousel snaps correctly, the Popular kits and icon rows scroll smoothly, there's no double-bounce, and pull-to-refresh behaves where we have it.
- [ ] **Swipe back:** works on every stack screen and follows section 2.
- [ ] **Dark mode:** check every new screen (Home, Solutions, kit finder, Shop).
- [ ] **Large text (Dynamic Type):** go up to the largest sizes. Nothing overlaps, and buttons still fit.
- [ ] **VoiceOver:** labels, the order things are read, the radio and checkbox states in the kit finder, and the progress bar.
- [ ] **Reduce Motion:** the carousel doesn't auto-advance and the opening animation shows its still version.
- [ ] **Photos and icons:** sharp, not stretched. The solution icons are tinted correctly.
- [ ] **Links:** WhatsApp and support links open, and `rhythmbiome-d0://` deep links open the right page.
- [ ] **Secure storage:** signing in survives an app restart, and signing out clears it.
- [ ] **Smallest and largest phones:** iPhone SE and iPhone Pro Max sizes.

**After the checks:** the debug log from the Simulator is reviewed for warnings and errors, and every issue goes on the repair list.

---

## 4 · Speed: the 500 ms budget

**Goal:** everything the user does responds within **500 ms**. Where loading takes longer, the existing microbe loading animation shows straight away, with no blank screen.

| What | Target | How it's measured |
|---|---|---|
| A tap shows a visible response (pressed state, opening a screen) | under 100 ms | `perf` log: time from tap to the next frame |
| Switching tabs | under 150 ms | `nav` log |
| Opening a screen from data already loaded | under 300 ms | `nav` log: render time |
| Opening a screen that needs the server (catalogue, journey, orders) | under 500 ms at p95 on a normal connection, with a placeholder showing within 100 ms | `api` + `nav` logs |
| Kit finder: answer to next question | under 200 ms (the animation delay is included) | `kit-finder` log |
| Saving a check-in (one-tap mood) | under 100 ms to show "Saved" (it saves on the phone first), and the server sync within 500 ms p95 | `checkin` log |
| Website page load (LCP) on mobile | under 2.5 s; navigating between pages under 500 ms | Lighthouse and the browser's performance API |
| **App cold start to first screen** | **realistic target: under 2 s on a mid-range phone.** The opening animation covers this time. 500 ms is not achievable for a cold start on any React Native app, so we measure it and keep it down. | `app` log |

### Work to reach these targets

- [ ] **Load the catalogue once** at app start and cache it. Journey, Shop and Popular kits then read from memory.
- [ ] **Images:** right-sized WebP files, cached, with blur or colour placeholders. Nothing larger than about 2× its display size. The carousel only loads images for nearby slides.
- [ ] **Long lists:** virtualised lists where items can grow.
- [ ] **No repeated network calls** when returning to a tab; refresh in the background.
- [ ] **Website:** check bundle size, prefetch links, cache API responses, and keep the production build's speed under review.
- [ ] **Server:** check API timings in the logs, add database indexes where any route goes over 300 ms.
- [ ] **Slow-step report:** the debug log marks any step over budget with a `perf` warning, so slow places show up on their own.

---

## 5 · The real Rhythm Biome app on the emulator (and later the iPhone)

- [ ] **Rename the app** in `app.json` from "Rhythm Biome D0" to **"Rhythm Biome"**. The package id stays for now; changing it is a store decision.
- [ ] **Build a Variant B development build** with `expo-dev-client`. It has the Rhythm Biome icon and name, loads its code from Metro on this computer (so edits and logs still work), and opens Variant B directly.
  - **Android:** build locally with the Android SDK, or with EAS Build.
  - **iPhone:** a Simulator build on the Mac.
- [ ] **Uninstall the old 27 November APK** (`com.rhythmbiome.d0specimen`) from the emulator and install the new build in its place. Expo Go stays only as a fallback.
- [ ] **Later:** a standalone preview build that runs without Metro, for showing the app to others.

## 6 · Opening animation

- [ ] **Decide how often it plays.** Currently once per day. The recommendation is **every cold start**, kept short (about 1.2 s). It still waits for the app to be ready, so it never makes start-up slower than needed. Switching between apps doesn't replay it.
- [ ] **Loading bar:** show a thin progress bar under the turning logo while start-up work runs (fonts, session, catalogue). Today it only shows during update downloads.
- [ ] **Reduce Motion** shows the still logo.
- [ ] **The native splash** (the first frame) uses the same logo and background colour, so there's no flash between the splash and the animation. Check on Android, and on iPhone in light and dark mode.
- [ ] **Expo Go's own splash** won't appear in the dev build.

## 7 · Remove the legacy app and website

The legacy version stays safe on git `main`. Only the working copies are removed.

- [ ] **Emulator:** uninstall the legacy APK (covered in section 5).
- [ ] **Servers:** only Variant B servers run (website on 3293, Metro on 8103). Stop any legacy server. None was running at the time of this plan.
- [ ] **Legacy folders in `/home/riki/Documents/ChatGPT/rhythm_biome`** (`design-lab`, `apps`, `packages`, `node_modules`, the start scripts):
  1. Compare them with git `main`, so nothing that exists only there is lost.
  2. **Archive** them, for example into `legacy-archive-2026-12-10.zip` or an archive folder. Don't delete them straight away.
  3. Keep CLAUDE.md, the planning pack, `assets`, `relay`, the references, `supabase` and `logistics` exactly as they are.
- [ ] **Make the main project folder the Variant B git checkout**, so everyone, Claude and Codex included, works in one place instead of `.variant-b-recovery/checkout`. This needs the owner's approval; Codex should agree how it's done.
- [ ] **Remove the old Variant A/B scenario switches** in the app and website, if any are still there.

## 8 · Items the owner did not list, recommended

- [ ] **Error reporting for real customers** (for example Sentry or Firebase Crashlytics) with personal data removed. Choosing the service is the owner's decision; it needs a privacy notice entry.
- [ ] **Offline behaviour:** clear messages when there is no connection, and the check-in queue works offline. This needs testing on both phones.
- [ ] **Version shown in Settings** (app version, build and Variant B commit), so every log and bug report says which build it came from.
- [ ] **Store preparation for later:**
  - Apple Developer account ($99 a year) and Google Play account
  - the App Store privacy labels and Google Play data-safety form
  - screenshots
- [ ] **Test on a real phone** (Android and iPhone) before every release. Emulators don't show real speed.
- [ ] **One combined bug list:** every issue found goes into `docs/ISSUES.md` with its device, build and log reference.

---

## Order of work

| Step | Work | Needs the Mac? |
|---|---|---|
| 1 | Debug logger, personal-data removal, switches, log collector (section 1) | No |
| 2 | Back behaviour (section 2) and the opening animation (section 6) | No |
| 3 | Rename the app, Android dev build, swap the legacy APK (section 5) | No |
| 4 | Speed budget: catalogue cache, images, `perf` warnings (section 4) | No |
| 5 | Archive the legacy folders, after the owner approves (section 7) | No |
| 6 | iPhone Simulator setup and the iPhone checklist (section 3) | **Yes** |
| 7 | Real-phone pass on both platforms, and the store preparation list (section 8) | Yes (real devices) |

## Decisions for the owner

1. The opening animation: play on every cold start (recommended) or once a day?
2. Legacy folders: archive (recommended) or delete, once checked against git `main`?
3. May the main project folder become the Variant B git checkout?
4. Mac Remote Login for Claude: yes or no? Logs work either way; screenshots need it or need you to send them.
5. The error-reporting service for real customers (this can wait until before release).
