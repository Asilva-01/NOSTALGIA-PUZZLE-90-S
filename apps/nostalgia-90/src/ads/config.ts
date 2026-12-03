/**
 * Anúncios do Nostalgia no Android (AdMob). Ajuste as regras aqui.
 *
 * Debug: IDs de TESTE oficiais do Google (padrão, sem variáveis).
 * Release: `npm run android:release` injeta os IDs de admob-release.json
 * via VITE_ADMOB_INTERSTITIAL_ID. Ainda dá para sobrescrever por ambiente.
 * O App ID nativo segue a mesma regra no Gradle (teste no debug, real no release).
 */
export type FrequencyRules = {
  /** Nenhum intersticial enquanto o jogador não passar destas partidas concluídas. */
  freeCompletionsBeforeFirstAd: number;
  /** No máximo 1 intersticial a cada N partidas concluídas. */
  completionsBetweenAds: number;
  /** Intervalo mínimo entre dois intersticiais (ms). */
  minMsBetweenAds: number;
};

export const FREQUENCY_RULES: FrequencyRules = {
  freeCompletionsBeforeFirstAd: 3,
  completionsBetweenAds: 3,
  minMsBetweenAds: 3 * 60_000,
};

/** Banner discreto só na tela inicial (nunca durante a partida). Desligado por padrão. */
export const BANNER_ENABLED_DEFAULT = false;

/** IDs de teste oficiais do Google (developers.google.com/admob/android/test-ads). */
export const GOOGLE_TEST_IDS = {
  appId: 'ca-app-pub-3940256099942544~3347511713',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  banner: 'ca-app-pub-3940256099942544/9214589741',
} as const;

export type AdUnitConfig = {
  interstitial: string;
  banner: string;
  bannerEnabled: boolean;
  /** true quando algum ID é de teste: liga o modo de teste do SDK. */
  testing: boolean;
};

const AD_UNIT_PATTERN = /^ca-app-pub-\d{16}\/\d{10}$/;

/** Lê os IDs do ambiente de build; qualquer valor ausente ou inválido cai no ID de teste. */
export function resolveAdUnits(env: Record<string, string | boolean | undefined>): AdUnitConfig {
  const pick = (value: unknown, fallback: string) =>
    typeof value === 'string' && AD_UNIT_PATTERN.test(value.trim()) ? value.trim() : fallback;
  const interstitial = pick(env.VITE_ADMOB_INTERSTITIAL_ID, GOOGLE_TEST_IDS.interstitial);
  const banner = pick(env.VITE_ADMOB_BANNER_ID, GOOGLE_TEST_IDS.banner);
  const flag = env.VITE_ADMOB_BANNER_ENABLED;
  const bannerEnabled = flag === undefined || flag === '' ? BANNER_ENABLED_DEFAULT : flag === 'true' || flag === true;
  const testing =
    interstitial === GOOGLE_TEST_IDS.interstitial || (bannerEnabled && banner === GOOGLE_TEST_IDS.banner);
  return { interstitial, banner, bannerEnabled, testing };
}
