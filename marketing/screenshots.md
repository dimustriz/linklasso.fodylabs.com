# Chrome Web Store screenshots

Chrome Web Store screenshots must be PNG or JPEG. Recommended: **1280×800** (or 640×400). Use at least 1, ideally 4–5.

> The screenshot generator lives in the `chrome-tools` repo under `tools/screenshots` (Playwright).

## Auto-generate (recommended)

Skip the manual capture below and render branded, consistent shots with Playwright:

```bash
cd <chrome-tools repo>/tools/screenshots
npm install
npm run generate
```

This renders `template.html` → `out/*.png` (1280×800 PNG for the store) plus `out/*.webp` and `out/*-full.webp` (WebP thumbnails + full-size for the landing page lightbox). Each shot includes a browser frame + header + caption card + green brand accent, and uses a clean mockup (no personal data). Edit `template.html` to change copy/design.

## How to capture clean shots

1. Load the production build (`npm run build`, then load `apps/link-lasso/.output/chrome-mv3`).
2. Open the target page in Chrome, open DevTools → toggle device toolbar, set a **1280×800** viewport (or resize the window and use macOS screenshot: `Cmd+Shift+4` → drag).
3. Save each as PNG.

## Recommended 6 screenshots

1. **Options page** — the full settings page showing presets, filters, results, sites and Pro sections.
   - Open `chrome://extensions` → LinkLasso → "Options" (opens in a tab).

2. **Selection box** — a page with many links (e.g. a news site or search results) while dragging the green selection box over links.
   - Hold **Z** and drag; screenshot mid-drag to show the live counter.

3. **Open in action** — the headline use case: a batch of tabs (or a new window) opening from the selection.
   - Run "Open" on a selection and screenshot the opened tabs + the toast.

4. **Action bar** — after releasing, show the bar with the action buttons (Select all, Open, Copy URLs, Table, CSV, Markdown, Bookmarks, Save, Add to last, Enrich, JSON, HTML, OPML, Sheets, Queue).
   - Release the mouse to show the bar.

5. **Enriched export** — a spreadsheet showing the enriched CSV (Title, URL, Domain, Page title, Description, OG image) pasted into Google Sheets.
   - Run "Enrich" (Pro), paste into Sheets, screenshot the result.

6. **Smart queue** — the queue in action: the badge count on the toolbar icon while tabs open gradually.
   - Run "Queue" (Pro) with spread mode; screenshot the toolbar badge + a few opened tabs.

## Tips

- Show real, recognizable pages (no personal data) for credibility.
- Keep the green brand color visible (#16a34a).
- If you want the Pro features visible in the shot, enable `WXT_FORCE_PRO=true` locally for the capture build.
