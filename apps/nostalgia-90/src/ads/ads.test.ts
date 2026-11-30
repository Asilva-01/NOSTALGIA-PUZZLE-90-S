import { afterEach, describe, expect, it, vi } from 'vitest';
import { FREQUENCY_RULES, GOOGLE_TEST_IDS, resolveAdUnits, type FrequencyRules } from './config.ts';
import { createAdsController, INTERSTITIAL_EVENTS, type AdMobLike, type ConsentInfo } from './controller.ts';
import {
  canShowInterstitial,
  EMPTY_FREQUENCY,
  localFrequencyStorage,
  recordAdShown,
  recordCompletion,
  type FrequencyState,
  type FrequencyStorage,
} from './frequency.ts';
import { createNostalgiaAds, shouldShowAds } from './index.ts';

const RULES: FrequencyRules = { freeCompletionsBeforeFirstAd: 3, completionsBetweenAds: 3, minMsBetweenAds: 0 };
const TEST_UNITS = resolveAdUnits({});

function completions(n: number, start: FrequencyState = EMPTY_FREQUENCY): FrequencyState {
  let s = start;
  for (let i = 0; i < n; i += 1) s = recordCompletion(s);
  return s;
}

function memoryStorage(initial: FrequencyState = EMPTY_FREQUENCY): FrequencyStorage & { value: FrequencyState } {
  const box = { value: initial, load: () => box.value, save: (s: FrequencyState) => void (box.value = s) };
  return box;
}

type MockOptions = {
  consent?: Partial<ConsentInfo>;
  afterForm?: Partial<ConsentInfo>;
  prepareFails?: boolean;
  showFails?: boolean;
  /** Simula o usuário fechando o anúncio logo após abrir. */
  autoDismiss?: boolean;
  initFails?: boolean;
};

function mockAdMob(opts: MockOptions = {}) {
  const listeners = new Map<string, (...args: unknown[]) => void>();
  const consent: ConsentInfo = {
    status: 'NOT_REQUIRED',
    isConsentFormAvailable: false,
    canRequestAds: true,
    privacyOptionsRequirementStatus: 'NOT_REQUIRED',
    ...opts.consent,
  };
  const admob = {
    requestConsentInfo: vi.fn(async () => consent),
    showConsentForm: vi.fn(async () => ({ ...consent, ...opts.afterForm })),
    showPrivacyOptionsForm: vi.fn(async () => {}),
    initialize: vi.fn(async () => {
      if (opts.initFails) throw new Error('init');
    }),
    prepareInterstitial: vi.fn(async () => {
      if (opts.prepareFails) throw new Error('no fill');
      return {};
    }),
    showInterstitial: vi.fn(async () => {
      if (opts.showFails) throw new Error('show');
      listeners.get(INTERSTITIAL_EVENTS.showed)?.();
      if (opts.autoDismiss !== false) queueMicrotask(() => listeners.get(INTERSTITIAL_EVENTS.dismissed)?.());
    }),
    showBanner: vi.fn(async () => {}),
    hideBanner: vi.fn(async () => {}),
    resumeBanner: vi.fn(async () => {}),
    addListener: vi.fn(async (name: string, fn: (...args: unknown[]) => void) => {
      listeners.set(name, fn);
      return { remove: () => void listeners.delete(name) };
    }),
  } satisfies AdMobLike;
  return admob;
}

async function setup(opts: MockOptions & { stored?: FrequencyState; rules?: FrequencyRules; bannerEnabled?: boolean } = {}) {
  const admob = mockAdMob(opts);
  const storage = memoryStorage(opts.stored);
  const controller = createAdsController({
    admob,
    units: { ...TEST_UNITS, bannerEnabled: opts.bannerEnabled ?? false },
    rules: opts.rules ?? RULES,
    storage,
    showTimeoutMs: 50,
    dismissTimeoutMs: 200,
  });
  await controller.ready;
  return { admob, storage, controller };
}

async function finishPhases(controller: Awaited<ReturnType<typeof setup>>['controller'], n: number) {
  const calls: number[] = [];
  for (let i = 0; i < n; i += 1) {
    controller.onPuzzleCompleted?.({ phaseNumber: i + 1 });
    await new Promise((r) => setTimeout(r, 0));
    await controller.onBreak?.();
    calls.push(i + 1);
    await new Promise((r) => setTimeout(r, 0));
  }
  return calls;
}

afterEach(() => {
  vi.useRealTimers();
});

