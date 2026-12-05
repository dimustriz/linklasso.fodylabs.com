# Chrome Web Store — Privacy / permissions form

Copy-paste answers for the "Privacy" tab of the store listing.

## Single purpose (≤1000 chars)

LinkLasso has one job: select multiple links on a page and act on them in bulk. Hold a key and drag a box over the links you want, then open them, copy their URLs, or export them as a table, CSV, Markdown, JSON or a spreadsheet. Filters, sort/dedupe, metadata enrichment and a smart open queue are helpers for that single link-collection purpose.

## Permission justification

### storage
Stores the user's settings (trigger key/button, actions, filters, queue options), saved presets, the cached Pro-license status, and the smart-queue state. All of this lives in chrome.storage on the user's device; none of it is uploaded.

### alarms
Drives the smart-queue scheduler — opening selected links in timed batches or spread over minutes — and re-verifies the Pro license once a day so a refunded license is deactivated.

### identity
Powers the optional Google Sheets export: signs the user in via chrome.identity (scope drive.file) so the extension can create a new spreadsheet in the user's own Google Drive. It can only access files the extension itself creates; we never see or store the user's Google credentials.

### bookmarks
Supports the optional "Save as bookmarks" action — creates a bookmarks folder with the selected links. It is an optional permission, requested only when the user chooses that action.

### Host permission (<all_urls>)
Required for the core feature: the content script must run on any page so the user can drag-select links wherever they browse. It is also used for the on-demand Enrich action, which fetches the selected pages' title, description and OG image.

## Data usage

- Personally identifiable information: No
- Health information: No
- Financial and payment information: No
- Authentication information: No
- Personal communications: No
- Location: No
- Web history: No
- User activity: No
- Website content: **Yes** — the extension reads the hyperlinks on the page the user is viewing and, only when the user runs Enrich, fetches each selected page's title, description and OG image. This data is used solely to produce the user's export and is never stored or transmitted to us.

## Certifications

All three checkboxes: Yes (we do not sell/transfer user data; we do not use it for unrelated purposes; we do not use it for creditworthiness/lending).

## Privacy policy URL

https://linklasso.fodylabs.com/privacy/
