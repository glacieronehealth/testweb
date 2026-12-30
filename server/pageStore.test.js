/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { createPage, deletePage, findBrokenReferences, findReferences, listPages, PageStoreError, renamePage, saveSiteConfig } from './pageStore.js';

let dir;
const write = (rel, data) => fs.mkdir(path.dirname(path.join(dir, rel)), { recursive: true }).then(() => fs.writeFile(path.join(dir, rel), JSON.stringify(data)));
const read = async (rel) => JSON.parse(await fs.readFile(path.join(dir, rel), 'utf8'));
const exists = (rel) => fs.access(path.join(dir, rel)).then(() => true, () => false);
const node = (extra = {}) => ({ id: 'n', type: 'section', children: [], ...extra });
const menu = (target) => ({ id: 'm', type: 'menu', props: { items: [{ label: 'L', target }] } });
const rejects = (promise, status) => assert.rejects(promise, (err) => err instanceof PageStoreError && err.status === status);

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sped-pages-'));
  await write('sped.json', { home: 'main' });
  await write('main.json', node({ children: [menu('reports/q1')] }));
  await write('site/default_header.json', node());
  await write('site/default_footer.json', node());
  await write('reports/q1.json', node());
  await write('uploads/2026/01/a.json', { filename: 'a.jpg' });
});

afterEach(() => fs.rm(dir, { recursive: true, force: true }));

