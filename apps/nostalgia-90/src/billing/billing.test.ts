import { describe, expect, it, vi } from 'vitest';
import { isPhasePremiumLocked } from '../../../../packages/shared-ui/src/paywall.ts';
import {
  createCdvBillingStore,
  type CdvError,
  type CdvProduct,
  type CdvPurchaseGlobal,
  type CdvReceipt,
  type CdvTransaction,
  type CdvWhen,
} from './cdv-store.ts';
import { FREE_PHASES, UNLOCK_PRODUCT_ID } from './constants.ts';
import { createNostalgiaPaywall, shouldUsePaywall } from './index.ts';
import {
  createPaywallController,
  localFlagStorage,
  MESSAGES,
  type FlagStorage,
} from './paywall-controller.ts';

const CANCELLED = 6777006;

/** Mock do cordova-plugin-purchase com o mínimo que o adaptador usa. */
function mockCdv(options: { price?: string; initErrors?: CdvError[]; alreadyOwned?: boolean } = {}) {
  const handlers: {
    approved?: (t: CdvTransaction) => void;
    finished?: (t: CdvTransaction) => void;
    productUpdated?: (p: CdvProduct) => void;
    receiptUpdated?: (r: CdvReceipt) => void;
  } = {};
  const when: CdvWhen = {
    approved: (cb) => ((handlers.approved = cb), when),
    finished: (cb) => ((handlers.finished = cb), when),
    productUpdated: (cb) => ((handlers.productUpdated = cb), when),
    receiptUpdated: (cb) => ((handlers.receiptUpdated = cb), when),
  };
  const finishCalls: string[] = [];
  const makeTransaction = (state = 'approved'): CdvTransaction => {
    const transaction: CdvTransaction = {
      state,
      products: [{ id: UNLOCK_PRODUCT_ID }],
      finish: vi.fn(async () => {
        finishCalls.push('finish');
        transaction.state = 'finished';
        handlers.finished?.(transaction);
      }),
    };
    return transaction;
  };
  let nextOrder: CdvError | undefined | 'approve' = 'approve';
  let restoreTransactions: CdvTransaction[] = options.alreadyOwned ? [makeTransaction('finished')] : [];
  const product: CdvProduct = {
    id: UNLOCK_PRODUCT_ID,
    owned: false,
    pricing: options.price ? { price: options.price } : undefined,
    getOffer: () => ({
      order: async () => {
        if (nextOrder === 'approve') {
          handlers.approved?.(makeTransaction('approved'));
          return undefined;
        }
        return nextOrder;
      },
    }),
  };
  const register = vi.fn();
  const restorePurchases = vi.fn(async () => {
    handlers.receiptUpdated?.({ transactions: restoreTransactions });
    for (const t of restoreTransactions) if (t.state === 'approved') handlers.approved?.(t);
    return undefined;
  });
  const cdv: CdvPurchaseGlobal = {
    store: {
      register,
      when: () => when,
      error: () => {},
      initialize: async () => options.initErrors ?? [],
      get: (id) => (id === UNLOCK_PRODUCT_ID && !options.initErrors?.length ? product : undefined),
      owned: () => false,
      restorePurchases,
    },
    ProductType: { NON_CONSUMABLE: 'non consumable' },
    Platform: { GOOGLE_PLAY: 'android-playstore' },
    ErrorCode: { PAYMENT_CANCELLED: CANCELLED },
    TransactionState: { FINISHED: 'finished' },
  };
  return {
    cdv,
    register,
    restorePurchases,
    finishCalls,
    setNextOrder: (value: CdvError | undefined | 'approve') => {
      nextOrder = value;
    },
    setRestoreTransactions: (states: string[]) => {
      restoreTransactions = states.map((s) => makeTransaction(s));
    },
  };
}

function memoryStorage(initial = false): FlagStorage & { value: boolean } {
  const box = {
    value: initial,
    get: () => box.value,
    set: (v: boolean) => {
      box.value = v;
    },
  };
  return box;
}

function setup(options: Parameters<typeof mockCdv>[0] & { stored?: boolean } = {}) {
  const mock = mockCdv(options);
  const storage = memoryStorage(options.stored ?? false);
  const controller = createPaywallController({
    store: createCdvBillingStore(mock.cdv, UNLOCK_PRODUCT_ID),
    storage,
    freePhases: FREE_PHASES,
  });
  return { mock, storage, controller };
}

describe('limite grátis', () => {
  it('fases 1–10 grátis e 11+ bloqueadas sem a compra', () => {
    expect(FREE_PHASES).toBe(10);
    const paywall = { freePhases: FREE_PHASES };
    expect(isPhasePremiumLocked(paywall, { unlocked: false }, 1)).toBe(false);
    expect(isPhasePremiumLocked(paywall, { unlocked: false }, 10)).toBe(false);
    expect(isPhasePremiumLocked(paywall, { unlocked: false }, 11)).toBe(true);
    expect(isPhasePremiumLocked(paywall, { unlocked: false }, 200)).toBe(true);
  });

  it('com a compra nada fica bloqueado', () => {
    expect(isPhasePremiumLocked({ freePhases: FREE_PHASES }, { unlocked: true }, 11)).toBe(false);
  });

  it('sem paywall (web, Bible) nada fica bloqueado', () => {
    expect(isPhasePremiumLocked(undefined, null, 11)).toBe(false);
    expect(isPhasePremiumLocked(undefined, { unlocked: false }, 150)).toBe(false);
  });
});

