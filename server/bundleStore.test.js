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
import { PageStoreError } from './pageStore.js';
import { listBundles, saveBundle } from './bundleStore.js';

let dir;
const write = (rel, data) => fs.mkdir(path.dirname(path.join(dir, rel)), { recursive: true }).then(() => fs.writeFile(path.join(dir, rel), JSON.stringify(data)));
const read = async (rel) => JSON.parse(await fs.readFile(path.join(dir, rel), 'utf8'));
const rejects = (promise, status) => assert.rejects(promise, (err) => err instanceof PageStoreError && err.status === status);

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sped-bundles-'));
  await write('sped.json', { home: 'main' });
  await write('main.json', { id: 'n', type: 'section', children: [] });
  await write('pages/about.json', { id: 'n', type: 'section', children: [] });
});

afterEach(() => fs.rm(dir, { recursive: true, force: true }));

describe('bundleStore', () => {
  it('lists only translation bundles', async () => {
    await write('pages/about.i18n.json', { en: 'pages/about' });
    await write('other/de.i18n.json', { de: 'other' });
    await write('sped.i18n.json', { en: 'main' }); // 'sped' is not a valid id segment
    await write('pages/UPPER.i18n.json', { en: 'pages/about' });
    assert.deepEqual(await listBundles(dir), ['other/de.i18n', 'pages/about.i18n']);
  });

  it('creates bundles, also in new folders, and overwrites them', async () => {
    await saveBundle(dir, 'pages/about.i18n', { en: 'pages/about', de: 'pages_de/about' });
    assert.deepEqual(await read('pages/about.i18n.json'), { en: 'pages/about', de: 'pages_de/about' });
    // Upsert: the same action overwrites, no 409.
    await saveBundle(dir, 'pages/about.i18n', { en: 'pages/about' });
    assert.deepEqual(await read('pages/about.i18n.json'), { en: 'pages/about' });
    // No existence check on the entries.
    await saveBundle(dir, 'pages/soon.i18n', { en: 'pages/soon', fr: 'pages_fr/soon' });
    assert.equal(await fs.access(path.join(dir, 'pages_fr/soon.json')).then(() => true, () => false), false);
  });

  it('keeps the entry order and the file format of pages', async () => {
    await saveBundle(dir, 'a.i18n', { de: 'x', en: 'y' });
    assert.equal((await fs.readFile(path.join(dir, 'a.i18n.json'), 'utf8')).endsWith('}\n'), true);
    const text = await fs.readFile(path.join(dir, 'a.i18n.json'), 'utf8');
    assert.ok(text.indexOf('de') < text.indexOf('en'));
  });

  it('refuses invalid bundle ids, content, and entries', async () => {
    await rejects(saveBundle(dir, 'pages/about', { en: 'x' }), 400);
    await rejects(saveBundle(dir, '../evil.i18n', { en: 'x' }), 400);
    await rejects(saveBundle(dir, 'A.i18n', { en: 'x' }), 400);
    for (const content of [undefined, null, 5, 'x', []]) {
      await rejects(saveBundle(dir, 'a.i18n', content), 400);
    }
    for (const content of [{ en: 5 }, { '': 'x' }, { en: '../x' }, { en: '' }, { en: 'sped' }]) {
      await rejects(saveBundle(dir, 'a.i18n', content), 400);
    }
  });

  it('allows an empty bundle', async () => {
    await saveBundle(dir, 'a.i18n', {});
    assert.deepEqual(await read('a.i18n.json'), {});
  });
});
