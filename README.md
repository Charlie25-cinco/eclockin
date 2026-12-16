# eClockIn

**Version 1.6.0 Beta — Local edition**

A web/PWA and native Android attendance and timekeeping logbook for Work Immersion, OJT and internships. Designed for interns across academic programs and placement organizations, eClockIn helps student interns record daily time punches, track rendered hours, write task notes, and prepare a monthly Daily Time Record (DTR) using the Philippine Civil Service Form No. 48 layout.

The course and host organization fields are free text; the app does not require an IT course or government placement. The CSC Form No. 48-style DTR is an available report format, not a guarantee that every school or host accepts it. Confirm required hours, schedule and reporting format with your institution.

## Features

The web edition runs directly in a modern browser without a backend. The Android edition packages the shared interface using Capacitor and bundled Ionic runtime assets.

### Daily timekeeping
- Record four daily punches: Morning In, Lunch Out, Afternoon In, and Afternoon Out.
- View the live date, clock and time-based greeting; successful punches include a friendly message.
- Add, edit, and delete attendance records for individual dates.
- Add daily tasks and accomplishment notes.
- Quickly save today's task notes from the dashboard, with task presets and automatic saving.
- Confirm time punches and overwrites before recording them.
- Save an edited record and advance to the next date.
- Use the weekday batch-fill tool to create regular weekday entries for a selected date range.
- Choose whether batch fill should overwrite existing records.

### OJT progress and profile
- View total rendered hours, remaining hours, completion percentage, and days logged.
- Filter the attendance ledger by month; the dashboard shows credited workdays in the selected month against its calendar days.
- Estimate required and remaining duration in months, weeks, and workdays using 8 hours per day, 5 workdays per week, and 22 workdays per month.
- Dashboard totals display credited hours and minutes, with a separate schedule-aware completion forecast. The fixed eight-hour duration estimate is approximate.
- Track progress toward a configurable required-hours target.
- Count completed morning and afternoon intervals within the configured regular shift, excluding lunch and time outside scheduled intervals. Credited time is capped at eight hours per day.
- Calculate undertime against an eight-hour daily reference for days with positive credited time.
- Set intern, school, course, host organization, assigned unit, and supervisor information. Supervisor titles are optional and omitted from printed names when blank.
- Configure regular weekday hours and optional Saturday schedule details for the DTR header. Weekly schedule overrides can change credited time from their effective date.
- Enable optional GPS office geofencing with office coordinates and an allowed radius.
- See whether a recorded punch was GPS-verified when geofencing is enabled.

### DTR preview and printing
- Generate a monthly CSC Form No. 48-style Daily Time Record.
- Preview one copy or two side-by-side copies.
- Choose A4 (210 × 297 mm, default), short bond/Letter (8.5 × 11 in), long bond (8.5 × 13 in), or Legal (8.5 × 14 in). Select the size required by your institution; these options are not asserted to be nationwide CSC mandates.
- Choose the back page content: CSC instructions, monthly task accomplishments, both, or no back page.
- Print the DTR or use the browser's print dialog to save it as PDF.
- Download a standalone print-ready HTML file.
- Download an editable Word-compatible .doc file.

### Backup and restore
- Export attendance logs as an Excel-compatible CSV file.
- Import attendance logs from a CSV file.
- Export a full JSON backup containing the intern profile, workplace settings, and attendance logs.
- Restore data from a JSON backup.
- Confirm import and export actions before proceeding.
- Reset attendance records and profile settings through a confirmation dialog. Export a backup before resetting.

### Interface
- Responsive layout for desktop and mobile browsers.
- Optional punch chime that can be turned on or muted.
- Browser-supported Progressive Web App (PWA) installation prompt when available.
- Online/offline status indicator based on browser connectivity, responsive attendance cards on phones, and table view on larger screens.

## Getting started