describe('regra de frequência', () => {
  it('constantes padrão: nada nas 3 primeiras, 1 a cada 3, intervalo mínimo', () => {
    expect(FREQUENCY_RULES).toEqual({ freeCompletionsBeforeFirstAd: 3, completionsBetweenAds: 3, minMsBetweenAds: 180_000 });
  });

  it('nunca nas 3 primeiras partidas', () => {
    expect(canShowInterstitial(completions(1), 0, RULES)).toBe(false);
    expect(canShowInterstitial(completions(2), 0, RULES)).toBe(false);
    expect(canShowInterstitial(completions(3), 0, RULES)).toBe(false);
    expect(canShowInterstitial(completions(4), 0, RULES)).toBe(true);
  });

  it('no máximo 1 a cada 3 partidas', () => {
    const afterAd = recordAdShown(completions(4), 1000);
    expect(canShowInterstitial(completions(1, afterAd), 1000, RULES)).toBe(false);
    expect(canShowInterstitial(completions(2, afterAd), 1000, RULES)).toBe(false);
    expect(canShowInterstitial(completions(3, afterAd), 1000, RULES)).toBe(true);
  });

  it('respeita o intervalo mínimo de tempo', () => {
    const rules = { ...RULES, minMsBetweenAds: 60_000 };
    const s = completions(3, recordAdShown(completions(4), 10_000));
    expect(canShowInterstitial(s, 69_999, rules)).toBe(false);
    expect(canShowInterstitial(s, 70_000, rules)).toBe(true);
  });

  it('controlador: 10 partidas seguidas → anúncios só na 4ª, 7ª e 10ª', async () => {
    const { admob, controller, storage } = await setup();
    const shownAt: number[] = [];
    admob.showInterstitial.mockImplementation(async () => {
      shownAt.push(storage.value.completed);
      admob.addListener.mock.calls.find(([name]) => name === INTERSTITIAL_EVENTS.showed)?.[1]();
      queueMicrotask(() => admob.addListener.mock.calls.find(([name]) => name === INTERSTITIAL_EVENTS.dismissed)?.[1]());
    });
    await finishPhases(controller, 10);
    expect(shownAt).toEqual([4, 7, 10]);
    expect(storage.value.completed).toBe(10);
    expect(storage.value.sinceLastAd).toBe(0);
  });

  it('contagem persiste entre aberturas do app', async () => {
    const { controller, admob } = await setup({ stored: completions(3) });
    await finishPhases(controller, 1);
    expect(admob.showInterstitial).toHaveBeenCalledTimes(1);
  });

  it('localFrequencyStorage tolera lixo no storage', () => {
    const data = new Map<string, string>([['k', '{bad json']]);
    const fake = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    } as unknown as Storage;
    const store = localFrequencyStorage('k', fake);
    expect(store.load()).toEqual(EMPTY_FREQUENCY);
    store.save(completions(2));
    expect(store.load().completed).toBe(2);
  });
});

describe('plataforma e IDs', () => {
  it('web nunca tem anúncio (nem carrega o plugin)', () => {
    const load = vi.fn();
    expect(shouldShowAds({ isNative: false, platform: 'web' })).toBe(false);
    expect(createNostalgiaAds({ isNative: false, platform: 'web' }, load)).toBeUndefined();
    expect(createNostalgiaAds()).toBeUndefined();
    expect(load).not.toHaveBeenCalled();
  });

  it('só Android nativo', () => {
    expect(shouldShowAds({ isNative: true, platform: 'android' })).toBe(true);
    expect(shouldShowAds({ isNative: true, platform: 'ios' })).toBe(false);
  });

  it('sem configuração usa os IDs de teste do Google e banner desligado', () => {
    expect(resolveAdUnits({})).toEqual({
      interstitial: GOOGLE_TEST_IDS.interstitial,
      banner: GOOGLE_TEST_IDS.banner,
      bannerEnabled: false,
      testing: true,
    });
    expect(GOOGLE_TEST_IDS.appId).toBe('ca-app-pub-3940256099942544~3347511713');
  });

  it('IDs reais do ambiente desligam o modo teste; inválidos caem no teste', () => {
    const real = resolveAdUnits({ VITE_ADMOB_INTERSTITIAL_ID: 'ca-app-pub-1234567890123456/1234567890' });
    expect(real).toMatchObject({ interstitial: 'ca-app-pub-1234567890123456/1234567890', testing: false });
    expect(resolveAdUnits({ VITE_ADMOB_INTERSTITIAL_ID: 'lixo' }).interstitial).toBe(GOOGLE_TEST_IDS.interstitial);
    expect(resolveAdUnits({ VITE_ADMOB_BANNER_ENABLED: 'true' }).bannerEnabled).toBe(true);
  });
});

