import { Capacitor } from '@capacitor/core';
import type { AppHooks } from '@puzzle-universe/shared-ui';
import { FREQUENCY_RULES, resolveAdUnits } from './config.ts';
import { createAdsController, type AdMobLike } from './controller.ts';
import { localFrequencyStorage } from './frequency.ts';

export type PlatformInfo = { isNative: boolean; platform: string };

/** Anúncios só no app nativo Android; na web (GitHub Pages) não há anúncio. */
export function shouldShowAds(info: PlatformInfo): boolean {
  return info.isNative && info.platform === 'android';
}

const FREQUENCY_KEY = 'nostalgia-90:ads-frequency';

/**
 * Cria os ganchos de anúncio. O plugin é carregado com import() dinâmico para
 * não entrar no caminho da versão web.
 */
export function createNostalgiaAds(
  info: PlatformInfo = { isNative: Capacitor.isNativePlatform(), platform: Capacitor.getPlatform() },
  loadAdMob: () => Promise<AdMobLike> = async () =>
    (await import('@capacitor-community/admob')).AdMob as unknown as AdMobLike,
): AppHooks | undefined {
  if (!shouldShowAds(info)) return undefined;
  const units = resolveAdUnits(import.meta.env);
  let controller: ReturnType<typeof createAdsController> | null = null;
  const listeners = new Set<() => void>();
  const started = loadAdMob()
    .then((admob) => {
      controller = createAdsController({
        admob,
        units,
        rules: FREQUENCY_RULES,
        storage: localFrequencyStorage(FREQUENCY_KEY),
      });
      controller.privacy?.subscribe(() => listeners.forEach((listener) => listener()));
      void controller.ready.then(() => listeners.forEach((listener) => listener()));
      return controller;
    })
    .catch(() => null);
  void started;
  return {
    onRouteChange: (route) => controller?.onRouteChange?.(route),
    onPuzzleCompleted: (payload) => controller?.onPuzzleCompleted?.(payload),
    onBreak: async () => {
      await controller?.onBreak?.();
    },
    privacy: {
      isAvailable: () => controller?.privacy?.isAvailable() ?? false,
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      open: async () => {
        await controller?.privacy?.open();
      },
    },
  };
}
