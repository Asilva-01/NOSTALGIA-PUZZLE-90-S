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

describe('catálogo lote 4 (Fliperama pelo mundo, só Nostalgia)', () => {
  it('anexa 12 cenários originais depois das 48 anteriores, válidos e distintos', () => {
    const result = validateCatalogJson(loadCatalogFile(nostalgia), {
      minEntries: 25,
      warnBelow: 200,
      catalogPath: nostalgia,
    });
    expect(result.issues.filter((issue) => issue.level === 'error')).toEqual([]);
    const puzzles = result.catalog?.puzzles ?? [];
    expect(puzzles).toHaveLength(60);
    const arcade = puzzles.slice(48);
    expect(arcade.every((puzzle) => puzzle.id.startsWith('arcade-'))).toBe(true);
    expect(puzzles.slice(0, 48).some((puzzle) => puzzle.id.startsWith('arcade-'))).toBe(false);
    expect(new Set(puzzles.map((puzzle) => puzzle.image.hash)).size).toBe(60);
    arcade.forEach((puzzle, index) => {
      expect(puzzle.collection).toBe('Fliperama pelo mundo');
      expect(puzzle.defaultPieceCount).toBe(64);
      expect(puzzle.difficulty).toBe('expert');
      expect(puzzle.unlock).toEqual({ type: 'phase', phase: 97 + index });
      expect(puzzle.license).toMatchObject({ type: 'original', source: LICENSE_ORIGIN_PHRASE, date: '2026-12-07' });
      expect(puzzle.image.width).toBe(1152);
      expect(puzzle.image.height).toBe(864);
      const src = resolve(dirname(nostalgia), puzzle.image.src);
      expect(createHash('sha256').update(readFileSync(src)).digest('hex')).toBe(puzzle.image.hash);
      expect(statSync(src).size).toBeLessThanOrEqual(350 * 1024);
    });
  });

  it('Bible continua com 25 artes e sem nenhum cenário do Fliperama pelo mundo', () => {
    const raw = loadCatalogFile(bible) as { puzzles: Array<{ id: string }> };
    expect(raw.puzzles).toHaveLength(25);
    expect(raw.puzzles.some((puzzle) => puzzle.id.startsWith('arcade-'))).toBe(false);
  });
});
