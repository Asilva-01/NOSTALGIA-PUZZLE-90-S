import type { PaywallController, PaywallNotice, PaywallState } from '@puzzle-universe/shared-ui';

export type StoreOutcome = { kind: 'ok' } | { kind: 'cancelled' } | { kind: 'error'; message: string };

/** Adaptador mínimo da loja (implementado com cordova-plugin-purchase; nos testes, um mock). */
export type BillingStore = {
  init(handlers: { onOwned: () => void; onPrice: (price: string | null) => void }): Promise<StoreOutcome>;
  purchase(): Promise<StoreOutcome>;
  restore(): Promise<StoreOutcome>;
};

export type FlagStorage = {
  get(): boolean;
  set(value: boolean): void;
};

export function localFlagStorage(key: string, storage: Storage | undefined = globalThis.localStorage): FlagStorage {
  return {
    get: () => {
      try {
        return storage?.getItem(key) === '1';
      } catch {
        return false;
      }
    },
    set: (value) => {
      try {
        if (value) storage?.setItem(key, '1');
        else storage?.removeItem(key);
      } catch {
        // Sem storage: a compra volta via restauração na próxima abertura.
      }
    },
  };
}

export const MESSAGES = {
  unlocked: 'Versão completa liberada. Obrigado!',
  restored: 'Compra restaurada. Todas as fases estão liberadas.',
  nothingToRestore: 'Nenhuma compra encontrada nesta conta Google.',
  cancelled: 'Compra cancelada. Nada foi cobrado.',
  pending: 'Pagamento em processamento. Assim que o Google Play confirmar, as fases são liberadas.',
  unavailable: 'Não foi possível conectar ao Google Play agora. Tente de novo mais tarde.',
  purchaseError: (message: string) => `Não foi possível concluir a compra (${message}). Tente de novo.`,
  restoreError: (message: string) => `Não foi possível restaurar a compra (${message}).`,
} as const;

export type PaywallControllerHandle = PaywallController & {
  /** Resolve depois de inicializar a loja e restaurar a compra (abertura do app). */
  readonly ready: Promise<void>;
};

/**
 * Máquina de estado do desbloqueio. Regras:
 * - o flag `unlocked` persiste localmente e nunca é revogado no aparelho;
 * - ao abrir, inicializa a loja e restaura as compras em silêncio;
 * - a compra só libera quando a loja confirma (onOwned), nunca no clique.
 */
export function createPaywallController(options: {
  store: BillingStore;
  storage: FlagStorage;
  freePhases: number;
}): PaywallControllerHandle {
  const { store, storage, freePhases } = options;
  const listeners = new Set<() => void>();
  let state: PaywallState = {
    unlocked: storage.get(),
    price: null,
    status: 'loading',
    notice: null,
  };
  let storeReady = false;

  const set = (patch: Partial<PaywallState>) => {
    state = { ...state, ...patch };
    for (const listener of listeners) listener();
  };
  const notice = (kind: PaywallNotice['kind'], text: string): PaywallNotice => ({ kind, text });

  const markOwned = () => {
    if (state.unlocked) return;
    storage.set(true);
    set({ unlocked: true, notice: notice('success', MESSAGES.unlocked) });
  };

  const ready = (async () => {
    let outcome: StoreOutcome;
    try {
      outcome = await store.init({
        onOwned: markOwned,
        onPrice: (price) => set({ price }),
      });
    } catch (error) {
      outcome = { kind: 'error', message: errorText(error) };
    }
    if (outcome.kind !== 'ok') {
      set({ status: 'unavailable' });
      return;
    }
    storeReady = true;
    try {
      await store.restore();
    } catch {
      // Restauração silenciosa na abertura: falha não bloqueia o jogo.
    }
    set({ status: 'ready' });
  })();

  const controller: PaywallControllerHandle = {
    freePhases,
    ready,
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dismissNotice: () => {
      if (state.notice) set({ notice: null });
    },
    purchase: async () => {
      if (state.unlocked || state.status === 'purchasing' || state.status === 'restoring') return;
      if (!storeReady) {
        set({ notice: notice('error', MESSAGES.unavailable) });
        return;
      }
      set({ status: 'purchasing', notice: null });
      let outcome: StoreOutcome;
      try {
        outcome = await store.purchase();
      } catch (error) {
        outcome = { kind: 'error', message: errorText(error) };
      }
      if (outcome.kind === 'cancelled') {
        set({ status: 'ready', notice: notice('info', MESSAGES.cancelled) });
      } else if (outcome.kind === 'error') {
        set({ status: 'ready', notice: notice('error', MESSAGES.purchaseError(outcome.message)) });
      } else if (state.unlocked) {
        set({ status: 'ready' });
      } else {
        set({ status: 'ready', notice: notice('info', MESSAGES.pending) });
      }
    },
    restore: async () => {
      if (state.status === 'purchasing' || state.status === 'restoring') return;
      if (!storeReady) {
        set({ notice: notice('error', MESSAGES.unavailable) });
        return;
      }
      set({ status: 'restoring', notice: null });
      let outcome: StoreOutcome;
      try {
        outcome = await store.restore();
      } catch (error) {
        outcome = { kind: 'error', message: errorText(error) };
      }
      if (outcome.kind === 'error') {
        set({ status: 'ready', notice: notice('error', MESSAGES.restoreError(outcome.message)) });
      } else if (state.unlocked) {
        set({ status: 'ready', notice: notice('success', MESSAGES.restored) });
      } else {
        set({ status: 'ready', notice: notice('info', MESSAGES.nothingToRestore) });
      }
    },
  };
  return controller;
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}
