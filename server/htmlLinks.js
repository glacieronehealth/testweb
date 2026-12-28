/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
// Page links inside the HTML of text nodes (TipTap output): `<a href="?page=<id>">`.
// Only the href attribute of real start tags is looked at. Tags are found with a quote-aware pattern and
// attributes are consumed one after the other, so text that merely looks like a link (e.g. `href="?page=x"`
// as visible text, or inside another attribute's value) is never touched. TipTap escapes `<` in text,
// so a literal `<a ` in the stored HTML always is a tag.

const PAGE_LINK_PREFIX = '?page=';

const START_TAG = /<a(?=[\s/>])((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
const ATTRIBUTE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

export const pageLink = (pageId) => `${PAGE_LINK_PREFIX}${pageId}`;

// The page id a link target points to, or null if it is no page link.
export function pageIdOfLink(href) {
  return href.startsWith(PAGE_LINK_PREFIX) ? href.slice(PAGE_LINK_PREFIX.length) : null;
}

// Calls `change(href)` for the href of every anchor; a returned string replaces the value.
function mapHrefs(html, change) {
  return html.replace(START_TAG, (tag, attributes) => {
    const mapped = attributes.replace(ATTRIBUTE, (match, name, double, single, bare) => {
      if (name.toLowerCase() !== 'href') return match;
      const next = change(double ?? single ?? bare ?? '');
      return typeof next === 'string' ? `${name}="${next}"` : match;
    });
    return `<a${mapped}>`;
  });
}

// Ids of all pages the anchors in `html` link to (page links only; may contain duplicates).
export function pageLinkTargets(html) {
  const targets = [];
  mapHrefs(html, (href) => {
    const id = pageIdOfLink(href);
    if (id !== null) targets.push(id);
  });
  return targets;
}

// Copy of `html` where page links to `from` point to `to`; everything else is kept byte for byte.
export function rewritePageLinks(html, from, to) {
  return mapHrefs(html, (href) => (href === pageLink(from) ? pageLink(to) : undefined));
}
