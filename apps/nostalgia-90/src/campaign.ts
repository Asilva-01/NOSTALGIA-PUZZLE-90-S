import { buildPhaseTableFromSegments, type PieceCount } from '@puzzle-universe/puzzle-engine';
import type { ProductCampaign } from '@puzzle-universe/shared-ui';

/** Primeiras artes (lotes 1 e 2): fases 1–25 e a repetição com 48 peças (26–50). */
export const CLASSIC_COUNT = 25;
/** Lote realista: fases 51–73 com 64 peças e 74–96 com as mesmas artes em 100 peças. */
export const REALISTA_PREFIX = 'realista-';
/** Fliperama pelo mundo (lote 4): fases 97–108 com 64 peças e 109–120 com as mesmas artes em 100 peças. */
export const ARCADE_PREFIX = 'arcade-';

/** Abaixo desta largura (menor lado, CSS px: 360/375), as fases de 100 peças são montadas com 81 (9×9). */
export const NARROW_SCREEN_MAX_WIDTH = 380;
export const NARROW_SCREEN_CAP: Partial<Record<PieceCount, PieceCount>> = { 100: 81 };

export function buildNostalgiaPhases(puzzleIds: string[]) {
  const classic = puzzleIds
    .filter((id) => !id.startsWith(REALISTA_PREFIX) && !id.startsWith(ARCADE_PREFIX))
    .slice(0, CLASSIC_COUNT);
  const realista = puzzleIds.filter((id) => id.startsWith(REALISTA_PREFIX));
  const arcade = puzzleIds.filter((id) => id.startsWith(ARCADE_PREFIX));
  return buildPhaseTableFromSegments([
    { pieceCount: 12, puzzleIds: classic.slice(0, 10) },
    { pieceCount: 24, puzzleIds: classic.slice(10, 25) },
    { pieceCount: 48, puzzleIds: classic },
    { pieceCount: 64, puzzleIds: realista },
    { pieceCount: 100, puzzleIds: realista },
    { pieceCount: 64, puzzleIds: arcade },
    { pieceCount: 100, puzzleIds: arcade },
  ]);
}

export function effectivePieceCount(count: PieceCount, view: { width: number; height: number }): PieceCount {
  const shortSide = Math.min(view.width, view.height);
  if (shortSide < NARROW_SCREEN_MAX_WIDTH) return NARROW_SCREEN_CAP[count] ?? count;
  return count;
}

export const nostalgiaCampaign: ProductCampaign = {
  buildPhases: buildNostalgiaPhases,
  playableCounts: [12, 24, 48, 64, 81, 100],
  levelsText:
    'Fases 1 a 10 com 12 peças e 11 a 25 com 24 peças, uma arte diferente por fase. Depois vêm as artes realistas retrô, com 64 e 100 peças, e o pacote Fliperama pelo mundo, com cenários em pixel art, também com 64 e 100 peças.',
  summary:
    '1–10 com 12 peças, 11–25 com 24, 26–50 repetem as artes com 48, 51–73 trazem as artes realistas com 64 e 74–96 repetem essas artes com 100 peças, 97–108 trazem os cenários Fliperama pelo mundo com 64 e 109–120 os repetem com 100 peças (81 em celulares estreitos). Dá para repetir fase já aberta.',
  effectivePieceCount,
};