describe('plataforma', () => {
  it('web nunca tem paywall', () => {
    expect(shouldUsePaywall({ isNative: false, platform: 'web' })).toBe(false);
    expect(createNostalgiaPaywall({ isNative: false, platform: 'web' })).toBeUndefined();
  });

  it('só Android nativo usa paywall', () => {
    expect(shouldUsePaywall({ isNative: true, platform: 'android' })).toBe(true);
    expect(shouldUsePaywall({ isNative: true, platform: 'ios' })).toBe(false);
  });

  it('no ambiente de teste (não nativo) o padrão é sem paywall', () => {
    expect(createNostalgiaPaywall()).toBeUndefined();
  });
});

describe('controlador de desbloqueio', () => {
  it('registra unlock_full como não consumível no Google Play e mostra o preço', async () => {
    const { mock, controller } = setup({ price: 'R$ 9,90' });
    await controller.ready;
    expect(mock.register).toHaveBeenCalledWith([
      { id: 'unlock_full', type: 'non consumable', platform: 'android-playstore' },
    ]);
    expect(controller.getState()).toMatchObject({ price: 'R$ 9,90', status: 'ready', unlocked: false });
  });

  it('restaura as compras ao abrir o app', async () => {
    const { mock, controller, storage } = setup({ alreadyOwned: true });
    await controller.ready;
    expect(mock.restorePurchases).toHaveBeenCalledTimes(1);
    expect(controller.getState().unlocked).toBe(true);
    expect(storage.value).toBe(true);
  });

  it('flag salvo libera na hora, mesmo antes da loja responder', () => {
    const { controller } = setup({ stored: true });
    expect(controller.getState().unlocked).toBe(true);
  });

  it('compra aprovada → acknowledge (finish) → unlocked persistido', async () => {
    const { mock, controller, storage } = setup();
    await controller.ready;
    const seen: boolean[] = [];
    controller.subscribe(() => seen.push(controller.getState().unlocked));
    await controller.purchase();
    expect(mock.finishCalls).toEqual(['finish']);
    expect(controller.getState()).toMatchObject({
      unlocked: true,
      status: 'ready',
      notice: { kind: 'success', text: MESSAGES.unlocked },
    });
    expect(storage.value).toBe(true);
    expect(seen).toContain(true);
  });

  it('cancelar não libera e avisa', async () => {
    const { mock, controller, storage } = setup();
    await controller.ready;
    mock.setNextOrder({ isError: true, code: CANCELLED, message: 'cancelled' });
    await controller.purchase();
    expect(controller.getState()).toMatchObject({
      unlocked: false,
      status: 'ready',
      notice: { kind: 'info', text: MESSAGES.cancelled },
    });
    expect(storage.value).toBe(false);
  });

  it('erro na compra não libera e mostra erro', async () => {
    const { mock, controller } = setup();
    await controller.ready;
    mock.setNextOrder({ isError: true, code: 6777003, message: 'falha' });
    await controller.purchase();
    expect(controller.getState().unlocked).toBe(false);
    expect(controller.getState().notice).toEqual({ kind: 'error', text: MESSAGES.purchaseError('falha') });
  });

  it('pagamento pendente (order ok sem aprovação) não libera', async () => {
    const { mock, controller } = setup();
    await controller.ready;
    mock.setNextOrder(undefined);
    await controller.purchase();
    expect(controller.getState().unlocked).toBe(false);
    expect(controller.getState().notice?.text).toBe(MESSAGES.pending);
  });

  it('botão Restaurar compra libera quando a conta tem a compra', async () => {
    const { mock, controller } = setup();
    await controller.ready;
    mock.setRestoreTransactions(['finished']);
    await controller.restore();
    expect(controller.getState()).toMatchObject({ unlocked: true, notice: { kind: 'success', text: MESSAGES.restored } });
  });

  it('restaurar compra aprovada e não reconhecida faz o acknowledge', async () => {
    const { mock, controller } = setup();
    await controller.ready;
    mock.setRestoreTransactions(['approved']);
    await controller.restore();
    expect(mock.finishCalls).toEqual(['finish']);
    expect(controller.getState().unlocked).toBe(true);
  });

  it('restaurar sem compra avisa e continua bloqueado', async () => {
    const { controller } = setup();
    await controller.ready;
    await controller.restore();
    expect(controller.getState()).toMatchObject({
      unlocked: false,
      notice: { kind: 'info', text: MESSAGES.nothingToRestore },
    });
  });

  it('loja indisponível: estado unavailable e compra mostra erro', async () => {
    const { controller } = setup({ initErrors: [{ isError: true, code: 6777001, message: 'setup' }] });
    await controller.ready;
    expect(controller.getState().status).toBe('unavailable');
    await controller.purchase();
    expect(controller.getState().unlocked).toBe(false);
    expect(controller.getState().notice).toEqual({ kind: 'error', text: MESSAGES.unavailable });
  });
});

describe('localFlagStorage', () => {
  it('grava e lê o flag', () => {
    const data = new Map<string, string>();
    const fake = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    } as unknown as Storage;
    const flag = localFlagStorage('k', fake);
    expect(flag.get()).toBe(false);
    flag.set(true);
    expect(flag.get()).toBe(true);
  });
});
