/*
 * Workspace Link Copier — Google Sheets.
 * Copies https://docs.google.com/spreadsheets/d/<id>/edit?gid=<gid>#gid=<gid>&range=<A1>
 * for the current selection. See PRODUCT_SPEC.md §5.
 * Placement, sharing-level toast and editor detection are shared with Docs (W.editors in common.js).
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

  /** Link text: "File > Tab" (active tab name verified 2026-12-14), or just the file name. */
  function linkText() {
    const title = W.editors.fileTitle();
    if (!title) return '';
    const tab = (document.querySelector('.docs-sheet-active-tab .docs-sheet-tab-name')?.textContent || '').trim();
    return tab ? `${title} > ${tab}` : title;
  }

  function buildLink(fileId, gid, range) {
    let link = `https://docs.google.com/spreadsheets/d/${fileId}/edit?gid=${gid}#gid=${gid}`;
    if (range) link += `&range=${encodeURIComponent(range).replace(/%3A/gi, ':')}`;
    return link;
  }

  async function onActivate() {
    const fileId = W.editors.fileId();
    if (!fileId) return;

    const selection = readSelection();
    const link = buildLink(fileId, getGid(), selection.range);

    if (!(await W.copyLink(link, linkText()))) {
      W.showToast(MSG_CLIPBOARD);
      W.logger.info('Link (copy it manually):', link);
      return;
    }

    if (selection.kind === 'a1') W.editors.showCopiedToast(`Link to ${selection.range} copied`);
    else if (selection.kind === 'named') W.editors.showCopiedToast(MSG_NAMED_RANGE);
    else W.editors.showCopiedToast(MSG_SHEET_ONLY);
  }

  W.editors.mountButton({ surface: 'Sheets', tooltip: TOOLTIP, onActivate });
})();
