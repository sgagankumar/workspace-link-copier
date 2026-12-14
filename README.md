<p align="center"><img src="store/logo-lockup.png" alt="Workspace Link Copier" width="480"></p>

# Workspace Link Copier

**Copy Email, Cell & Doc Links for Gmail™, Sheets™ and Docs™** · [**Add to Chrome**](https://chromewebstore.google.com/detail/workspace-link-copier/ohnbnkncdnbglehnfdpehplbkalhigod) · [Website](https://sgagankumar.github.io/workspace-link-copier/) · [Privacy policy](https://sgagankumar.github.io/workspace-link-copier/privacy.html)

[![GitHub stars](https://img.shields.io/github/stars/sgagankumar/workspace-link-copier?style=social)](https://github.com/sgagankumar/workspace-link-copier/stargazers)

> ⭐ **If this saves you time, please [star the repo](https://github.com/sgagankumar/workspace-link-copier).** It helps others find it.

A browser extension for **Chrome** and **Firefox** (Manifest V3) that adds one Share button, styled like Google's own icon buttons, to Gmail, Google Sheets and Google Docs. One click copies a link that points at one exact thing:

| Where | Button position | What gets copied |
|---|---|---|
| Gmail | Top-right header, just left of the **?** (Support) icon | A search link for the RFC 822 `Message-ID` of the **first (oldest) message** in the open thread, e.g. `https://mail.google.com/mail/#search/rfc822msgid%3A%3C…%40mail.gmail.com%3E` |
| Google Sheets | Top-right, just left of the version-history (clock) icon | A link to the file, the current tab and the selected cell or range, e.g. `https://docs.google.com/spreadsheets/d/<id>/edit?gid=123#gid=123&range=C30:G30` |
| Google Docs | Top-right, just left of the version-history (clock) icon | A link to the document and the document tab you're viewing, e.g. `https://docs.google.com/document/d/<id>/edit?tab=t.k3x9p2` |

The link pastes **with a title** wherever formatted text is accepted (Gmail, Docs, Slack, Notion…): the email subject, "File > Tab" for Sheets, or the document title (plus "> Tab" in multi-tab documents) for Docs. Plain-text places such as the address bar get the bare link, and so does any browser that doesn't support formatted copying.

A short snackbar at the bottom-left confirms the copy or says what went wrong.

## Install

### Chrome (and Edge, Brave, other Chromium browsers), version 111+

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/workspace-link-copier/ohnbnkncdnbglehnfdpehplbkalhigod)**: click **Add to Chrome**, then reload any Gmail, Sheets or Docs tabs that were already open. The store version updates itself.

To run the source instead (for development):

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose this folder (the one containing `manifest.json`).
4. Reload any Gmail, Sheets or Docs tabs that were already open.

### Firefox, version 128+

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and choose `manifest.json` in this folder (or in `dist/firefox/` after a build).
3. Reload any Gmail, Sheets or Docs tabs that were already open.
4. If the button doesn't appear, click the Extensions (puzzle piece) icon in the toolbar and allow Workspace Link Copier on that site.

Firefox removes temporary add-ons when it restarts. A permanent install needs the add-on signed through [addons.mozilla.org](https://addons.mozilla.org/developers/); see [store/listing.md](store/listing.md).

### Building store packages

```
python scripts/build.py
```

This writes `dist/chrome/` and `dist/firefox/` (unpacked) plus a zip of each, ready to upload to the Chrome Web Store and addons.mozilla.org. `manifest.json` is the single source. The Firefox manifest is derived from it: the script drops `minimum_chrome_version` and adds Firefox's add-on ID, minimum version (128) and data-collection declaration.

## Usage

- **Gmail:** open a conversation and click the Share icon next to **?**. In the inbox list (no conversation open) the button is dimmed; clicking it tells you to open an email first.
- **Sheets:** select a cell or range and click the Share icon next to the clock icon. The confirmation also tells you who can open the sheet, so you notice before sending a link nobody else can open:

  | Sheet access | Confirmation |
  |---|---|
  | Only you | 🔴 red, "… · Only you can open it" |
  | Specific people | 🟠 amber, "… · Only people it's shared with can open it" |
  | Your organisation | standard dark, "… · Anyone at *Your Org* with the link can open it" |
  | Anyone with the link | 🟢 green, "… · Anyone with the link can open it" |

  The access level is read from Google's own Share button when you click. The extension never changes sharing.
- **Docs:** click the Share icon next to the clock icon. In a document with several tabs, the link opens the tab you're on. The confirmation shows who can open the document, with the same colours as Sheets.
- Keyboard: Tab to the button and press Enter or Space.

## Limitations

- **Gmail links only work for people who received the first email of the thread.** The link is a Gmail search for that message's `Message-ID`, so it finds the conversation only in mailboxes that contain that message.
- The Gmail link deliberately leaves out `/u/N/`, so it opens in the recipient's default signed-in account.
- Gmail picks the oldest message *rendered on the page*. Gmail sometimes doesn't render every message of a long thread; the oldest one it shows is used.
- Sheets **named ranges** aren't supported: the link points at the tab without a range, and the toast says so.
- Docs links point to the document tab, not to a heading or the cursor position. Docs draws text on a canvas, so the cursor can't be read reliably.
- The Sheets/Docs sharing hint reads English labels. In other languages, or if Google changes the wording, you get the standard dark toast, never a wrong colour.
- The extension finds its place in Google's UI with CSS selectors. Google changes its UI from time to time, so selectors may need updating. If the neighbouring icon can't be found, the button floats in the top-right corner (in Gmail after 15 s, so slow mailboxes have time to load) and moves into place if the icon appears later. Set `DEBUG = true` in `src/common.js` to see why in the console.

## How it works

- Content scripts run in the page's **MAIN world** (`"world": "MAIN"`, Chrome 111+ / Firefox 128+) so Gmail's `GLOBALS` session key is readable. No `chrome.*`/`browser.*` APIs are used, so the same code runs in both browsers.
- Gmail: the oldest `[data-message-id]` in the open thread is chosen by its legacy hex id. The script then fetches Gmail's own "Show original" page (same origin, `?ik=…&view=om&permmsgid=…`), streams it until the `Message-ID:` header appears, and caches the result per thread. The work starts as soon as a thread opens, so the click can copy right away.
- Sheets: the selection is read from the Name Box at click time, the file id from the URL path, and the tab id (`gid`) from the URL.
- All UI is built with `createElement`/`createElementNS` (Gmail enforces Trusted Types). No `innerHTML`, no `DOMParser`.

## Project layout

```
manifest.json
src/common.js        shared helpers on window.__WLC (button, tooltip, toast, clipboard, observer, anchors)
src/gmail.js         Gmail logic
src/sheets.js        Sheets logic (cell/range links)
src/docs.js          Docs logic (document/tab links)
styles/content.css   all wlc- styles
icons/               icon.svg (source) and the PNG sizes
docs/                project website (GitHub Pages) incl. the hosted privacy policy
store/               store images, logo files and listing.md for Chrome Web Store + AMO (store/src = HTML templates)
tests/run.py                   mock Gmail/Sheets pages run in headless Chrome: python tests/run.py
scripts/build.py               builds dist/ packages + zips for Chrome and Firefox (Python 3, no dependencies)
scripts/make-icons.ps1         dev-only: renders the extension PNG icons (PowerShell + System.Drawing)
scripts/make-store-assets.ps1  dev-only: renders store/ images and the site's social preview (headless Chrome)
scripts/fit-screenshots.ps1    dev-only: fits raw screenshots to 1280x800 for the store (see store/SCREENSHOTS.md)
PRIVACY.md · CHANGELOG.md · LICENSE (MIT)
```

To regenerate the images (Windows):

```
powershell -ExecutionPolicy Bypass -File scripts\make-icons.ps1
powershell -ExecutionPolicy Bypass -File scripts\make-store-assets.ps1
```

Debug logging: set `const DEBUG = true` in `src/common.js`.

## Privacy

No data leaves your browser. See [PRIVACY.md](PRIVACY.md).

## License

[MIT](LICENSE). Release notes are in [CHANGELOG.md](CHANGELOG.md).



## Support the project

Workspace Link Copier is free and open source. If you find it useful, please **[⭐ star it on GitHub](https://github.com/sgagankumar/workspace-link-copier)**. A star helps other people discover it and tells me it's worth keeping up with Google's UI changes. Bug reports and ideas are welcome in [Issues](https://github.com/sgagankumar/workspace-link-copier/issues).

## Developer

Made by **Gagan Kumar** · [sgagankumar.dev](https://sgagankumar.dev) · [GitHub](https://github.com/sgagankumar)

---

Workspace Link Copier is not affiliated with or endorsed by Google. Gmail, Google Sheets and Google Docs are trademarks of Google LLC.

The Share icon is from Google's Material Icons, licensed under the Apache License 2.0.
