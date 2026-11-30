import type { FrequencyRules } from './config.ts';

export type FrequencyState = {
  /** Partidas concluídas no total (persistido). */
  completed: number;
  /** Partidas concluídas desde o último intersticial exibido. */
  sinceLastAd: number;
  /** Horário (ms) do último intersticial; 0 = nunca. */
  lastAdAt: number;
};

export const EMPTY_FREQUENCY: FrequencyState = { completed: 0, sinceLastAd: 0, lastAdAt: 0 };

export function recordCompletion(state: FrequencyState): FrequencyState {
  return { ...state, completed: state.completed + 1, sinceLastAd: state.sinceLastAd + 1 };
}

export function recordAdShown(state: FrequencyState, now: number): FrequencyState {
  return { ...state, sinceLastAd: 0, lastAdAt: now };
}

/**
 * Pode exibir intersticial nesta pausa?
 * - nunca nas primeiras `freeCompletionsBeforeFirstAd` partidas;
 * - no máximo 1 a cada `completionsBetweenAds` partidas;
 * - respeita `minMsBetweenAds` desde o último.
 */
export function canShowInterstitial(state: FrequencyState, now: number, rules: FrequencyRules): boolean {
  if (state.completed <= rules.freeCompletionsBeforeFirstAd) return false;
  if (state.sinceLastAd < rules.completionsBetweenAds) return false;
  if (state.lastAdAt > 0 && now - state.lastAdAt < rules.minMsBetweenAds) return false;
  return true;
}

export type FrequencyStorage = {
  load(): FrequencyState;
  save(state: FrequencyState): void;
};

export function localFrequencyStorage(
  key: string,
  storage: Storage | undefined = globalThis.localStorage,
): FrequencyStorage {
  return {
    load: () => {
      try {
        const raw = storage?.getItem(key);
        if (!raw) return { ...EMPTY_FREQUENCY };
        const parsed = JSON.parse(raw) as Partial<FrequencyState>;
        const num = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0);
        return { completed: num(parsed.completed), sinceLastAd: num(parsed.sinceLastAd), lastAdAt: num(parsed.lastAdAt) };
      } catch {
        return { ...EMPTY_FREQUENCY };
      }
    },
    save: (state) => {
      try {
        storage?.setItem(key, JSON.stringify(state));
      } catch {
        // Sem storage: a contagem recomeça, o que só reduz anúncios.
      }
    },
  };
}
