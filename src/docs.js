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

  // One entry per document tab in the "Document tabs" panel; aria-label is the tab's name and
  // aria-selected="true" marks the open tab (verified 2026-12-14). Its text has a stray digit.
  const TAB_ITEM_SELECTOR = '.chapter-item-label-and-buttons-container[role="treeitem"]';

  /** Link text: "Document > Tab" when the document has several tabs, else just the title. */
  function linkText() {
    const title = W.editors.fileTitle();
    if (!title) return '';
    const items = [...document.querySelectorAll(TAB_ITEM_SELECTOR)];
    if (items.length < 2) return title;
    const current = items.find((el) => el.getAttribute('aria-selected') === 'true');
    const name = (current?.getAttribute('aria-label') || '').trim();
    return name ? `${title} > ${name}` : title;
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

    if (!(await W.copyLink(link, linkText()))) {
      W.showToast(MSG_CLIPBOARD);
      W.logger.info('Link (copy it manually):', link);
      return;
    }

    // Every document has a first tab "t.0"; only call out a tab when it's a different one.
    W.editors.showCopiedToast(tab && tab !== FIRST_TAB ? MSG_TAB : MSG_DOCUMENT);
  }

  W.editors.mountButton({ surface: 'Docs', tooltip: TOOLTIP, onActivate });
})();
