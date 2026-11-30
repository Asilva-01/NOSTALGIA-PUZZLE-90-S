import type { AppHooks, AppRouteName } from '@puzzle-universe/shared-ui';
import type { AdUnitConfig, FrequencyRules } from './config.ts';
import { canShowInterstitial, recordAdShown, recordCompletion, type FrequencyStorage } from './frequency.ts';

/*
 * Subconjunto do plugin @capacitor-community/admob usado aqui (facilita o mock nos testes).
 */
export type ConsentInfo = {
  status: 'NOT_REQUIRED' | 'OBTAINED' | 'REQUIRED' | 'UNKNOWN';
  isConsentFormAvailable?: boolean;
  canRequestAds: boolean;
  privacyOptionsRequirementStatus: 'NOT_REQUIRED' | 'REQUIRED' | 'UNKNOWN';
};
export type ListenerHandle = { remove: () => Promise<void> | void };
export type AdMobLike = {
  requestConsentInfo(options?: { tagForUnderAgeOfConsent?: boolean }): Promise<ConsentInfo>;
  showConsentForm(): Promise<ConsentInfo>;
  showPrivacyOptionsForm(): Promise<void>;
  initialize(options?: {
    initializeForTesting?: boolean;
    tagForChildDirectedTreatment?: boolean;
    tagForUnderAgeOfConsent?: boolean;
    maxAdContentRating?: string;
  }): Promise<void>;
  prepareInterstitial(options: { adId: string; isTesting?: boolean }): Promise<unknown>;
  showInterstitial(): Promise<void>;
  showBanner(options: { adId: string; isTesting?: boolean; adSize?: string; position?: string; margin?: number }): Promise<void>;
  hideBanner(): Promise<void>;
  resumeBanner(): Promise<void>;
  addListener(eventName: string, listener: (...args: unknown[]) => void): Promise<ListenerHandle>;
};

export const INTERSTITIAL_EVENTS = {
  showed: 'interstitialAdShowed',
  dismissed: 'interstitialAdDismissed',
  failedToShow: 'interstitialAdFailedToShow',
} as const;

export type AdsStatus = 'starting' | 'ready' | 'no-consent' | 'failed';

export type AdsControllerOptions = {
  admob: AdMobLike;
  units: AdUnitConfig;
  rules: FrequencyRules;
  storage: FrequencyStorage;
  now?: () => number;
  /** Quanto esperar a SDK confirmar que o intersticial abriu antes de desistir (ms). */
  showTimeoutMs?: number;
  /** Teto para esperar o usuário fechar o anúncio (ms). */
  dismissTimeoutMs?: number;
  maxAdContentRating?: string;
};

export type AdsController = AppHooks & {
  readonly ready: Promise<void>;
  status(): AdsStatus;
  interstitialLoaded(): boolean;
};

/**
 * Fluxo: UMP (consentimento) → initialize → pré-carrega intersticial.
 * Nada aqui pode travar ou quebrar o jogo: toda falha vira "sem anúncio".
 */
export function createAdsController(options: AdsControllerOptions): AdsController {
  const { admob, units, rules, storage } = options;
  const now = options.now ?? Date.now;
  const showTimeoutMs = options.showTimeoutMs ?? 4000;
  const dismissTimeoutMs = options.dismissTimeoutMs ?? 120_000;
  let status: AdsStatus = 'starting';
  let loaded = false;
  let loading = false;
  let privacyRequired = false;
  let freq = storage.load();
  let waiter: { onShowed: () => void; onClosed: () => void } | null = null;
  const privacyListeners = new Set<() => void>();

  const setPrivacy = (info: ConsentInfo) => {
    const next = info.privacyOptionsRequirementStatus === 'REQUIRED';
    if (next !== privacyRequired) {
      privacyRequired = next;
      for (const listener of privacyListeners) listener();
    }
  };

  const preload = async () => {
    if (status !== 'ready' || loaded || loading) return;
    loading = true;
    try {
      await admob.prepareInterstitial({ adId: units.interstitial, isTesting: units.testing });
      loaded = true;
    } catch {
      loaded = false; // tenta de novo na próxima partida concluída
    } finally {
      loading = false;
    }
  };

  const showBanner = async () => {
    if (!units.bannerEnabled || status !== 'ready') return;
    try {
      await admob.showBanner({
        adId: units.banner,
        isTesting: units.testing,
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
      });
    } catch {
      // Banner é opcional.
    }
  };

  const ready = (async () => {
    try {
      let info = await admob.requestConsentInfo({ tagForUnderAgeOfConsent: false });
      if (info.status === 'REQUIRED' && info.isConsentFormAvailable) {
        info = await admob.showConsentForm();
      }
      setPrivacy(info);
      if (!info.canRequestAds) {
        status = 'no-consent';
        return;
      }
      await admob.initialize({
        initializeForTesting: units.testing,
        tagForChildDirectedTreatment: false,
        tagForUnderAgeOfConsent: false,
        maxAdContentRating: options.maxAdContentRating ?? 'ParentalGuidance',
      });
      await admob.addListener(INTERSTITIAL_EVENTS.showed, () => waiter?.onShowed());
      await admob.addListener(INTERSTITIAL_EVENTS.dismissed, () => waiter?.onClosed());
      await admob.addListener(INTERSTITIAL_EVENTS.failedToShow, () => waiter?.onClosed());
      status = 'ready';
      await preload();
    } catch {
      status = 'failed';
    }
  })();

  const onBreak = async (): Promise<void> => {
    if (status !== 'ready' || !loaded) {
      void preload();
      return;
    }
    if (!canShowInterstitial(freq, now(), rules)) return;
    loaded = false;
    await new Promise<void>((resolve) => {
      let finished = false;
      let timer = setTimeout(() => finish(), showTimeoutMs);
      const finish = () => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        waiter = null;
        resolve();
      };
      waiter = {
        onShowed: () => {
          freq = recordAdShown(freq, now());
          storage.save(freq);
          clearTimeout(timer);
          timer = setTimeout(() => finish(), dismissTimeoutMs);
        },
        onClosed: finish,
      };
      admob.showInterstitial().catch(finish);
    });
    void preload();
  };

  return {
    ready,
    status: () => status,
    interstitialLoaded: () => loaded,
    onPuzzleCompleted: () => {
      freq = recordCompletion(freq);
      storage.save(freq);
      void preload();
    },
    onBreak,
    onRouteChange: (route: AppRouteName) => {
      if (!units.bannerEnabled || status !== 'ready') return;
      if (route === 'home') void showBanner();
      else void admob.hideBanner().catch(() => {});
    },
    privacy: {
      isAvailable: () => privacyRequired,
      subscribe: (listener) => {
        privacyListeners.add(listener);
        return () => {
          privacyListeners.delete(listener);
        };
      },
      open: async () => {
        try {
          await admob.showPrivacyOptionsForm();
          const info = await admob.requestConsentInfo({ tagForUnderAgeOfConsent: false });
          setPrivacy(info);
          if (!info.canRequestAds) {
            status = 'no-consent';
            loaded = false;
            await admob.hideBanner().catch(() => {});
          }
        } catch {
          // Se o formulário falhar, o jogo segue.
        }
      },
    },
  };
}