1. Open the published website, or serve/open index.html in a modern browser.
2. Open **Profile**.
3. Enter your actual profile and supervisor details; new profiles start with blank identity fields.
4. Set your required OJT hours, placement details and flexible seven-day work schedule in Profile.
5. If your office requires location checking, enable GPS geofencing, set the office coordinates, and choose the allowed radius.
6. Record your daily time punches or add/edit entries manually.
7. Add your daily tasks and accomplishments.
8. Open **Print / Export DTR** to preview and prepare the monthly record.

## Install the Android beta

1. Open [Build Android APK workflows](https://github.com/Charlie25-cinco/eclockin/actions/workflows/android.yml) and select the latest successful v1.6.0-beta build.
2. Sign in to GitHub and download the eClockIn-v1.6.0-beta artifact.
3. Extract the ZIP and open `eClockIn-v1.6.0-beta.apk` on Android.
4. Export a JSON backup before replacing an existing installation. Restore the backup into the desired native workspace.

These are debug-signed beta APKs, not production-signed releases. Signing keys may differ between CI runs, preventing in-place updates. Do not uninstall an older version until the backup is verified. Browser/PWA and native Android storage are separate; data does not synchronize automatically. Native launcher and splash appearance depend on the Android version and launcher. Native notification scheduling, GPS and file export behavior still require device testing.

### Android development

Use Node.js 22, Java 21, Android SDK 36, Python 3 and rsvg-convert (librsvg2-bin on Ubuntu).

```sh
npm install
npm test
npm run android:init
npx cap sync android
python3 scripts/customize-android.py
cd android
bash gradlew assembleDebug
```

For an existing generated Android project, use `npm run android:sync` instead of `npm run android:init` and rerun the customization script. CI sets Android version metadata and copies the debug APK to its versioned filename.

## Run locally

Clone the repository and serve it with a local HTTP server (Python 3 example):

```sh
git clone https://github.com/Charlie25-cinco/eclockin.git
cd eclockin
python -m http.server 8000
```

Open `http://localhost:8000` in your browser. Use HTTPS or localhost for browser features that require a secure context, including geolocation and service workers.

## Project structure

```text
index.html
service-worker.js
manifest.webmanifest
icon.svg
icons/theme-{christmas,halloween,dry,rainy}.svg
vercel.json
tests/regression.test.cjs
.github/workflows/deploy-pages.yml
.github/workflows/test.yml
README.md
```

## Offline mode and PWA

The same-origin service worker precaches the app shell, manifest and icon, uses network-first navigation and caches successfully fetched assets. Open online first, then reload offline to verify. External CDN libraries and fonts may not be available offline, and installation support varies by browser.

## Deploy to Vercel

Import this repository, select the Other framework preset and retain the included vercel.json configuration. Deploy over HTTPS. The included configuration sets service worker and manifest response headers. GitHub Pages remains supported. Changing hosting origin does not migrate browser data: export a JSON backup before moving.

## Validation and recovery

Manual and live punches validate chronological order and time format; incomplete records are allowed. CSV imports skip invalid or duplicate dates; JSON restores reject invalid records and confirm merging. Existing matching dates may be overwritten after confirmation. Before import, deletion, reset or batch overwrite, the app saves up to five recovery snapshots in local storage. In Settings, select Download Recovery Snapshot, then import the downloaded JSON to merge records. This is not a full rollback. Clearing site data removes local snapshots; keep external backups. Multiline CSV parsing and general storage write failure handling remain limitations.

## Phase 2: OJT productivity

The dashboard includes a weekly schedule editor with effective dates, manually maintained holidays, absences, approved leave and suspensions, and an estimated completion date based on exact remaining minutes and future scheduled workdays starting tomorrow. Calendar exceptions exclude dates from forecasts and batch fill, but do not erase or invalidate actual attendance. Weekly overrides affect credited time and undertime on or after their effective date; the eight-hour daily cap remains. Existing regular schedules remain the default. The DTR header still uses profile schedule fields.

In-app reminders flag incomplete existing records after scheduled session end and recommend a JSON backup every seven days. They do not run when the app is closed. Audit Logs retains up to 200 local events across attendance, profile, calendar, schedule, backup and system activity; it is not tamper-proof. Full JSON exports and recovery snapshots include productivity settings; older backups remain supported. A backup reminder records a download request, not verified file delivery. Holidays are entered manually, not automatically synchronized.

## Phase 3: reporting and appearance (incremental)

Use the header Reports icon to view weekly (Monday–Sunday) or monthly credited-hour charts and accomplishment notes. Reports can be downloaded as printable HTML. Settings includes a persistent light, dark or system appearance setting. DTR options can be remembered on this device; standalone print HTML requests the selected A4, short bond, long bond, or Legal page size. Browser and printer settings can override paper size. Audit Logs has a separate header icon and category filters.

Profile → Intern profiles supports creating and switching local workspaces. The original profile keeps its existing keys; new profiles have separate attendance, profile, calendar, audit and recovery storage. Switching reloads the page, flushes pending task-note edits, and discards unsaved Profile edits after confirmation. Export each profile separately; JSON/CSV imports merge into the currently active workspace. Profiles are local convenience workspaces, not security boundaries or authenticated accounts. Appearance and DTR preferences are shared per browser. Dashboard totals show exact credited hours/minutes, days credited in the selected month and a schedule-aware estimated finish. The old 8-hour duration estimate is separately labeled. Dark mode, profile switching and printing require browser verification.

## Responsive navigation

On screens up to 1023 CSS pixels wide, use the three dashboard step buttons to switch between Time Punch, Progress and Logbook. Larger screens retain the complete dashboard. The header menu is shown only on mobile/tablet (up to 1023 CSS pixels); desktop displays icon-only action buttons with hover and keyboard-focus tooltips. The notification bell is directly accessible on both layouts. Profile and Settings open independent modals with separate save actions. Appearance, seasonal theme and particle preferences preview live throughout the application. Save Settings commits the selection to local storage; closing or cancelling restores saved preferences. Browser/installation and notification icons continue using the saved theme until confirmation. Sound remains immediate.

## Appearance and startup

Seasonal themes are separate from Light/Dark/System. In Settings, choose Default (initial setting), Automatic, Christmas, Halloween, Dry season or Rainy season. Preview the chosen theme immediately, then click Save Settings to keep it; automatic switching then follows Asia/Manila dates: Halloween Oct 25–Nov 2 overrides Christmas Sep 1–Jan 6; Jan 7–May 31 is dry and Jun 1–Aug 31 rainy. These are decorative presets, not actual regional weather predictions. The theme changes the header, selected controls, dashboard accents, app logo, favicon and device-notification icon. The standard browser cursor remains unchanged. Optional click/tap particle bursts appear at the interaction position, including in Default mode, with theme-specific colors and shapes. Dragging and scrolling do not intentionally trigger bursts; reduced motion suppresses them. Printed DTRs are unaffected. The browser-level preference persists locally across profiles. Mixed seasonal motifs decorate the page and modal bodies; header backgrounds remain solid. Small ornaments sit at the upper-left corner of the app logo and modal title areas. A themed bottom trim decorates the header and modal headers, including multicolored Christmas lights. Confirmation dialogs for time punches, log deletion, reset and import/export or other shared confirmation actions also use solid seasonal headers, upper-left ornaments, decorative trim and patterned action areas. Destructive buttons retain warning colors. Print output remains unchanged. The PWA retains a stable installation manifest and Apple touch icon. The native Android edition uses launcher aliases for saved seasonal themes and dedicated launch activities for seasonal splash screens. Existing installed icons may not change immediately or at all: browser and operating-system policies control refreshes. Back up data before any reinstall. Seasonal assets and manifests are precached for offline use.


Dark mode includes semantic status colors, modal and form contrast, schedule and exception modals, reports, and dynamically rendered attendance rows. DTR sheets remain white for preview and printing. On mobile/tablet, the step selector sticks below the header and adjusts to header height changes. The startup skeleton reads the saved appearance and seasonal selection before the first paint, including the Philippine calendar in Automatic mode. Its logo, solid header, decorative trim, background pattern and shimmer placeholders follow the active seasonal palette in light and dark mode. Unsaved Settings selections are ignored. The skeleton is removed after initialization without an artificial delay; reduced-motion preferences disable shimmer.

Work Schedule and Calendar Exceptions now have independent header/menu buttons and modals. The productivity overview remains in Work Schedule. Existing schedule and exception data is shared by the forecasting engine, not duplicated.

The DTR preview uses a compact options panel, fit-width/actual-size viewing, scrollable paper and a persistent export toolbar. The screen zoom does not change exported paper dimensions. Word export follows the selected copy count and back-page content; Word/printer settings may override page size.

## In-app help

The About, What’s New and User Manual buttons open independent, offline-capable modals. What’s New provides permanent access to the current release notes, even after dismissing the update notification. About credits Charlie Cinco as developer and lists cincocharlie25@gmail.com as the contact for feedback, suggestions and bug reports. The manual covers setup, attendance, scheduling, reporting, DTR exports, settings, backups and troubleshooting. Sound is now a persistent switch in Settings.

## Notifications

The header displays v1.6.0 Beta beside the connectivity status. The bell opens current reminders and version-specific app update announcements for the active profile and displays an unread count. Tapping a release announcement marks it as read and opens the What’s New dialog; it can also be dismissed using the deletion controls. Scheduled missing-punch reminders appear within 30 minutes of the configured punch time, respecting work schedules and calendar exceptions. Attendance review, backup and OJT completion reminders are also available.

- Tap a notification to mark it as read and navigate to the appropriate section.
- Mark all as read clears the unread count without deleting messages.
- Select enables multiple selection; use Select all or select individual messages, then Delete selected.
- Delete all dismisses currently displayed messages. Both deletion actions require custom confirmation. Dismissed IDs are stored locally; new reminder IDs can appear later. Attendance and audit records are unaffected.

### PWA device alerts

Optional device alerts require browser permission and an active service worker. Reminders are evaluated while the page is running; background tabs can be throttled or suspended. Closing the app stops local scheduling. Reliable closed-app delivery requires Web Push infrastructure, which is not included. Clicking an existing system notification opens the notification center. No attendance content is included in the system notification body. Notification read, delivery and dismissal markers are local to each workspace.

### Native Android device alerts

Android notification permission is requested once on the first launch of the updated app, if it has not already been granted or denied. Later launches and changes to **Device alerts** do not request permission again. If permission is unavailable, open Android Settings → Apps → eClockIn → Notifications and allow it manually. Open **Settings → Notifications & alarms** to manage the device alert switch, reminder timing, and sound/vibration groups. All reminder timing, sound and vibration preferences are configured in this collapsible section and apply immediately. The bell opens the notification center for reading, selecting and deleting messages, without configuration controls. Turn it off to cancel pending system reminders and clear delivered system notifications without deleting in-app notification history or attendance records.

Native attendance alerts are scheduled locally for the active workspace, up to 14 days ahead, using its saved work schedule. They do not require internet or a backend. Rest days, calendar exceptions and recorded punches are excluded. Schedule changes and recorded punches reconcile pending reminders.

| Reminder stage | Default | Example: Morning In at 8:00 AM |
| --- | --- | --- |
| Advance notification | 10 minutes before | 7:50 AM |
| Exact-time notification | Enabled | 8:00 AM |
| Follow-up alarm tone | 10 minutes after, if unrecorded | 8:10 AM |

Advance and follow-up intervals can independently be set to Off, 5, 10, 15 or 30 minutes. The exact-time reminder has its own toggle. This applies to Morning In, Lunch Out, Afternoon In and Afternoon Out. Recording a punch cancels its remaining scheduled alerts when synchronization runs. Receiving or hearing a notification does not count as recording attendance.

Reminder mode, sound and vibration preferences are saved locally. The standard sound is an original 0.8-second tone; the alarm tone is an original six-second sound. Silent mode suppresses audible playback, and vibration can be disabled independently. Alarm-tone reminders are Android notifications, not continuously ringing clock alarms or guaranteed exact alarms. Android notification channels, volume, Do Not Disturb, permissions, battery restrictions and force-stop may affect timing and playback. Reopen the app periodically to refresh the scheduling horizon. Backup and completion reminders are evaluated while the app is running. New system notifications use a monochrome clock with a motif matching the committed seasonal theme. Changing the saved theme reconciles future scheduled reminders; previously delivered notifications may retain their old icon. The splash screen uses separate transparent seasonal artwork without the launcher tile. Native behavior still requires physical-device verification.

## Release notes — 1.6.0 Beta

This beta introduces native Android packaging, seasonal launcher icons, seasonal launch screens and versioned APK artifacts. It also adds native local notifications with an in-app on/off switch, configurable three-stage attendance reminders, sound and vibration preferences, native GPS, document saving, printing/PDF, connectivity and storage recovery. It retains the seasonal themes and appearance preferences introduced in v1.5.0 Beta. Native behavior requires device testing. It is not a final production release. Its release announcement appears in Notifications rather than About. Full release notes are also accessible from the dedicated What’s New header/menu button. This local-edition update includes responsive dashboard navigation, separate Profile, Settings, Work Schedule and Calendar Exceptions, compact DTR preview controls, About, the offline User Manual and notification management. Phase 4 cloud integration remains deferred. The app version is separate from the service-worker cache version.

## Feedback and support

Developer: Charlie Cinco. Send suggestions, feedback and bug reports by email to [cincocharlie25@gmail.com](mailto:cincocharlie25@gmail.com). Include the app version and browser/device, but not private attendance data or backup files.

## Automated tests

Run `npm test` (or `node --test tests/*.test.cjs`) with Node.js 22. The suite includes native GPS permission and document-save tests in `tests/native-parity.test.cjs`, and reminder timing, cancellation, independent intervals and silent-mode tests in `tests/native-reminders.test.cjs`. GitHub Actions runs regression checks on pushes and pull requests; the Pages workflow also runs them before deploying. These tests do not replace browser testing of offline behavior, GPS, installation and printing.

## Data storage and privacy

- eClockIn stores profile settings, attendance logs, notification markers, and the sound preference in the browser's local storage.
- Data stays in the browser profile on the device where it was entered. It is **not automatically synchronized** to another device or browser.
- Clearing browser site data, using a different browser profile, or changing devices can make locally stored records unavailable.
- Export CSV or JSON backups regularly and keep backup files in a safe place.
- The app does not include a server-side account or cloud database in this single-file version.

### GPS location

GPS geofencing is optional. When enabled, the browser requests location access during a time punch and compares the device's reported location with the saved office coordinates. Location accuracy depends on the device, browser, and environment. GPS verification should not be treated as tamper-proof proof of attendance. Manual entries and imported records are not independently authenticated by a server.

## Technology

- HTML
- CSS
- JavaScript
- Tailwind CSS (loaded from CDN)
- Google Fonts (loaded from Google Fonts)
- Lucide icons (loaded from CDN)
- Web App Manifest and Service Worker API
- Web Audio API for the optional punch chime
- Browser Local Storage
- Browser Geolocation API
- Browser File API and Blob downloads for import/export

External Tailwind CSS, Google Fonts and Lucide resources are still loaded from CDNs. Offline availability depends on successful prior loading and browser caching.

## Important notes

- Review all time entries and calculated hours before submitting a DTR.
- The generated DTR is a preparation aid. Follow your school and host office requirements, and have the record checked and signed/approved by the authorized supervisor where required.
- Batch-filled entries are convenience entries. Verify and correct them so they reflect the actual attendance record.
- Configure the correct office coordinates before enabling GPS geofencing.
- Keep independent backups. A browser's local storage is not a substitute for a secure backup system.

## License

No license has been specified for this repository. Contact the repository owner before reusing or redistributing the project.

### Time format

Settings, Work Schedule and daily log editing use a single editable 12-hour AM/PM field with a clock button that opens a compact time chooser. The visible format is independent of device locale. Stored attendance and schedules retain HH:mm (24-hour) values for calculations, imports and backups. DTR columns retain their existing AM/PM-based form layout.

### Accomplishment notes

Today's Accomplishment Note and Add/Edit Log use multiline, auto-expanding fields with a 2,000-character limit for new notes and a live word/character counter. A warning appears at 1,800 characters. Fields scroll vertically after reaching 260px. Quick task chips cannot exceed the limit; existing longer notes remain intact and may be shortened without truncation. Today's composer draft is saved locally after 500ms of inactivity. Save appends the accomplishment to the daily record and clears the composer only after successful storage. Saved accomplishments can be edited or deleted individually; the combined daily limit is 2,000 characters. Existing plain-text notes remain intact as a single entry. JSON backups retain structured entries, while the combined text continues to support reports, CSV and DTR.

Modals reopen at the top of their own scrollable content on all screen sizes. The dashboard and any underlying open dialog retain their scroll positions.

### Training types

Profiles support three training types: SHS Work Immersion, College OJT / Internship / Practicum, and Other Practical Training. Select the training type in Profile, enter grade level (Grade 11 or 12) or optional year/training level, program or specialization, partner organization, supervisor and the approved required hours. Labels, progress, completion notifications and accomplishment reports adapt to the saved type. Existing College OJT and Internship profiles and legacy backups use the combined college category (the existing `ojt` key). The former `internship` key is normalized when loading a profile or restoring a backup, and the combined key is stored on the next save. Targets, levels, attendance, schedules and notes remain unchanged. New fields are included in JSON backups. Required hours are configurable, not prescribed by the app. CSC Form No. 48-style output remains a preparation aid; consult the school for required Work Immersion documentation.

## Native Android parity — v1.6.0 Beta

The native build uses Android local notifications, foreground precise location, the system document save picker, Android printing (including Save as PDF), native connectivity and app lifecycle events, and a Preferences recovery snapshot. Web behavior remains browser-based. Imports use the WebView file chooser. GPS is optional and does not prove attendance independently. Scheduled reminders cover the next 14 days, may be delayed by Android power management, and are not guaranteed after force-stop. No backend is required.

### Device acceptance tests

Export a separate JSON backup before installing. On a fresh install, verify that the notification permission is requested once. Deny it and reopen the app; verify the app does not request it again when enabling device alerts. Grant it manually in Android Settings, then verify toggling device alerts does not open permission dialogs. Check the transparent splash and notification icons for each saved seasonal theme, including light and dark Settings. Enable device alerts. Set a future punch and verify the advance, exact-time and follow-up alerts with the app closed, leaving the punch unrecorded for the follow-up test. Repeat with a recorded punch to verify cancellation. Test Off/5/10/15/30-minute intervals, exact-time toggle, six-second alarm tone, silent mode, vibration, saved preferences after restart and disabling device alerts with pending reminders. Check rest days and calendar exceptions. Verify GPS pinning, permission denial, inaccurate fixes and inside/outside workplace checks. Save and reopen JSON/CSV/HTML/DOC exports, cancel a save, import a test backup, print to PDF, toggle airplane mode and restart. Check all workspaces, saved themes and attendance records. Use test data for import and destructive operations.

### APK signing

The workflow optionally re-signs the beta APK with a persistent private keystore when the repository owner configures Actions secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD`. Never commit the keystore or passwords. Without those secrets the APK remains debug-signed; runner-generated keys can differ. Changing signing keys can require uninstalling the old app, so export backups first. This is a beta build, not a Play Store release.
