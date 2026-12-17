# HabitX Studio

A mobile-first daily notebook built with React, Vite, TypeScript scheduling logic, Zustand, Motion, and Capacitor. The flower mark, book, garden and reading cat are original SVG artwork. DM Sans, Fraunces and Caveat are bundled locally.

## Start here

- Open the supplied standalone HTML in a desktop browser for a quick trial. For a phone, serve the deployment ZIP contents from an HTTPS static host. Use Add to Home Screen or Install App from the browser. The app can reload offline after the service worker finishes its first installation. Scan assets are cached separately after first use.
- In Space → Personalize, set your name and choose whether to keep unused examples. No sample progress is filled in.
- Tap an activity to view details, log an amount, start focus, edit steps or change timing. Swipe right to complete or left to edit. Swipe the illustrated header to change days or the date strip to change weeks.
- The plus opens quick entry. Try “Gym every weekday at 6 pm”. Plan a list fits multiple items into available time. The hosted version reads English text from printed lists on device. Review the text and dates before saving. Complex tables and images may need corrections. Speech input depends on browser support and may use its speech service. Goal decomposition is optional and requires the browser’s local LanguageModel API and model availability.
- Today → … provides reorder, copy, rest, sort and reset. Planner shows month, week, timeline and deadlines. Overlapping time blocks can be moved after reviewing proposed changes. Schedule changes generally apply from today. Use Only this date for exceptions.
- Insights includes a daily heatmap, check-in times, category trends, a period comparison and CSV export. Garden blooms on days meeting the current threshold. Rest days protect a streak. Skipped entries are excluded from completion rates.
- Space holds the journal, goals, student tools, wellbeing templates, timer, active and paused routines, trash and backups. In Study, attendance counts each Present or Absent tap as one class. Holiday entries do not count. GPA uses credit-weighted grade points on a 10-point scale.
- Sessions are recovered from a deadline when the app resumes. Background browser execution and notifications depend on the device. Web reminders require a running app. Audio requires an active timer panel. Native reminders schedule the next 60 notifications within 14 days when the app is opened or changed.

## Data

The active notebook is stored locally in IndexedDB with a localStorage mirror. Up to nine local snapshots are retained when available. Reset clears the active notebook and keeps snapshots. You can clear snapshots separately. An undo action applies to the last change while its notice is visible.

A fresh Studio installation on the same browser origin checks for previous Habitix data and copies it into a separate store. Previous keys are left untouched. If you use a new URL, browser, or file, export a JSON backup from the old app and import it through Space → Backup. Review the replacement prompt first. For large notebooks prefer JSON over clipboard transfer. Browser file storage varies and may be cleared.

Backups include journal text. A password enables AES-GCM encrypted JSON with a random salt and PBKDF2-derived key. Only the separate Private note in the journal is encrypted in local storage. Journal reflections, mood, and other notebook data remain readable on that device. Passwords cannot be recovered. Store a backup before changing devices. Calendar export spans 90 days from the selected day. Import expands recurring calendar events for up to a year with an overall limit of 1,500 items per import.

## Development

Use a modern Node release with TypeScript stripping (tested with Node 26) and npm.

```sh
npm ci
npm test
npm run lint
npm run typecheck
npm run dev
npm run build
npm run preview
npm run standalone
```

The production build creates dist, including locally hosted OCR resources. The single-file build intentionally bundles the JavaScript, CSS and fonts together. It excludes the separate OCR engine, installation and hosted sign-in. No separate server is needed to open it. Some Web APIs require a secure origin. The source archive excludes node_modules, dist and generated web assets under the native folders. Build before syncing.

## Android and iOS

The source includes Capacitor platform projects, icons, launch images, haptics and local notification integration. Rebuild the web project and run the following from this directory.

```sh
npx cap sync
npx cap open android
npx cap open ios
```

Use Android Studio with the Android SDK or Xcode with a signing team. Change the app ID before store publication. Test notifications, file import/export, keyboard, app suspension and safe areas on hardware before distribution. The included projects have been synced, not signed or compiled.

## Optional account-based transfer

The default build uses no account or external database. To enable manual encrypted cloud transfer on your own HTTPS deployment, create a Supabase project, run scripts/cloud.sql once, configure the Google and Apple OAuth providers and allowed callback URL, and set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY at build time. Never place an administrative key in the client. Settings will show Cloud transfer on the configured HTTPS deployment. Upload and restore replace a single copy per account. There is no automatic merging, background upload or live Google Calendar connection. This path requires separate provider configuration and has not been tested against live accounts.