describe('pageStore', () => {
  it('lists only page documents', async () => {
    assert.deepEqual(await listPages(dir), ['main', 'reports/q1', 'site/default_footer', 'site/default_header']);
  });

  it('creates pages, also in new folders, but never overwrites', async () => {
    await createPage(dir, 'news/2026/a');
    assert.equal((await read('news/2026/a.json')).type, 'section');
    await rejects(createPage(dir, 'news/2026/a'), 409);
    await rejects(createPage(dir, '../evil'), 400);
    await rejects(createPage(dir, 'uploads/x'), 400);
  });

  it('reports references to a page', async () => {
    assert.deepEqual(await findReferences(dir, 'reports/q1'), [{ source: 'main', kind: 'menu', label: 'L' }]);
  });

  it('deletes unreferenced pages and prunes empty folders', async () => {
    await createPage(dir, 'tmp/a/b');
    await deletePage(dir, 'tmp/a/b');
    assert.equal(await exists('tmp'), false);
  });

  it('asks for confirmation before deleting a referenced page', async () => {
    await assert.rejects(deletePage(dir, 'reports/q1'), (err) => err.status === 409 && err.extra.references.length === 1);
    assert.equal(await exists('reports/q1.json'), true);
    await deletePage(dir, 'reports/q1', { confirm: true });
    assert.equal(await exists('reports/q1.json'), false);
  });

  it('refuses to delete pages the site config uses', async () => {
    await rejects(deletePage(dir, 'main', { confirm: true }), 409);
  });

  it('renames a page and rewrites all references', async () => {
    await assert.rejects(renamePage(dir, 'reports/q1', 'reports/q2'), (err) => err.status === 409);
    await renamePage(dir, 'reports/q1', 'reports/q2', { confirm: true });
    assert.equal(await exists('reports/q1.json'), false);
    assert.equal(await exists('reports/q2.json'), true);
    assert.equal((await read('main.json')).children[0].props.items[0].target, 'reports/q2');
    assert.deepEqual(await findReferences(dir, 'reports/q1'), []);
  });

  it('updates the site config when the home page is renamed', async () => {
    await renamePage(dir, 'main', 'start', { confirm: true });
    assert.equal((await read('sped.json')).home, 'start');
  });

  it('refuses invalid renames and keeps everything intact', async () => {
    await rejects(renamePage(dir, 'reports/q1', 'main', { confirm: true }), 409);
    await rejects(renamePage(dir, 'reports/q1', 'con', { confirm: true }), 400);
    await rejects(renamePage(dir, 'nope', 'other'), 404);
    assert.equal(await exists('reports/q1.json'), true);
  });

  it('never renames or deletes the standard header and footer', async () => {
    await rejects(renamePage(dir, 'site/default_header', 'head', { confirm: true }), 409);
    await rejects(deletePage(dir, 'site/default_footer', { confirm: true }), 409);
    assert.equal(await exists('site/default_header.json'), true);
  });

  it('saves site config fields that name existing pages and keeps other fields', async () => {
    await write('sped.json', { home: 'main', title: 'Keep me' });
    await saveSiteConfig(dir, { home: 'reports/q1', defaultHeader: 'site/default_header', ignored: 'x' });
    assert.deepEqual(await read('sped.json'), { home: 'reports/q1', title: 'Keep me', defaultHeader: 'site/default_header' });
    await rejects(saveSiteConfig(dir, { home: 'nope' }), 404);
    await rejects(saveSiteConfig(dir, { home: '../x' }), 400);
    await rejects(saveSiteConfig(dir, null), 400);
    await saveSiteConfig(dir, { title: ' My site ', description: '' });
    assert.deepEqual([(await read('sped.json')).title, (await read('sped.json')).description], ['My site', '']);
    await rejects(saveSiteConfig(dir, { title: 5 }), 400);
    await rejects(saveSiteConfig(dir, { title: 'a\nb' }), 400);
    await rejects(saveSiteConfig(dir, { description: 'x'.repeat(501) }), 400);
    assert.equal((await read('sped.json')).home, 'reports/q1');
  });

  it('saves languages and defaultLanguage (the default must name a configured code)', async () => {
    await write('sped.json', { home: 'main' });
    const languages = [
      { code: 'en', label: 'English' },
      { code: 'de' },
    ];
    await saveSiteConfig(dir, { languages, defaultLanguage: 'de' });
    assert.deepEqual(await read('sped.json'), { home: 'main', languages, defaultLanguage: 'de' });
    await rejects(saveSiteConfig(dir, { languages, defaultLanguage: 'fr' }), 400);
    await rejects(saveSiteConfig(dir, { languages, defaultLanguage: 5 }), 400);
    await rejects(saveSiteConfig(dir, { languages: [{ code: 'en', label: 'English' }, { code: 5 }], defaultLanguage: 'en' }), 400);
    await rejects(saveSiteConfig(dir, { languages: [{ code: 'en', label: '' }] }), 400);
    await rejects(saveSiteConfig(dir, { languages: 'en' }), 400);
    // the file still names 'de', so a list without it is rejected
    await rejects(saveSiteConfig(dir, { languages: [{ code: 'en', label: 'English' }] }), 400);
    // partial update: the file's languages are the reference
    await saveSiteConfig(dir, { defaultLanguage: 'en' });
    assert.equal((await read('sped.json')).defaultLanguage, 'en');
  });

  it('treats an empty defaultLanguage as unset and allows languages without a default', async () => {
    await write('sped.json', { home: 'main', languages: [{ code: 'en' }, { code: 'de' }], defaultLanguage: 'de' });
    await saveSiteConfig(dir, { languages: [{ code: 'en' }, { code: 'de' }], defaultLanguage: '' });
    assert.deepEqual(await read('sped.json'), { home: 'main', languages: [{ code: 'en' }, { code: 'de' }] });
    // Languages without a default are a valid config.
    await saveSiteConfig(dir, { languages: [{ code: 'en' }], defaultLanguage: '' });
    assert.deepEqual(await read('sped.json'), { home: 'main', languages: [{ code: 'en' }] });
    // A stranded default (e.g. a hand-edited file) is healed by the same save.
    await write('sped.json', { home: 'main', languages: [], defaultLanguage: 'en' });
    await saveSiteConfig(dir, { languages: [], defaultLanguage: '' });
    assert.deepEqual(await read('sped.json'), { home: 'main', languages: [] });
    await rejects(saveSiteConfig(dir, { defaultLanguage: 'en' }), 400);
  });

  it('reports references to missing pages', async () => {
    await write('about.json', node({ props: { footerId: 'gone' }, children: [{ id: 't', type: 'text', props: { value: '<a href="?page=nowhere">x</a><a href="?page=main">y</a>' } }, menu('reports/q9')] }));
    assert.deepEqual(await findBrokenReferences(dir), [
      { source: 'about', kind: 'footerId', target: 'gone' },
      { source: 'about', kind: 'link', target: 'nowhere' },
      { source: 'about', kind: 'menu', label: 'L', target: 'reports/q9' },
    ]);
  });

  it('refuses to touch a damaged site config', async () => {
    await fs.writeFile(path.join(dir, 'sped.json'), '{oops');
    await rejects(renamePage(dir, 'reports/q1', 'reports/q2', { confirm: true }), 409);
    assert.equal(await exists('reports/q1.json'), true);
  });

  it('reports bundle entries as `translation` references', async () => {
    await write('reports/q1.i18n.json', { en: 'reports/q1', de: 'reports_de/q1' });
    assert.deepEqual(await findReferences(dir, 'reports/q1'), [
      { source: 'main', kind: 'menu', label: 'L' },
      { source: 'reports/q1.i18n', kind: 'translation', label: 'en' },
    ]);
  });

  it('asks for confirmation before deleting a page listed in a bundle', async () => {
    await write('reports/q1.i18n.json', { en: 'reports/q1' });
    await assert.rejects(deletePage(dir, 'reports/q1'), (err) => err.status === 409 && err.extra.references.some((ref) => ref.source === 'reports/q1.i18n'));
    assert.equal(await exists('reports/q1.json'), true);
    await deletePage(dir, 'reports/q1', { confirm: true });
    assert.equal(await exists('reports/q1.json'), false);
  });

  it('rewrites the bundle entries on rename', async () => {
    await write('reports/q1.i18n.json', { en: 'reports/q1', de: 'reports_de/q1' });
    await renamePage(dir, 'reports/q1', 'reports/q2', { confirm: true });
    assert.deepEqual(await read('reports/q1.i18n.json'), { en: 'reports/q2', de: 'reports_de/q1' });
  });

  it('never rewrites the `translationBundle` pointer on rename', async () => {
    await write('reports/q1.i18n.json', { en: 'reports/q1' });
    await write('reports/q1_de.json', node({ props: { translationBundle: 'reports/q1.i18n' } }));
    await renamePage(dir, 'reports/q1', 'reports/q2', { confirm: true });
    assert.equal((await read('reports/q1_de.json')).props.translationBundle, 'reports/q1.i18n');
  });

  it('reports bundle entries to missing pages and dangling bundle pointers', async () => {
    await write('about.i18n.json', { en: 'about', de: 'missing/de' });
    await write('about.json', node({ props: { translationBundle: 'about.i18n' } }));
    await write('orphan.json', node({ props: { translationBundle: 'missing/orphan.i18n' } }));
    await write('garbage.json', node({ props: { translationBundle: 'not a bundle id' } }));
    const broken = await findBrokenReferences(dir);
    assert.deepEqual(broken.find((ref) => ref.target === 'missing/de'), { source: 'about.i18n', kind: 'translation', label: 'de', target: 'missing/de' });
    assert.deepEqual(broken.find((ref) => ref.kind === 'translationBundle'), { source: 'orphan', kind: 'translationBundle', target: 'missing/orphan.i18n' });
    assert.ok(!broken.some((ref) => ref.source === 'garbage'));
    assert.ok(!broken.some((ref) => ref.target === 'about'));
  });
});
