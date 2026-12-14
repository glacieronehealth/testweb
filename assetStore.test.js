import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { kindOf, listAssets, normalizeMeta } from './assetStore.js';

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
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'fraenk-assets-'));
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
