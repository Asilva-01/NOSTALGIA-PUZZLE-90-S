import type { BillingStore, StoreOutcome } from './paywall-controller.ts';

/*
 * Tipos mínimos do cordova-plugin-purchase (v13) que usamos. Evitamos o
 * `store.d.ts` global do plugin para não poluir o typecheck do monorepo.
 */
export type CdvError = { isError: true; code: number; message: string };
export type CdvTransaction = {
  state: string;
  products: Array<{ id: string }>;
  finish(): Promise<void>;
};
export type CdvReceipt = { transactions: CdvTransaction[] };
export type CdvOffer = { order(): Promise<CdvError | undefined> };
export type CdvProduct = {
  id: string;
  owned: boolean;
  pricing?: { price: string };
  getOffer(): CdvOffer | undefined;
};
export type CdvWhen = {
  approved(cb: (transaction: CdvTransaction) => void): CdvWhen;
  finished(cb: (transaction: CdvTransaction) => void): CdvWhen;
  productUpdated(cb: (product: CdvProduct) => void): CdvWhen;
  receiptUpdated(cb: (receipt: CdvReceipt) => void): CdvWhen;
};
export type CdvStore = {
  register(products: Array<{ id: string; type: string; platform: string }>): void;
  when(): CdvWhen;
  error(cb: (error: CdvError) => void): void;
  initialize(platforms: string[]): Promise<CdvError[]>;
  get(id: string, platform?: string): CdvProduct | undefined;
  owned(id: string): boolean;
  restorePurchases(): Promise<CdvError | undefined>;
};
export type CdvPurchaseGlobal = {
  store: CdvStore;
  ProductType: { NON_CONSUMABLE: string };
  Platform: { GOOGLE_PLAY: string };
  ErrorCode: { PAYMENT_CANCELLED: number };
  TransactionState: { FINISHED: string };
};

/**
 * Loja Google Play via cordova-plugin-purchase, validação só no aparelho.
 * `unlock_full` é NON_CONSUMABLE: `transaction.finish()` faz o acknowledge
 * (nunca consume), e a compra só conta depois de reconhecida (FINISHED).
 */
export function createCdvBillingStore(cdv: CdvPurchaseGlobal, productId: string): BillingStore {
  const { store } = cdv;
  const platform = cdv.Platform.GOOGLE_PLAY;
  const hasProduct = (transaction: CdvTransaction) =>
    transaction.products.some((item) => item.id === productId);

  return {
    async init({ onOwned, onPrice }) {
      store.register([{ id: productId, type: cdv.ProductType.NON_CONSUMABLE, platform }]);
      store
        .when()
        .approved((transaction) => {
          if (hasProduct(transaction)) void transaction.finish();
        })
        .finished((transaction) => {
          if (hasProduct(transaction)) onOwned();
        })
        .productUpdated((product) => {
          if (product.id !== productId) return;
          onPrice(product.pricing?.price ?? null);
          if (product.owned) onOwned();
        })
        .receiptUpdated((receipt) => {
          const owned = receipt.transactions.some(
            (transaction) => hasProduct(transaction) && transaction.state === cdv.TransactionState.FINISHED,
          );
          if (owned) onOwned();
        });
      store.error(() => {
        // Erros são tratados pelo retorno de order()/restorePurchases().
      });
      const errors = await store.initialize([platform]);
      const product = store.get(productId, platform);
      if (product?.pricing?.price) onPrice(product.pricing.price);
      if (store.owned(productId)) onOwned();
      if (errors.length > 0 && !product) {
        return { kind: 'error', message: errors[0]?.message ?? 'falha ao iniciar a loja' };
      }
      return { kind: 'ok' };
    },
    async purchase(): Promise<StoreOutcome> {
      const offer = store.get(productId, platform)?.getOffer();
      if (!offer) return { kind: 'error', message: 'produto indisponível na loja' };
      return toOutcome(cdv, await offer.order());
    },
    async restore(): Promise<StoreOutcome> {
      return toOutcome(cdv, await store.restorePurchases());
    },
  };
}

function toOutcome(cdv: CdvPurchaseGlobal, error: CdvError | undefined): StoreOutcome {
  if (!error) return { kind: 'ok' };
  if (error.code === cdv.ErrorCode.PAYMENT_CANCELLED) return { kind: 'cancelled' };
  return { kind: 'error', message: error.message };
}
