/*
 * Workspace Link Copier — Google Docs.
 * Copies https://docs.google.com/document/d/<id>/edit?tab=<tab id> for the open document and the
 * document tab being viewed. See PRODUCT_SPEC.md §5.6.
 * Placement, sharing-level toast and editor detection are shared with Sheets (W.editors in common.js).
 */
(() => {
  'use strict';

  const W = window.__WLC;
  if (!W || !W.claim('docs')) return;

  const TOOLTIP = 'Copy link to this document';
  const MSG_DOCUMENT = 'Link to document copied';
  const MSG_TAB = 'Link to this tab copied';
  const MSG_CLIPBOARD = "Couldn't copy to clipboard";

  // Docs tab ids look like "t.0" (first tab) or "t.abc123xyz".
  const TAB_RE = /^t\.[A-Za-z0-9_-]+$/;
  const FIRST_TAB = 't.0';

  /** Document tab being viewed, from ?tab=… (Docs keeps it in sync as you switch tabs), or null. */
  function getTab() {
    const tab = new URLSearchParams(location.search).get('tab');
    return tab && TAB_RE.test(tab) ? tab : null;
  }

  function buildLink(fileId, tab) {
    const link = `https://docs.google.com/document/d/${fileId}/edit`;
    return tab ? `${link}?tab=${tab}` : link;
  }

  async function onActivate() {
    const fileId = W.editors.fileId();
    if (!fileId) return;

    const tab = getTab();
    const link = buildLink(fileId, tab);

    if (!(await W.copyText(link))) {
      W.showToast(MSG_CLIPBOARD);
      W.logger.info('Link (copy it manually):', link);
      return;
    }

    // Every document has a first tab "t.0"; only call out a tab when it's a different one.
    W.editors.showCopiedToast(tab && tab !== FIRST_TAB ? MSG_TAB : MSG_DOCUMENT);
  }

  W.editors.mountButton({ surface: 'Docs', tooltip: TOOLTIP, onActivate });
})();
