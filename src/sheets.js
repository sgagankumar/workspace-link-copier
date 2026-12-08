/*
 * Workspace Link Copier — Google Sheets.
 * Copies https://docs.google.com/spreadsheets/d/<id>/edit?gid=<gid>#gid=<gid>&range=<A1>
 * for the current selection. See PRODUCT_SPEC.md §5.
 * Everything lives inside this IIFE: Sheets already defines globals such as `gid`.
 */
(() => {
  'use strict';

  const W = window.__WLC;
  if (!W || !W.claim('sheets')) return;

  const TOOLTIP = 'Copy link to this cell';
  const MSG_SHEET_ONLY = 'Copied sheet link';
  const MSG_NAMED_RANGE = "Copied sheet link (named ranges aren't supported)";
  const MSG_CLIPBOARD = "Couldn't copy to clipboard";

  const A1_RE = /^\$?[A-Z]{1,3}\$?\d+(:\$?[A-Z]{1,3}\$?\d+)?$|^[A-Z]{1,3}:[A-Z]{1,3}$|^\d+:\d+$/i;
  const REVISIONS_RE = /version history|last edit/i;

  /* ------------------------------------------------------------------ URL + selection */

  function getFileId() {
    const id = location.pathname.match(/\/d\/([^/]+)/)?.[1];
    return id && id !== 'e' ? id : null; // "/d/e/…" is a published (read-only) copy
  }

  const isEditor = () => !!getFileId() && /\/d\/[^/]+\/edit/.test(location.pathname);

  /** Current tab. The hash is what Sheets updates on tab switches, so it wins over ?gid=. */
  function getGid() {
    return location.hash.match(/gid=(\d+)/)?.[1] ?? location.href.match(/gid=(\d+)/)?.[1] ?? '0';
  }

  /** Reads the Name Box at click time (§5.1). */
  function readSelection() {
    const raw = (document.querySelector('#t-name-box')?.value || '').trim();
    if (!raw) return { kind: 'none', range: null };
    const range = raw.replace(/\$/g, '');
    if (A1_RE.test(range)) return { kind: 'a1', range: range.toUpperCase() };
    return { kind: 'named', range: null };
  }

  /*
   * Sharing level, read from the aria-label of Google's own Share button at click time.
   * Verified labels (2026-12-08):
   *   "Share. Private only to me. "
   *   "Share. Anyone with the link. Anyone who has the link can access. No sign-in required."
   * Organisation / specific-people wordings are not verified yet. Anything unrecognised is
   * 'unknown' and gets the standard toast, so a wrong guess never shows a wrong colour.
   * Order matters: the first matching pattern wins.
   */
  const ACCESS_PATTERNS = [
    ['private', /\bprivate\b|only to me|to only me/i],
    ['public', /anyone with the link|no sign-in required|anyone on the internet|public on the web/i],
    ['org', /anyone (?:at|in|from|within) .+ with the link|organi[sz]ation|\bdomain\b/i],
    ['people', /shared with|specific people|\bpeople\b|restricted/i],
  ];

  const ACCESS_TOAST = {
    private: { tone: 'danger', note: 'Only you can open it' },
    people: { tone: 'warning', note: "Only people it's shared with can open it" },
    org: null, // the usual case: standard toast, no extra text
    public: { tone: 'success', note: 'Anyone with the link can open it' },
    unknown: null,
  };

  function shareButtonLabel() {
    const button =
      W.queryVisible('[aria-label^="Share."]') || document.querySelector('#docs-titlebar-share-client-button');
    return button ? (button.getAttribute('aria-label') || '').replace(/^Share\.\s*/, '').trim() : '';
  }

  function readAccess() {
    const label = shareButtonLabel();
    if (!label) return 'unknown';
    for (const [level, pattern] of ACCESS_PATTERNS) {
      if (pattern.test(label)) {
        W.logger.debug('Sharing label', JSON.stringify(label), '→', level);
        return level;
      }
    }
    W.logger.warnOnce(`sheets-access:${label}`, 'Unrecognised sharing label (please report it):', JSON.stringify(label));
    return 'unknown';
  }

  function buildLink(fileId, gid, range) {
    let link = `https://docs.google.com/spreadsheets/d/${fileId}/edit?gid=${gid}#gid=${gid}`;
    if (range) link += `&range=${encodeURIComponent(range).replace(/%3A/gi, ':')}`;
    return link;
  }

  /* ------------------------------------------------------------------ UI */

  async function onActivate() {
    const fileId = getFileId();
    if (!fileId) return;

    const selection = readSelection();
    const link = buildLink(fileId, getGid(), selection.range);

    if (!(await W.copyText(link))) {
      W.showToast(MSG_CLIPBOARD);
      W.logger.info('Link (copy it manually):', link);
      return;
    }

    let message;
    if (selection.kind === 'a1') message = `Link to ${selection.range} copied`;
    else if (selection.kind === 'named') message = MSG_NAMED_RANGE;
    else message = MSG_SHEET_ONLY;

    const access = ACCESS_TOAST[readAccess()];
    if (access) W.showToast(`${message} · ${access.note}`, { tone: access.tone });
    else W.showToast(message);
  }

  const button = W.createShareButton({ tooltip: TOOLTIP, onActivate });

  const topBar = () =>
    document.querySelector('#docs-titlebar-container') || document.querySelector('#docs-chrome') || document;

  const ensurePlaced = W.createPlacer({
    button,
    surface: 'Sheets',
    findAnchor: () =>
      W.findAnchor([
        '#docs-revisions-appbarbutton',
        () =>
          W.queryVisible(
            '[aria-label], [data-tooltip]',
            (el) =>
              REVISIONS_RE.test(el.getAttribute('aria-label') || '') ||
              REVISIONS_RE.test(el.getAttribute('data-tooltip') || ''),
            topBar()
          ),
        '#docs-titlebar-share-client-button',
        () => W.queryVisible('[aria-label^="Share"]', null, topBar()),
      ]),
  });

  function update() {
    if (!isEditor()) {
      if (button.el.isConnected) W.removeButton(button);
      return;
    }
    ensurePlaced();
  }

  W.observe(update);
})();