describe('consentimento (UMP)', () => {
  it('pede consentimento antes de iniciar o SDK', async () => {
    const { admob, controller } = await setup({
      consent: { status: 'REQUIRED', isConsentFormAvailable: true, canRequestAds: false },
      afterForm: { status: 'OBTAINED', canRequestAds: true, privacyOptionsRequirementStatus: 'REQUIRED' },
    });
    expect(admob.showConsentForm).toHaveBeenCalledTimes(1);
    const consentOrder = admob.showConsentForm.mock.invocationCallOrder[0] ?? 0;
    const initOrder = admob.initialize.mock.invocationCallOrder[0] ?? 0;
    expect(consentOrder).toBeLessThan(initOrder);
    expect(controller.status()).toBe('ready');
    expect(controller.privacy?.isAvailable()).toBe(true);
  });

  it('sem consentimento: não inicia o SDK nem pede anúncio, e o jogo segue', async () => {
    const { admob, controller } = await setup({
      consent: { status: 'REQUIRED', isConsentFormAvailable: true, canRequestAds: false },
      afterForm: { canRequestAds: false },
    });
    expect(controller.status()).toBe('no-consent');
    expect(admob.initialize).not.toHaveBeenCalled();
    await finishPhases(controller, 6);
    expect(admob.prepareInterstitial).not.toHaveBeenCalled();
    expect(admob.showInterstitial).not.toHaveBeenCalled();
  });

  it('entrada Privacidade abre o formulário e respeita revogação', async () => {
    const { admob, controller } = await setup({ consent: { privacyOptionsRequirementStatus: 'REQUIRED' } });
    expect(controller.privacy?.isAvailable()).toBe(true);
    admob.requestConsentInfo.mockResolvedValueOnce({
      status: 'OBTAINED',
      canRequestAds: false,
      privacyOptionsRequirementStatus: 'REQUIRED',
    });
    await controller.privacy?.open();
    expect(admob.showPrivacyOptionsForm).toHaveBeenCalledTimes(1);
    expect(controller.status()).toBe('no-consent');
  });

  it('fora da UE/sem exigência, Privacidade fica oculta', async () => {
    const { controller } = await setup();
    expect(controller.privacy?.isAvailable()).toBe(false);
  });
});

describe('falhas nunca bloqueiam o jogo', () => {
  it('sem anúncio carregado, onBreak resolve na hora', async () => {
    const { admob, controller } = await setup({ prepareFails: true, stored: completions(10) });
    await expect(controller.onBreak?.()).resolves.toBeUndefined();
    expect(admob.showInterstitial).not.toHaveBeenCalled();
  });

  it('falha ao exibir resolve e não conta como anúncio exibido', async () => {
    const { controller, storage } = await setup({ showFails: true, stored: completions(10) });
    await controller.onBreak?.();
    expect(storage.value.lastAdAt).toBe(0);
  });

  it('SDK que não responde cai no timeout', async () => {
    const admob = mockAdMob();
    admob.showInterstitial.mockImplementation(() => new Promise<void>(() => {}));
    const controller = createAdsController({
      admob,
      units: TEST_UNITS,
      rules: RULES,
      storage: memoryStorage(completions(10)),
      showTimeoutMs: 20,
    });
    await controller.ready;
    const started = Date.now();
    await controller.onBreak?.();
    expect(Date.now() - started).toBeLessThan(1000);
  });

  it('erro na inicialização: status failed e onBreak segue', async () => {
    const { controller } = await setup({ initFails: true });
    expect(controller.status()).toBe('failed');
    await expect(controller.onBreak?.()).resolves.toBeUndefined();
  });

  it('banner (se ligado) só na tela inicial', async () => {
    const { admob, controller } = await setup({ bannerEnabled: true });
    controller.onRouteChange?.('home');
    controller.onRouteChange?.('play');
    await Promise.resolve();
    expect(admob.showBanner).toHaveBeenCalledTimes(1);
    expect(admob.hideBanner).toHaveBeenCalledTimes(1);
  });

  it('banner desligado por padrão: nunca chama showBanner', async () => {
    const { admob, controller } = await setup();
    controller.onRouteChange?.('home');
    expect(admob.showBanner).not.toHaveBeenCalled();
  });
});
