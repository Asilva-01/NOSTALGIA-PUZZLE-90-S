import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { LICENSE_ORIGIN_PHRASE } from '../src/schema.ts';
import { loadCatalogFile, validateCatalogJson } from '../src/validate.ts';

const root = resolve(fileURLToPath(new URL('../../..', import.meta.url)));
const nostalgia = resolve(root, 'assets/nostalgia/catalog.json');
const bible = resolve(root, 'assets/bible/catalog.json');

describe('catálogo lote 3 (realista retrô, só Nostalgia)', () => {
  it('anexa 23 artes realistas depois das 25 anteriores, válidas e distintas', () => {
    const result = validateCatalogJson(loadCatalogFile(nostalgia), {
      minEntries: 25,
      warnBelow: 200,
      catalogPath: nostalgia,
    });
    expect(result.issues.filter((issue) => issue.level === 'error')).toEqual([]);
    const puzzles = result.catalog?.puzzles ?? [];
    expect(puzzles).toHaveLength(60);
    const realista = puzzles.slice(25, 48);
    expect(realista.every((puzzle) => puzzle.id.startsWith('realista-'))).toBe(true);
    expect(puzzles.slice(0, 25).some((puzzle) => puzzle.id.startsWith('realista-'))).toBe(false);
    const hashes = new Set(puzzles.map((puzzle) => puzzle.image.hash));
    expect(hashes.size).toBe(60);
    realista.forEach((puzzle, index) => {
      expect(puzzle.collection).toBe('Retrô realista');
      expect(puzzle.defaultPieceCount).toBe(64);
      expect(puzzle.difficulty).toBe('expert');
      expect(puzzle.unlock).toEqual({ type: 'phase', phase: 51 + index });
      expect(puzzle.license).toMatchObject({ type: 'original', source: LICENSE_ORIGIN_PHRASE, date: '2026-11-29' });
      expect(puzzle.image.width).toBe(1152);
      expect(puzzle.image.height).toBe(864);
      const src = resolve(dirname(nostalgia), puzzle.image.src);
      expect(createHash('sha256').update(readFileSync(src)).digest('hex')).toBe(puzzle.image.hash);
      expect(statSync(src).size).toBeLessThanOrEqual(350 * 1024);
    });
  });

  it('Bible continua com 25 artes e sem nenhuma realista', () => {
    const raw = loadCatalogFile(bible) as { puzzles: Array<{ id: string }> };
    expect(raw.puzzles).toHaveLength(25);
    expect(raw.puzzles.some((puzzle) => puzzle.id.startsWith('realista-'))).toBe(false);
  });
});
