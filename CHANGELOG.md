# Changelog

All notable changes to Workspace Link Copier. Versions match `version` in `manifest.json`; bump it before every store upload.

## 1.3.0 — 2026-12-14

### Added
- **Titled links.** Every copy now pastes as a link that reads like what it points to, in apps that accept formatted text (Gmail, Docs, Slack, Notion and others):
  - Gmail: the email subject.
  - Sheets: "File > Tab", e.g. "Budget 2026 > Q1".
  - Docs: the document title, plus "> Tab name" when the document has more than one tab.
- Plain-text places (address bar, code editors, terminals) still get the bare link. If the browser doesn't support formatted copying, the bare link is copied as before.

## 1.2.1 — 2026-12-13

### Fixed
- **Gmail:** big mailboxes (or many signed-in accounts) could take longer than 5 s to load, so the button floated at the top of the page and Chrome listed a "could not find the header icon" error for the extension. The button now waits until Gmail has drawn its top bar, then gives the Support icon 15 s to appear. If it still doesn't, the button floats silently and moves into place as soon as the icon shows up.

## 1.2.0 — 2026-12-09

### Added
- **Google Docs:** a Share button left of the version-history icon copies a link to the document, opening on the document tab you're viewing (`/document/d/<id>/edit?tab=t.…`). The toast says "Link to this tab copied" or "Link to document copied".
- Docs uses the same colour-coded sharing hint as Sheets.

### Changed
- Runs on `https://docs.google.com/document/*` too (new content-script match). Still no browser permissions.
- Manifest description now mentions Docs.

## 1.1.0 — 2026-12-08

### Added
- **Sheets sharing hint:** the "Link copied" toast is tinted by who can open the sheet, read from Google's own Share button when you click: red (only you), amber (specific people), standard (your organisation, named when Google shows the name), green (anyone with the link). The colour always comes with text, and unknown labels fall back to the standard toast.

## 1.0.0 — 2026-11-19

Initial release.

- **Gmail:** a Share button left of the "?" Support icon copies a portable `#search/rfc822msgid:` link for the first (oldest) message in the open thread. The link works for anyone who received that email.
- **Google Sheets:** a Share button left of the version-history icon copies a link to the current tab and selected cell or range, in the same format as Sheets' own "Get link to this cell".
- Native Material 3 icon button, Google-style tooltip and snackbar toast; matches light, dark and themed UIs.
- Chrome 111+ and Firefox 128+ from the same source. No permissions, no data collection, no remote code.
