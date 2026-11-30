import { describe, expect, it, vi } from 'vitest';
import { runAfterBreak } from '../src/hooks.ts';

describe('runAfterBreak', () => {
  it('sem ganchos (Bible, web) navega na hora, de forma síncrona', () => {
    const next = vi.fn();
    runAfterBreak(undefined, next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('espera o onBreak terminar', async () => {
    const next = vi.fn();
    let release: () => void = () => {};
    runAfterBreak({ onBreak: () => new Promise<void>((r) => (release = r)) }, next);
    await Promise.resolve();
    expect(next).not.toHaveBeenCalled();
    release();
    await Promise.resolve();
    await Promise.resolve();
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('onBreak que rejeita ou lança não bloqueia', async () => {
    const a = vi.fn();
    runAfterBreak({ onBreak: () => Promise.reject(new Error('x')) }, a);
    const b = vi.fn();
    runAfterBreak({ onBreak: () => { throw new Error('y'); } }, b);
    await Promise.resolve();
    await Promise.resolve();
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
  });

  it('onBreak que nunca resolve cai no timeout', () => {
    vi.useFakeTimers();
    const next = vi.fn();
    runAfterBreak({ onBreak: () => new Promise<void>(() => {}) }, next, 1000);
    vi.advanceTimersByTime(999);
    expect(next).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(next).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
