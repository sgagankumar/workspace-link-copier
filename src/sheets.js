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
   *   "Share. Organisation Name. Anyone in this group with the link can open"   (organisation)
   * Specific-people: confirmed working by hand (2026-12-09), exact label not recorded. Anything unrecognised is
   * 'unknown' and gets the standard toast, so a wrong guess never shows a wrong colour.
   * Order matters: the first matching pattern wins.
   */
  const ACCESS_PATTERNS = [
    ['private', /\bprivate\b|only to me|to only me/i],
    ['public', /anyone with the link|no sign-in required|anyone on the internet|public on the web/i],
    ['org', /anyone (?:at|in|from|within) .+? (?:with|who has) the link|organi[sz]ation|\bdomain\b/i],
    ['people', /shared with|specific people|\bpeople\b|restricted/i],
  ];

  /*
   * Organisation name inside an org label, tried in order:
   * 1. Name as the leading sentence (verified 2026-12-08):
   *      "Organisation Name. Anyone in this group with the link can open"
   *    Greedy up to the last ". " before the access sentence, so "Acme Pvt. Ltd. Anyone…" keeps "Acme Pvt. Ltd".
   * 2. Name inline (unverified): "Anyone at Acme with the link…"
   */
  const ORG_NAME_RES = [
    /^(.+)\.\s+anyone (?:at|in|from|within) (?:this|the|your) (?:group|organi[sz]ation|domain|company)\b/i,
    /anyone (?:at|in|from|within) (.+?) (?:with|who has) the link/i,
  ];
  const GENERIC_ORG_RE = /^(?:your|the|this) (?:organi[sz]ation|domain|group|company)$/i;
  const ORG_NAME_MAX = 40;

  /** "Acme" from an org label, or null if absent or generic. Never throws; text is shown via textContent. */
  function orgNameFrom(label) {
    for (const re of ORG_NAME_RES) {
      const name = (re.exec(label)?.[1] || '').trim();
      if (name && !GENERIC_ORG_RE.test(name)) {
        return name.length > ORG_NAME_MAX ? `${name.slice(0, ORG_NAME_MAX - 1).trimEnd()}…` : name;
      }
    }
    return null;
  }

  /** Tone and suffix for each level. `org` keeps the standard colour but names the organisation. */
  function accessToast({ level, orgName }) {
    switch (level) {
      case 'private':
        return { tone: 'danger', note: 'Only you can open it' };
      case 'people':
        return { tone: 'warning', note: "Only people it's shared with can open it" };
      case 'public':
        return { tone: 'success', note: 'Anyone with the link can open it' };
      case 'org':
        return {
          tone: undefined,
          note: orgName
            ? `Anyone at ${orgName} with the link can open it`
            : 'Anyone in your organisation with the link can open it',
        };
      default:
        return null; // unknown: standard toast, no suffix
    }
  }

  function shareButtonLabel() {
    const button =
      W.queryVisible('[aria-label^="Share."]') || document.querySelector('#docs-titlebar-share-client-button');
    return button ? (button.getAttribute('aria-label') || '').replace(/^Share\.\s*/, '').trim() : '';
  }

  /** { level: 'private'|'people'|'org'|'public'|'unknown', orgName: string|null } */
  function readAccess() {
    const label = shareButtonLabel();
    if (!label) return { level: 'unknown', orgName: null };
    for (const [level, pattern] of ACCESS_PATTERNS) {
      if (pattern.test(label)) {
        const orgName = level === 'org' ? orgNameFrom(label) : null;
        W.logger.debug('Sharing label', JSON.stringify(label), '→', level, orgName ?? '');
        if (level === 'org' && !orgName) {
          W.logger.warnOnce(`sheets-org:${label}`, 'Organisation name not found in sharing label (please report it):', JSON.stringify(label));
        }
        return { level, orgName };
      }
    }
    W.logger.warnOnce(`sheets-access:${label}`, 'Unrecognised sharing label (please report it):', JSON.stringify(label));
    return { level: 'unknown', orgName: null };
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

    const access = accessToast(readAccess());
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
