/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pageLinkTargets, rewritePageLinks } from './htmlLinks.js';

describe('page links in HTML', () => {
  it('finds page links of anchors, in any attribute order and quoting', () => {
    const html = '<p><a href="?page=a/b">x</a> <a class="c" href=\'?page=c\'>y</a> <a href="https://example.com">z</a></p>';
    assert.deepEqual(pageLinkTargets(html), ['a/b', 'c']);
  });

  it('ignores text and other attributes that only look like page links', () => {
    const html =
      '<p>Malicious: href="?page=foo" and <a href="http://example.com" title=" href=\'?page=bar\' ">href="?page=baz"</a></p>';
    assert.deepEqual(pageLinkTargets(html), []);
    assert.equal(rewritePageLinks(html, 'foo', 'x'), html);
    assert.equal(rewritePageLinks(html, 'bar', 'x'), html);
    assert.equal(rewritePageLinks(html, 'baz', 'x'), html);
  });

  it('does not touch other tags', () => {
    const html = '<abbr href="?page=a">x</abbr><area href="?page=a">';
    assert.deepEqual(pageLinkTargets(html), []);
  });

  it('rewrites exactly matching links and leaves everything else byte for byte', () => {
    const html = '<h1 style="text-align: left;">T</h1><p><a href="?page=ab" target="_blank">1</a><a href="?page=a">2</a><a href="?page=a&amp;x=1">3</a></p>';
    assert.equal(
      rewritePageLinks(html, 'a', 'new/a'),
      '<h1 style="text-align: left;">T</h1><p><a href="?page=ab" target="_blank">1</a><a href="?page=new/a">2</a><a href="?page=a&amp;x=1">3</a></p>',
    );
  });
});
