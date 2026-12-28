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
import { after, before, describe, it } from 'node:test';
import { folderFor, kindOf, listAssets, normalizeMeta, sanitizeFilename, storeAsset } from './assetStore.js';

describe('kindOf', () => {
  it('maps allowed extensions case-insensitively and rejects the rest', () => {
    assert.equal(kindOf('a.JPG'), 'image');
    assert.equal(kindOf('a.svg'), 'image');
    assert.equal(kindOf('a.mp4'), 'video');
    assert.equal(kindOf('a.pdf'), 'document');
    assert.equal(kindOf('a.docx'), null);
    assert.equal(kindOf('a.json'), null);
    assert.equal(kindOf('noextension'), null);
  });
});

describe('normalizeMeta', () => {
  it('keeps known fields with the right types only', () => {
    assert.deepEqual(normalizeMeta({ title: ' T ', alt: 5, keywords: ['a', '', 7, ' b '], other: 1 }), {
      title: 'T',
      alt: undefined,
      description: undefined,
      keywords: ['a', 'b'],
    });
    assert.deepEqual(normalizeMeta(null), {});
  });
});

describe('listAssets', () => {
  let dir;

  before(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sped-assets-'));
    const may = path.join(dir, 'uploads', '2026', '05');
    const dec = path.join(dir, 'uploads', '2026', '12');
    await fs.mkdir(may, { recursive: true });
    await fs.mkdir(dec, { recursive: true });
    await fs.mkdir(path.join(dir, 'uploads', 'misc'), { recursive: true });
    await fs.writeFile(path.join(may, 'old.pdf'), 'x');
    await fs.writeFile(path.join(dec, 'b.jpg'), 'x');
    await fs.writeFile(path.join(dec, 'b.json'), JSON.stringify({ filename: 'b.jpg', description: 'Fruit', keywords: ['food'] }));
    await fs.writeFile(path.join(dec, 'a.png'), 'x');
    await fs.writeFile(path.join(dec, 'broken.json'), '{');
    await fs.writeFile(path.join(dec, 'notes.txt'), 'x');
    await fs.writeFile(path.join(dir, 'uploads', 'misc', 'ignored.jpg'), 'x');
  });

  after(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  it('lists allowed files newest folder first, with sidecar metadata, tolerating missing and broken sidecars', async () => {
    const assets = await listAssets(dir);
    assert.deepEqual(
      assets.map((a) => a.path),
      ['uploads/2026/12/a.png', 'uploads/2026/12/b.jpg', 'uploads/2026/05/old.pdf'],
    );
    const b = assets[1];
    assert.equal(b.kind, 'image');
    assert.equal(b.description, 'Fruit');
    assert.deepEqual(b.keywords, ['food']);
    assert.equal(assets[0].description, undefined);
  });

  it('returns an empty list if there is no asset folder', async () => {
    assert.deepEqual(await listAssets(path.join(dir, 'nope')), []);
  });
});

describe('sanitizeFilename', () => {
  it('keeps safe names and cleans the rest', () => {
    assert.equal(sanitizeFilename('photo.JPG'), 'photo.jpg');
    assert.equal(sanitizeFilename('Mein Bild (1) é.png'), 'Mein-Bild-1-e.png');
    assert.equal(sanitizeFilename('../../etc/x.jpg'), 'x.jpg');
    assert.equal(sanitizeFilename('..\\..\\win.jpg'), 'win.jpg');
    assert.equal(sanitizeFilename('.hidden.jpg'), 'hidden.jpg');
  });

  it('rejects disallowed types and empty names', () => {
    assert.equal(sanitizeFilename('a.docx'), null);
    assert.equal(sanitizeFilename('a.json'), null);
    assert.equal(sanitizeFilename('.jpg'), null);
    assert.equal(sanitizeFilename('---.png'), null);
  });
});

describe('folderFor', () => {
  it('uses UTC with a two-digit month', () => {
    assert.deepEqual(folderFor(new Date('2026-12-31T23:30:00-07:00')), { year: '2027', month: '01' });
    assert.deepEqual(folderFor(new Date('2026-03-05T12:00:00Z')), { year: '2026', month: '03' });
  });
});

describe('storeAsset', () => {
  let dir;
  const now = new Date('2026-03-05T12:00:00Z');

  before(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sped-store-'));
  });

  after(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  it('writes file and sidecar, and the result shows up in listAssets', async () => {
    const asset = await storeAsset(dir, {
      name: 'My Photo.PNG', data: Buffer.from('x'), now,
      meta: { title: 'T', description: 'D', keywords: ['a'], ignored: 1 },
    });
    assert.equal(asset.path, 'uploads/2026/03/My-Photo.png');
    const sidecar = JSON.parse(await fs.readFile(path.join(dir, 'uploads/2026/03/My-Photo.json'), 'utf8'));
    assert.deepEqual(sidecar, { filename: 'My-Photo.png', title: 'T', description: 'D', keywords: ['a'] });
    assert.deepEqual((await listAssets(dir)).map((a) => a.path), [asset.path]);
  });

  it('refuses to overwrite a file or a sidecar', async () => {
    await assert.rejects(storeAsset(dir, { name: 'My Photo.png', data: Buffer.from('y'), now }), { code: 'EEXIST' });
    await assert.rejects(storeAsset(dir, { name: 'My Photo.jpg', data: Buffer.from('y'), now }), { code: 'EEXIST' });
    assert.equal((await fs.readdir(path.join(dir, 'uploads/2026/03'))).length, 2);
  });

  it('rejects disallowed names', async () => {
    await assert.rejects(storeAsset(dir, { name: 'x.exe', data: Buffer.from('y'), now }), { code: 'EINVAL' });
  });
});
