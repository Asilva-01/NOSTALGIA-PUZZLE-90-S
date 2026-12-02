/**
 * Ganchos opcionais do produto (ex.: anúncios do Nostalgia no Android).
 * Sem `hooks` no ProductConfig (Bible Puzzle, web) o app se comporta como antes.
 */
export type AppRouteName = 'home' | 'play' | 'complete' | 'failed';

export type PrivacyEntry = {
  /** true quando o formulário de privacidade precisa estar acessível (UMP). */
  isAvailable(): boolean;
  subscribe(listener: () => void): () => void;
  open(): Promise<void>;
};

export type AppHooks = {
  onRouteChange?: (route: AppRouteName) => void;
  /** Uma partida terminou (phaseNumber null = prática fora da campanha). */
  onPuzzleCompleted?: (info: { phaseNumber: number | null }) => void;
  /** Pausa natural ao sair da tela de conclusão; pode exibir um anúncio. Erros e demora são ignorados. */
  onBreak?: () => Promise<void>;
  /** Entrada "Privacidade" nas configurações. */
  privacy?: PrivacyEntry;
};

/** Tempo máximo que a navegação espera por onBreak antes de seguir mesmo assim. */
export const BREAK_TIMEOUT_MS = 60_000;

/** Executa `next` depois do onBreak (se houver), sem nunca travar a navegação. */
export function runAfterBreak(hooks: AppHooks | undefined, next: () => void, timeoutMs = BREAK_TIMEOUT_MS): void {
  const onBreak = hooks?.onBreak;
  if (!onBreak) {
    next();
    return;
  }
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    next();
  };
  const timer = setTimeout(go, timeoutMs);
  try {
    onBreak().then(go, go);
  } catch {
    go();
  }
}
