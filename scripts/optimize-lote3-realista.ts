import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { COLLECTION, FIRST_PHASE, LICENSE_DATE, LICENSE_ORIGIN, LOTE3_ENTRIES } from './lote3-realista-entries.ts';

/**
 * Lote 3 (realista retrô, só Nostalgia): JPG 1152x864 → WebP (grande, 800, thumb) + hash,
 * anexado ao fim do catálogo sem tocar nos lotes 1 e 2.
 * Uso: LOTE3_SRC=/caminho/da/pasta npm run assets:optimize:lote3
 */
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const sourceRoot = resolve(process.env.LOTE3_SRC ?? '/workspace/nostalgia-lote-realista');
const MAX_LARGE_BYTES = 350 * 1024;

const sha256 = (buffer: Buffer) => createHash('sha256').update(buffer).digest('hex');

async function encodeWebp(input: string, width: number, quality: number): Promise<Buffer> {
  return sharp(input).resize({ width, withoutEnlargement: true }).webp({ quality, effort: 6 }).toBuffer();
}

async function encodeLarge(input: string): Promise<{ buffer: Buffer; quality: number }> {
  let quality = 84;
  let buffer = await encodeWebp(input, 1600, quality);
  while (buffer.length > MAX_LARGE_BYTES && quality > 68) {
    quality -= 4;
    buffer = await encodeWebp(input, 1600, quality);
  }
  return { buffer, quality };
}

function write(path: string, buffer: Buffer): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, buffer);
}

const catalogPath = resolve(root, 'assets/nostalgia/catalog.json');
const catalog = JSON.parse(readFileSync(catalogPath, 'utf8')) as { puzzles: Array<{ id: string }> };
const lote3Ids = new Set(LOTE3_ENTRIES.map((entry) => entry.id));
const later = catalog.puzzles.filter((puzzle) => puzzle.id.startsWith('arcade-')); // lote 4, preservado
const kept = catalog.puzzles.filter((puzzle) => !lote3Ids.has(puzzle.id) && !puzzle.id.startsWith('arcade-'));
if (kept.length !== 25) throw new Error(`Esperava 25 entradas anteriores, achei ${kept.length}`);

let sourceBytes = 0;
let outBytes = 0;
const incoming = [];
for (const [index, entry] of LOTE3_ENTRIES.entries()) {
  const input = resolve(sourceRoot, entry.file);
  sourceBytes += statSync(input).size;
  const outDir = resolve(root, 'assets/nostalgia/images');
  const { buffer: large, quality } = await encodeLarge(input);
  const medium = await encodeWebp(input, 800, 82);
  const thumb = await encodeWebp(input, 320, 82);
  const meta = await sharp(large).metadata();
  write(resolve(outDir, `${entry.id}.webp`), large);
  write(resolve(outDir, `${entry.id}-800.webp`), medium);
  write(resolve(outDir, `${entry.id}-thumb.webp`), thumb);
  outBytes += large.length + medium.length + thumb.length;
  const phase = FIRST_PHASE + index;
  incoming.push({
    id: entry.id,
    name: entry.name,
    collection: COLLECTION,
    description: entry.description,
    recommendedLevel: phase,
    difficulty: 'expert',
    defaultPieceCount: 64,
    unlock: { type: 'phase', phase },
    license: {
      author: 'Puzzle Universe',
      license: 'CC BY 4.0',
      source: LICENSE_ORIGIN,
      date: LICENSE_DATE,
      type: 'original',
    },
    image: {
      src: `images/${entry.id}.webp`,
      srcMedium: `images/${entry.id}-800.webp`,
      thumbnail: `images/${entry.id}-thumb.webp`,
      width: meta.width ?? 1152,
      height: meta.height ?? 864,
      hash: sha256(large),
    },
  });
  const kb = (n: number) => `${(n / 1024).toFixed(1)} KB`;
  console.log(`${entry.id} q=${quality} ${meta.width}x${meta.height} large=${kb(large.length)} medium=${kb(medium.length)} thumb=${kb(thumb.length)}`);
}
catalog.puzzles = [...kept, ...incoming, ...later];
writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
console.log(`origem JPG: ${(sourceBytes / 1024 / 1024).toFixed(2)} MB → WebP (3 variantes): ${(outBytes / 1024 / 1024).toFixed(2)} MB`);
