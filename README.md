# eClockIn

A browser-based OJT timekeeping and attendance logbook. eClockIn helps student interns record daily time punches, track rendered hours, write task notes, and prepare a monthly Daily Time Record (DTR) using the Philippine Civil Service Form No. 48 layout.

## Vercel-ready release package

The latest `eclockin-vercel.zip` package introduces the offline/PWA improvements described below. These changes require deploying all seven package files together; this documentation does not imply that the package has already been deployed.

## Features

The application runs directly in a modern browser without a backend or build step.

### Daily timekeeping
- Record four daily punches: Morning In, Lunch Out, Afternoon In, and Afternoon Out.
- View the live date and clock.
- Add, edit, and delete attendance records for individual dates.
- Add daily tasks and accomplishment notes.
- Quickly save today's task notes from the dashboard, with task presets and automatic saving.
- Confirm time punches and overwrites before recording them.
- Save an edited record and advance to the next date.
- Use the weekday batch-fill tool to create regular weekday entries for a selected date range.
- Choose whether batch fill should overwrite existing records.

### OJT progress and profile
- View total rendered hours, remaining hours, completion percentage, and days logged.
- Filter the attendance ledger by month; the dashboard's This Month metric displays the number of calendar days in the selected month.
- Estimate required and remaining duration in months, weeks, and workdays using 8 hours per day, 5 workdays per week, and 22 workdays per month.
- Dashboard hour totals are rounded to whole hours; duration estimates are not calendar-based completion forecasts.
- Track progress toward a configurable required-hours target.
- Count completed morning and afternoon intervals within the configured regular shift, excluding lunch and time outside scheduled intervals. Credited time is capped at eight hours per day.
- Calculate undertime against an eight-hour daily reference for days with positive credited time.
- Set intern, school, course, LGU, office, and supervisor information.
- Configure regular weekday hours and optional Saturday schedule details for the DTR header. The current credited-hours calculation uses the regular shift settings.
- Enable optional GPS office geofencing with office coordinates and an allowed radius.
- See whether a recorded punch was GPS-verified when geofencing is enabled.

### DTR preview and printing
- Generate a monthly CSC Form No. 48-style Daily Time Record.
- Preview one copy or two side-by-side copies.
- Choose A4 or Letter paper size.
- Choose the back page content: CSC instructions, monthly task accomplishments, both, or no back page.
- Print the DTR or use the browser's print dialog to save it as PDF.
- Download a standalone print-ready HTML file.
- Download an editable Word-compatible .doc file.

### Backup and restore
- Export attendance logs as an Excel-compatible CSV file.
- Import attendance logs from a CSV file.
- Export a full JSON backup containing the intern profile, LGU settings, and attendance logs.
- Restore data from a JSON backup.
- Confirm import and export actions before proceeding.
- Reset attendance records and profile settings through a confirmation dialog. Export a backup before resetting.

### Interface
- Responsive layout for desktop and mobile browsers.
- Optional punch chime that can be turned on or muted.
- Browser-supported Progressive Web App (PWA) installation prompt when available.
- Online/offline status indicator, responsive attendance cards on phones, and table view on larger screens.

## Getting started

1. Open the published website, or serve/open index.html in a modern browser.
2. Open **My Info**.
3. Replace the sample profile and supervisor details with the correct information.
4. Set your work schedule, required OJT hours, and office details.
5. If your office requires location checking, enable GPS geofencing, set the office coordinates, and choose the allowed radius.
6. Record your daily time punches or add/edit entries manually.
7. Add your daily tasks and accomplishments.
8. Open **Print / Export DTR** to preview and prepare the monthly record.

## Run locally

Clone the repository and serve it with a local HTTP server (Python 3 example):

```sh
git clone https://github.com/Charlie25-cinco/eclockin.git
cd eclockin
python -m http.server 8000
```

Open `http://localhost:8000` in your browser. Use HTTPS or localhost for browser features that require a secure context, including geolocation and service workers.

## Project structure (current repository)

```text
eclockin/
├── index.html         # Application UI, styles, and JavaScript
├── service-worker.js  # App-shell and resource caching
├── README.md          # Project documentation
└── .github/           # GitHub configuration
```

## New release package structure

```text
index.html
sw.js
manifest.webmanifest
icon-192.png
icon-512.png
icon-maskable-512.png
vercel.json
```

The new package uses `sw.js` instead of the legacy `service-worker.js` registration.

## Offline mode and PWA (new release package)

- Fonts and JavaScript libraries are embedded in `index.html` to reduce network dependencies.
- The external `sw.js` service worker caches the application shell and uses network-first navigation with a cached fallback when offline.
- Open the hosted app online first and allow the service worker to install and cache the files. Then test reopening the app without connectivity.
- Install the app using your browser's install or Add to Home Screen option, where supported.
- Backup reminders and missing clock-out warnings are available in the app. Optional system notifications require browser permission and only operate while eClockIn is open; they are not scheduled background push notifications.
- Offline GPS availability depends on the device and browser. Offline availability is not guaranteed if browser storage is cleared or initial caching fails.

## Deploy to Vercel

1. Extract all seven files from the release ZIP into the repository root, preserving the README.
2. Commit and push the files to GitHub.
3. Import the repository into Vercel as a static project (Other framework preset, no build command required).
4. Deploy the repository root and open the HTTPS deployment URL.
5. Verify service worker registration, installation, offline reload, attendance storage and DTR exports.

The package includes `vercel.json` to prevent caching of the service worker script and set the manifest content type. Increment the service worker cache version when intentionally invalidating old caches.

## Data storage and privacy

- eClockIn stores profile settings, attendance logs, and the sound preference in the browser's local storage.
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

In the legacy version, an internet connection is normally needed to load external Tailwind CSS, Google Fonts, and Lucide resources. The new release package embeds its libraries and fonts instead. The service worker caches the app shell and successfully fetched resources when supported. Offline availability depends on prior successful loading and browser cache behavior. The app's saved records are stored locally, but this does not guarantee that every part of the interface works offline. The current cache-first service worker may continue serving an older version after a deployment.

## Important notes

- Review all time entries and calculated hours before submitting a DTR.
- The generated DTR is a preparation aid. Follow your school and host office requirements, and have the record checked and signed/approved by the authorized supervisor where required.
- Batch-filled entries are convenience entries. Verify and correct them so they reflect the actual attendance record.
- Configure the correct office coordinates before enabling GPS geofencing.
- Keep independent backups. A browser's local storage is not a substitute for a secure backup system.

## License

No license has been specified for this repository. Contact the repository owner before reusing or redistributing the project.
