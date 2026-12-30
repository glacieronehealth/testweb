/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  collectBundleTargets,
  effectiveSiteConfig,
  findBundleReferences,
  findPageReferences,
  findSiteReferences,
  rewriteBundleReferences,
  rewritePageReferences,
  rewriteSiteReferences,
} from './pageReferences.js';

const page = () => ({
  id: 'r',
  type: 'section',
  props: { headerId: 'site/other', footerId: 'x' },
  children: [
    { id: 'm', type: 'menu', props: { items: [{ label: 'A', target: 'x' }, { label: 'G', items: [{ label: 'B', target: 'x/y' }, { label: 'C', target: 'x' }] }] } },
    { id: 't', type: 'text', props: { value: '<p><a href="?page=x">x</a> and href="?page=x"</p>', target: 'x' } },
  ],
});

describe('page references', () => {
  it('finds frame ids and (nested) menu targets, nothing else', () => {
    assert.deepEqual(findPageReferences(page(), 'x'), [
      { kind: 'footerId' },
      { kind: 'menu', label: 'A' },
      { kind: 'menu', label: 'C' },
      { kind: 'link' },
    ]);
    assert.deepEqual(findPageReferences(page(), 'site/other'), [{ kind: 'headerId' }]);
    assert.deepEqual(findPageReferences(null, 'x'), []);
  });

  it('rewrites exactly the references and leaves the input alone', () => {
    const original = page();
    const result = rewritePageReferences(original, 'x', 'z');
    assert.deepEqual(findPageReferences(result, 'x'), []);
    assert.equal(findPageReferences(result, 'z').length, 4);
    assert.equal(result.children[1].props.value, '<p><a href="?page=z">x</a> and href="?page=x"</p>');
    assert.equal(result.children[0].props.items[1].items[0].target, 'x/y');
    assert.deepEqual(original, page());
  });

  it('treats absent site config fields as their defaults', () => {
    assert.deepEqual(findSiteReferences({}, 'main'), [{ kind: 'home' }]);
    assert.deepEqual(findSiteReferences(undefined, 'site/default_footer'), [{ kind: 'defaultFooter' }]);
    assert.deepEqual(effectiveSiteConfig({ home: '../x' }).home, 'main');
  });

  it('writes renamed defaults explicitly', () => {
    assert.deepEqual(rewriteSiteReferences({ home: 'start' }, 'site/default_header', 'site/head'), {
      home: 'start',
      defaultHeader: 'site/head',
    });
  });
});

describe('bundle references', () => {
  const bundle = { en: 'x', de: 'x/y', fr: 5, es: null };

  it('collects the entry values as `translation` references, nothing else', () => {
    assert.deepEqual(collectBundleTargets(bundle), [
      { kind: 'translation', label: 'en', target: 'x' },
      { kind: 'translation', label: 'de', target: 'x/y' },
    ]);
    assert.deepEqual(collectBundleTargets(null), []);
    assert.deepEqual(collectBundleTargets([]), []);
  });

  it('finds the entries pointing at a page, labelled by the code', () => {
    assert.deepEqual(findBundleReferences(bundle, 'x'), [{ kind: 'translation', label: 'en' }]);
    assert.deepEqual(findBundleReferences(bundle, 'x/y'), [{ kind: 'translation', label: 'de' }]);
    assert.deepEqual(findBundleReferences(bundle, 'nope'), []);
  });

  it('rewrites exactly the references, keeps the entry order, leaves the input alone', () => {
    const original = bundle;
    assert.deepEqual(rewriteBundleReferences(bundle, 'x', 'z'), { en: 'z', de: 'x/y', fr: 5, es: null });
    assert.deepEqual(rewriteBundleReferences(null, 'x', 'z'), null);
    assert.deepEqual(rewriteBundleReferences([], 'x', 'z'), []);
    assert.deepEqual(original, bundle);
  });
});
