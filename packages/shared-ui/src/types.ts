import type { Catalog, CatalogEntry } from '@puzzle-universe/content-manager';
import type { PieceCount } from '@puzzle-universe/puzzle-engine';
import type { PaywallController } from './paywall.ts';

export type ThemeName = 'nostalgia' | 'bible';

export type ProductConfig = {
  appId: string;
  theme: ThemeName;
  name: string;
  shortName: string;
  tagline: string;
  catalog: Catalog;
  assetUrl: (relativePath: string) => string;
  /** Opcional: compra única que libera as fases acima de `freePhases`. Ausente = tudo liberado (comportamento atual). */
  paywall?: PaywallController;
};

export type PlayTarget = {
  puzzle: CatalogEntry;
  pieceCount: PieceCount;
  phaseId: string | null;
  seed: number;
};
