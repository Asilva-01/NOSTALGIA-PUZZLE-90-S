/**
 * Contrato opcional de "versão completa" (compra única).
 * Só é usado quando o produto passa `paywall` no ProductConfig; sem ele
 * (Bible Puzzle, web/GitHub Pages) nada muda no comportamento do app.
 */
export type PaywallStatus = 'loading' | 'ready' | 'purchasing' | 'restoring' | 'unavailable';

export type PaywallNotice = { kind: 'success' | 'info' | 'error'; text: string };

export type PaywallState = {
  unlocked: boolean;
  /** Preço formatado pela loja (ex.: "R$ 9,90"); null enquanto não carregou. */
  price: string | null;
  status: PaywallStatus;
  notice: PaywallNotice | null;
};

export type PaywallController = {
  /** Fases 1..freePhases são grátis; acima disso exigem a compra. */
  readonly freePhases: number;
  getState(): PaywallState;
  subscribe(listener: () => void): () => void;
  purchase(): Promise<void>;
  restore(): Promise<void>;
  dismissNotice(): void;
};

/** true quando a fase exige a compra e ela ainda não foi feita. */
export function isPhasePremiumLocked(
  paywall: Pick<PaywallController, 'freePhases'> | undefined,
  state: Pick<PaywallState, 'unlocked'> | null,
  phaseNumber: number,
): boolean {
  if (!paywall || !state) return false;
  if (state.unlocked) return false;
  return phaseNumber > paywall.freePhases;
}
