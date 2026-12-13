# Screenshot shot list — Chrome Web Store

The store accepts **1 to 5** screenshots, **1280×800** (or 640×400), **PNG without transparency or JPEG**. The first one is the most important: it is the big image on the listing page.

## Current set (done 2026-12-13)

Upload in this order: `shot-1-gmail.png`, `shot-2-sheets.png`, `shot-3-sharing.png`, `shot-4-docs.png`, `screenshot-3-privacy.png`.

`shot-*.png` place real captures (kept in `store/src/shots/`, test account, made-up content) in captioned cards. The templates are `store/src/shot-*.html`. The toasts are cut straight out of the captures, so every pixel of UI is real. To recapture, replace the files in `store/src/shots/` (same names; if a toast moves, update the crop's `background-position` in the template) and run:

```
powershell -ExecutionPolicy Bypass -File scripts\make-store-assets.ps1 -Only 'shot-*'
```

`screenshot-1-gmail.png` and `screenshot-2-sheets.png` are the older illustrations and are no longer in the listing.

The rest of this page is the original shot list.

---

Real screenshots of the extension at work usually convert better than illustrations. Capture the ones below and, if you like, keep `screenshot-3-privacy.png` as the last slot.

## Before you capture: use a clean test account

- Use a **test Google account** with no real or private emails, contacts, files or names visible. Write the test emails and sheets yourself.
- Check the whole frame: account avatar and name (top right), inbox list and sender names, the file title, other open tabs, browser bookmarks bar, extension icons, notifications.
- Use a light Gmail theme for the first shot (it reads best as a thumbnail); a dark-theme shot is a nice extra.
- Browser zoom 100%, window about 1280×800 or larger. Hide the bookmarks bar (Ctrl+Shift+B).
- Hover the button for the tooltip, then press `Win+Shift+S` (Windows) to capture before the 4-second toast disappears.

## Shot list

| # | Name | What must be visible |
|---|---|---|
| 1 | `shot-1-gmail-button.png` | An open Gmail conversation, with the mouse on the Share button left of the **?** Support icon and the tooltip **"Copy link to this email"** showing. Crop to the right half of the header plus the conversation. |
| 2 | `shot-2-gmail-toast.png` | Same conversation just after clicking: the snackbar **"Link to email copied"** at the bottom left. Optionally paste the link into a compose window or address bar to show the `#search/rfc822msgid%3A…` link. |
| 3 | `shot-3-sheets-button.png` | A Google Sheet with the Share button left of the **version-history (clock)** icon and the tooltip **"Copy link to this cell"** showing. |
| 4 | `shot-4-sheets-toast.png` | A range selected (e.g. `C30:G30`, visible in the Name Box) and the toast **"Link to C30:G30 copied · Anyone with the link can open it"** (green). A red "Only you can open it" toast on a private sheet is a good alternative: it shows the sharing hint at work. |
| 5 | `shot-5-docs-tab.png` | A multi-tab Google Doc with the second tab open and the toast **"Link to this tab copied · …"**. Or reuse `screenshot-3-privacy.png` here. |

If you have to drop one, drop #2 (#1 already shows Gmail).

## Fit them to 1280×800

Google's listing guide asks for full-bleed screenshots (square corners, no padding), so only pad as a last resort. Prefer cropping your capture to 16:10 (e.g. 1600×1000) so it scales with no padding, or use the captioned layout in `store/src/shot-*.html`. Screenshots rarely come out at exactly 1280×800. This fits each one (scaled down only, centred, padded) and saves a 24-bit PNG without transparency:

```
powershell -ExecutionPolicy Bypass -File scripts\fit-screenshots.ps1 raw\shot-*.png
powershell -ExecutionPolicy Bypass -File scripts\fit-screenshots.ps1 -Background '#f8f9fa' raw\shot-1-gmail-button.png
```

Output goes to `store/screenshots-raw-fitted/`. That folder and `raw/` are git-ignored, so nothing you capture is committed by accident. Copy the final, checked images into `store/`. Pick a pad colour that matches the screenshot's edge (Gmail light `#f6f8fc`, Sheets/Docs `#f9fbfd`, dark `#202124`) so the padding isn't noticeable. For best results, crop the raw image to a 16:10 area first (e.g. 1600×1000), so there is no padding at all.

## Other images (already done)

| Asset | File | Status |
|---|---|---|
| Store icon 128×128 (96×96 artwork, 16px transparent padding) | `icons/icon128.png` | ready |
| Small promo tile 440×280 | `store/promo-small-440x280.png` | ready |
| Marquee promo tile 1400×560 (optional) | `store/promo-marquee-1400x560.png` | ready (includes Docs) |
