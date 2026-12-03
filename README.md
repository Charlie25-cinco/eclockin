# OJT Digital DTR

A browser-based OJT attendance logbook for recording daily time entries and preparing a printable Daily Time Record (DTR).

## Features

- Record four daily time punches: morning in, lunch out, afternoon in, and afternoon out.
- Add or edit daily attendance logs and task/accomplishment notes.
- View rendered OJT hours and progress toward the required hours target.
- Configure intern, school, office, supervisor, work schedule, and optional GPS office geofence details.
- Preview and print the monthly CSC Form No. 48 (Daily Time Record).
- Export the DTR as HTML or Word-compatible `.doc`, or print/save it as PDF.
- Use the responsive interface on desktop and mobile browsers.
- Install as an app when the browser offers the install option.

## Getting started

1. Open the published GitHub Pages website, or open `index.html` in a modern browser.
2. Open **My Info** and replace the sample profile details with your own information.
3. Set your required OJT hours and regular schedule.
4. Record your daily time entries and accomplishments.
5. Open **Print / Export DTR** to review and export your monthly record.

## Data and privacy

Attendance records and profile settings are saved in the browser's local storage on the device you use. They are not automatically synced to another browser or device. Clearing browser site data may erase locally saved records. Export or print a backup regularly.

If GPS geofencing is enabled, the browser may ask for location permission when the feature is used. Location access depends on browser and device support.

## Technology

- HTML, CSS, and JavaScript
- Tailwind CSS (loaded from CDN)
- Lucide icons (loaded from CDN)
- Browser Local Storage

An internet connection is needed to load the external CDN resources. Previously loaded resources may be available from the browser cache, but offline behavior can vary.

## Important

This is a personal OJT timekeeping aid. Review all entries carefully and follow your school and host office's rules. The generated DTR should be checked and signed/approved by the authorized supervisor where required.

## License

No license has been specified for this repository. Contact the repository owner before reusing or redistributing the project.
