import { describe, expect, it } from 'vitest';
import {
  bandsFromPhases,
  buildPhaseTable,
  gridForPieceCount,
  nextPlayablePhase,
  PHASE_BANDS,
} from '@puzzle-universe/puzzle-engine';
import catalog from '../../../assets/nostalgia/catalog.json';
import { buildNostalgiaPhases, effectivePieceCount, nostalgiaCampaign } from './campaign.ts';

const ids = (catalog as { puzzles: Array<{ id: string }> }).puzzles.map((puzzle) => puzzle.id);
const classicIds = ids.slice(0, 25);
const realistaIds = ids.slice(25, 48);
const arcadeIds = ids.slice(48);

describe('campanha do Nostalgia', () => {
  const phases = buildNostalgiaPhases(ids);

  it('mantém as fases 1–50 idênticas à tabela anterior', () => {
    const before = buildPhaseTable(classicIds).slice(0, 50);
    expect(phases.slice(0, 50)).toEqual(before);
  });

  it('acrescenta 46 fases: 51–73 com 64 peças e 74–96 com 100, nas artes realistas', () => {
    expect(phases).toHaveLength(120);
    const realista = realistaIds;
    expect(realista).toHaveLength(23);
    expect(phases.slice(50, 73).map((phase) => phase.puzzleId)).toEqual(realista);
    expect(phases.slice(73, 96).map((phase) => phase.puzzleId)).toEqual(realista);
    expect(new Set(phases.slice(50, 73).map((phase) => phase.pieceCount))).toEqual(new Set([64]));
    expect(new Set(phases.slice(73, 96).map((phase) => phase.pieceCount))).toEqual(new Set([100]));
    expect(bandsFromPhases(phases)).toEqual([
      { from: 1, to: 10, pieceCount: 12 },
      { from: 11, to: 25, pieceCount: 24 },
      { from: 26, to: 50, pieceCount: 48 },
      { from: 51, to: 73, pieceCount: 64 },
      { from: 74, to: 96, pieceCount: 100 },
      { from: 97, to: 108, pieceCount: 64 },
      { from: 109, to: 120, pieceCount: 100 },
    ]);
  });

  it('pacote Fliperama pelo mundo: 12 cenários nas fases 97–108 (64 peças) e 109–120 (100 peças)', () => {
    expect(arcadeIds).toHaveLength(12);
    expect(arcadeIds.every((id) => id.startsWith('arcade-'))).toBe(true);
    expect(phases.slice(96, 108).map((phase) => phase.puzzleId)).toEqual(arcadeIds);
    expect(phases.slice(108, 120).map((phase) => phase.puzzleId)).toEqual(arcadeIds);
    expect(new Set(phases.slice(96, 108).map((phase) => phase.pieceCount))).toEqual(new Set([64]));
    expect(new Set(phases.slice(108).map((phase) => phase.pieceCount))).toEqual(new Set([100]));
  });

  it('avança da fase 50 para a 51 , da 73 para a 74, da 96 para a 97 e da 108 para a 109 (64 e 100 jogáveis)', () => {
    const at = (n: number) => phases[n - 1]!;
    expect(nextPlayablePhase(at(50), phases, nostalgiaCampaign.playableCounts)?.number).toBe(51);
    expect(nextPlayablePhase(at(73), phases, nostalgiaCampaign.playableCounts)?.number).toBe(74);
    expect(nextPlayablePhase(at(96), phases, nostalgiaCampaign.playableCounts)?.number).toBe(97);
    expect(nextPlayablePhase(at(108), phases, nostalgiaCampaign.playableCounts)?.number).toBe(109);
    expect(nextPlayablePhase(at(120), phases, nostalgiaCampaign.playableCounts)).toBeNull();
    // Sem a campanha (padrão do motor), 64/100 não avançam: comportamento do Bible inalterado.
    expect(nextPlayablePhase(at(50), phases)).toBeNull();
  });

  it('100 peças vira 81 só em telas estreitas (menor lado < 380 px)', () => {
    expect(effectivePieceCount(100, { width: 360, height: 640 })).toBe(81);
    expect(effectivePieceCount(100, { width: 640, height: 360 })).toBe(81);
    expect(effectivePieceCount(100, { width: 375, height: 667 })).toBe(81);
    expect(effectivePieceCount(100, { width: 390, height: 844 })).toBe(100);
    expect(effectivePieceCount(100, { width: 412, height: 915 })).toBe(100);
    expect(effectivePieceCount(64, { width: 360, height: 640 })).toBe(64);
    expect(effectivePieceCount(24, { width: 320, height: 480 })).toBe(24);
  });

  it('grades 8×8, 9×9 e 10×10 para 64, 81 e 100', () => {
    expect(gridForPieceCount(64, 4 / 3)).toEqual({ cols: 8, rows: 8 });
    expect(gridForPieceCount(81, 4 / 3)).toEqual({ cols: 9, rows: 9 });
    expect(gridForPieceCount(100, 4 / 3)).toEqual({ cols: 10, rows: 10 });
  });

  it('a tabela padrão do motor (Bible) não mudou', () => {
    expect(PHASE_BANDS.map((band) => band.pieceCount)).toEqual([12, 24, 48, 72, 96, 150, 200]);
    expect(buildPhaseTable(classicIds)).toHaveLength(200);
  });
});
