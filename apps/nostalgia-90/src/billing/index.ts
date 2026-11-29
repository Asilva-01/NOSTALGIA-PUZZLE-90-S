import { Capacitor } from '@capacitor/core';
import type { PaywallController } from '@puzzle-universe/shared-ui';
import { createCdvBillingStore, type CdvPurchaseGlobal } from './cdv-store.ts';
import { FREE_PHASES, UNLOCK_PRODUCT_ID, UNLOCK_STORAGE_KEY } from './constants.ts';
import {
  createPaywallController,
  localFlagStorage,
  type BillingStore,
  type StoreOutcome,
} from './paywall-controller.ts';

export { FREE_PHASES, UNLOCK_PRODUCT_ID } from './constants.ts';

type PlatformInfo = { isNative: boolean; platform: string };

/** Paywall só no app nativo Android; na web (GitHub Pages) tudo segue liberado. */
export function shouldUsePaywall(info: PlatformInfo): boolean {
  return info.isNative && info.platform === 'android';
}

const DEVICE_READY_TIMEOUT_MS = 8000;

/** Espera o cordova-plugin-purchase aparecer em window.CdvPurchase (após deviceready). */
function waitForCdvPurchase(win: Window & { CdvPurchase?: CdvPurchaseGlobal }): Promise<CdvPurchaseGlobal | null> {
  if (win.CdvPurchase) return Promise.resolve(win.CdvPurchase);
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(win.CdvPurchase ?? null), DEVICE_READY_TIMEOUT_MS);
    document.addEventListener(
      'deviceready',
      () => {
        clearTimeout(timer);
        resolve(win.CdvPurchase ?? null);
      },
      { once: true },
    );
  });
}

/** BillingStore que só resolve a loja real quando o plugin estiver pronto. */
function lazyCdvStore(): BillingStore {
  let inner: BillingStore | null = null;
  const unavailable: StoreOutcome = { kind: 'error', message: 'Google Play indisponível' };
  return {
    async init(handlers) {
      const cdv = await waitForCdvPurchase(window);
      if (!cdv) return unavailable;
      inner = createCdvBillingStore(cdv, UNLOCK_PRODUCT_ID);
      return inner.init(handlers);
    },
    purchase: () => (inner ? inner.purchase() : Promise.resolve(unavailable)),
    restore: () => (inner ? inner.restore() : Promise.resolve(unavailable)),
  };
}

export function createNostalgiaPaywall(
  info: PlatformInfo = { isNative: Capacitor.isNativePlatform(), platform: Capacitor.getPlatform() },
): PaywallController | undefined {
  if (!shouldUsePaywall(info)) return undefined;
  return createPaywallController({
    store: lazyCdvStore(),
    storage: localFlagStorage(UNLOCK_STORAGE_KEY),
    freePhases: FREE_PHASES,
  });
}
