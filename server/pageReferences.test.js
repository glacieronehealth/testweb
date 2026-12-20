import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  effectiveSiteConfig,
  findPageReferences,
  findSiteReferences,
  rewritePageReferences,
  rewriteSiteReferences,
} from './pageReferences.js';

const page = () => ({
  id: 'r',
  type: 'section',
  props: { headerId: 'site/other', footerId: 'x' },
  children: [
    { id: 'm', type: 'menu', props: { items: [{ label: 'A', target: 'x' }, { label: 'G', items: [{ label: 'B', target: 'x/y' }, { label: 'C', target: 'x' }] }] } },
    { id: 't', type: 'text', props: { value: '<p>x</p>', target: 'x' } },
  ],
});

describe('page references', () => {
  it('finds frame ids and (nested) menu targets, nothing else', () => {
    assert.deepEqual(findPageReferences(page(), 'x'), [
      { kind: 'footerId' },
      { kind: 'menu', label: 'A' },
      { kind: 'menu', label: 'C' },
    ]);
    assert.deepEqual(findPageReferences(page(), 'site/other'), [{ kind: 'headerId' }]);
    assert.deepEqual(findPageReferences(null, 'x'), []);
  });

  it('rewrites exactly the references and leaves the input alone', () => {
    const original = page();
    const result = rewritePageReferences(original, 'x', 'z');
    assert.deepEqual(findPageReferences(result, 'x'), []);
    assert.equal(findPageReferences(result, 'z').length, 3);
    assert.equal(result.children[0].props.items[1].items[0].target, 'x/y');
    assert.equal(result.children[1].props.target, 'x');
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
