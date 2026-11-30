import type { Catalog, CatalogEntry } from '@puzzle-universe/content-manager';
import type { PhaseDefinition, PieceCount } from '@puzzle-universe/puzzle-engine';
import type { AppHooks } from './hooks.ts';

export type ThemeName = 'nostalgia' | 'bible';

export type ProductConfig = {
  appId: string;
  theme: ThemeName;
  name: string;
  shortName: string;
  tagline: string;
  catalog: Catalog;
  assetUrl: (relativePath: string) => string;
  /** Opcional (ex.: anúncios no Android). Ausente = comportamento atual. */
  hooks?: AppHooks;
  /** Opcional: campanha própria do produto. Ausente = tabela padrão do motor (comportamento atual). */
  campaign?: ProductCampaign;
};

export type ProductCampaign = {
  buildPhases: (puzzleIds: string[]) => PhaseDefinition[];
  /** Contagens jogáveis na campanha (avanço automático para a próxima fase). */
  playableCounts: readonly PieceCount[];
  /** Texto da seção "Níveis". */
  levelsText: string;
  /** Texto da seção "Campanha". */
  summary: string;
  /** Ajusta a contagem ao tamanho da tela (ex.: 100 → 81 em celular estreito). */
  effectivePieceCount?: (count: PieceCount, view: { width: number; height: number }) => PieceCount;
};

export type PlayTarget = {
  puzzle: CatalogEntry;
  pieceCount: PieceCount;
  phaseId: string | null;
  seed: number;
};
