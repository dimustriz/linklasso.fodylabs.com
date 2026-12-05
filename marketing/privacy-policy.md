# Privacy Policy — LinkLasso

_Last updated: 2026-11-24_

LinkLasso is a Chrome extension that lets you select multiple links on a page and open, copy or export them. This policy explains what data the extension handles.

## Data stored locally

All of the following is stored in your browser via `chrome.storage` and never leaves your device except as described in "Network requests" below:

- **Settings** — your preferences (trigger key/button, actions, filters, queue options) and saved presets.
- **Pro status** — a cached flag indicating whether you have an active license (set by the payment provider).
- **Queue state** — the list of links waiting to be opened, for the "smart queue" feature.

Settings may sync between your Chrome profiles if you have Chrome Sync enabled (via `chrome.storage.sync`).

## Network requests

- **linklasso.fodylabs.com** — used to verify your license and to initiate checkout. Payments are handled by **Paddle**, which acts as the merchant of record; LinkLasso does not see or store your card data.
- **The links you select** — only when you run the "Enrich" action, LinkLasso fetches a small portion of each selected page (the first ~150 KB) to read its title, description and OpenGraph image. This happens on demand, only for the URLs you explicitly chose, and the result is placed directly into your export — it is not stored or sent anywhere else.
- **Google Sheets (optional, Pro)** — only when you run the "Sheets" action, LinkLasso asks you to sign in with Google (`chrome.identity`, scope `https://www.googleapis.com/auth/drive.file` — grants access only to files the extension itself creates), creates a **new** spreadsheet in your own Google Drive, and writes the selected links into it (title, URL, domain, and — with enrichment — page title, description and OG image). The data travels directly from your browser to the Google Sheets API and into your account; LinkLasso does not read your existing spreadsheets or other Drive files, and does not store or send this data anywhere else. You can disconnect Google at any time from the settings.

## Permissions

- **storage** — for settings, cached status and queue state.
- **alarms** — for the queue's resume watchdog.
- **identity** — for the optional "Google Sheets" export (Google sign-in); see "Network requests".
- **bookmarks (optional)** — used only when you explicitly choose "Save as bookmarks"; you can grant or revoke it at any time, and it is not required for other features.
- **Host access (`<all_urls>`)** — required for the selection feature to work on every site and for the on-demand metadata fetch.

## What LinkLasso does NOT do

- No analytics, no tracking, no advertising.
- No collection or sale of personal data.
- No reading of your browsing history or bookmarks unless you use "Save as bookmarks".

## Contact

For questions about this policy, contact the extension developer via the Chrome Web Store support link.

## Third-party services

- **Paddle** — merchant of record (payments, invoicing and tax). See Paddle's privacy policy for details.
