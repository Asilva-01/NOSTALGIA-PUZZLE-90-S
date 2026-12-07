import { expect, test, type Page } from '@playwright/test';

/** Libera as fases 1–120 no IndexedDB do app (mesmo formato do PersistStore). */
async function unlockAllPhases(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('heading', { name: 'Campanha' }).waitFor();
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('puzzle-universe', 1);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction('progress', 'readwrite');
          tx.objectStore('progress').put({
            version: 1,
            appId: 'nostalgia-90',
            completedPhaseIds: [],
            unlockedPhaseIds: Array.from({ length: 120 }, (_, index) => `phase-${index + 1}`),
            stars: {},
            bestScores: {},
            lastRandomId: null,
            randomHistory: [],
            stats: { completedGames: 0, totalTimeMs: 0 },
          });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
        open.onerror = () => reject(open.error);
      }),
  );
  await page.reload();
}

async function openPhase(page: Page, number: number): Promise<number> {
  await page.getByText(/Fases 74–96 · 100 peças/).click();
  await page.getByRole('button', { name: new RegExp(`^Fase ${number}, `) }).click();
  await page.waitForFunction(() => (window.__PUZZLE_TEST__?.getUnplaced().length ?? 0) > 0);
  return page.evaluate(() => window.__PUZZLE_TEST__?.session.pieces.length ?? 0);
}

test.describe('lote realista: 64/100 peças no celular', () => {
  test('campanha lista 51–73 com 64 e 74–96 com 100 peças', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Fases 51–73 · 64 peças')).toBeVisible();
    await expect(page.getByText('Fases 74–96 · 100 peças')).toBeVisible();
  });

  test('fase 74 usa 81 peças em tela estreita e 100 nas demais', async ({ page }) => {
    test.setTimeout(90_000);
    await unlockAllPhases(page);
    const width = page.viewportSize()?.width ?? 0;
    const count = await openPhase(page, 74);
    expect(count).toBe(width < 380 ? 81 : 100);
  });

  test('100 peças: peça ≥ 44 px, arrastos reais encaixam e conclui', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/?play=100&puzzle=realista-feira-livre');
    await page.waitForFunction(() => (window.__PUZZLE_TEST__?.getUnplaced().length ?? 0) === 100);
    const metrics = await page.evaluate(() => {
      const hook = window.__PUZZLE_TEST__;
      const cell = hook?.session.pieces[0]?.cell;
      const scale = hook?.camera().scale ?? 0;
      return {
        minCell: cell ? Math.min(cell.width, cell.height) * scale : 0,
        snap: (hook?.session.snapThreshold ?? 0) * scale,
      };
    });
    expect(metrics.minCell).toBeGreaterThanOrEqual(43.5);
    expect(metrics.snap).toBeGreaterThanOrEqual(10);

    // Arrasta de verdade as peças cuja origem e destino estão na tela e livres (sem sobreposição/HUD).
    let dragged = 0;
    for (let attempt = 0; attempt < 12 && dragged < 5; attempt += 1) {
      const piece = await page.evaluate(() => {
        const hook = window.__PUZZLE_TEST__;
        if (!hook) return null;
        const rect = hook.canvasRect();
        const cam = hook.camera();
        const inside = (p: { x: number; y: number }) =>
          p.x > rect.left + 6 && p.x < rect.right - 6 && p.y > rect.top + 6 && p.y < rect.bottom - 6;
        return (
          hook.getUnplaced().find((p) => {
            const hit = hook.session.hitTest((p.screen.x - rect.left - cam.x) / cam.scale, (p.screen.y - rect.top - cam.y) / cam.scale);
            return (
              hit?.id === p.id &&
              inside(p.screen) &&
              inside(p.target) &&
              document.elementFromPoint(p.screen.x, p.screen.y)?.tagName === 'CANVAS'
            );
          }) ?? null
        );
      });
      if (!piece) {
        // Em 360 px a bandeja começa fora da tela: arrasta uma área vazia para cima (pan), como o jogador faria.
        const empty = await page.evaluate(() => {
          const hook = window.__PUZZLE_TEST__;
          if (!hook) return null;
          const rect = hook.canvasRect();
          const cam = hook.camera();
          for (let fy = 0.9; fy > 0.4; fy -= 0.05) {
            for (let fx = 0.1; fx <= 0.9; fx += 0.1) {
              const x = rect.left + rect.width * fx;
              const y = rect.top + rect.height * fy;
              const free = !hook.session.hitTest((x - rect.left - cam.x) / cam.scale, (y - rect.top - cam.y) / cam.scale);
              if (free && document.elementFromPoint(x, y)?.tagName === 'CANVAS') return { x, y };
            }
          }
          return null;
        });
        if (!empty) break;
        await page.mouse.move(empty.x, empty.y);
        await page.mouse.down();
        await page.mouse.move(empty.x, empty.y - 140, { steps: 8 });
        await page.mouse.up();
        continue;
      }
      await page.mouse.move(piece.screen.x, piece.screen.y);
      await page.mouse.down();
      await page.mouse.move(piece.target.x + 4, piece.target.y - 4, { steps: 10 });
      await page.mouse.up();
      await page.waitForFunction((id) => window.__PUZZLE_TEST__?.session.pieceById(id).placed === true, piece.id, {
        timeout: 8_000,
      });
      dragged += 1;
    }
    expect(dragged).toBeGreaterThanOrEqual(3);

    await page.evaluate(() => {
      const hook = window.__PUZZLE_TEST__;
      if (!hook) return;
      for (const piece of hook.session.pieces) if (!piece.placed) hook.placePiece(piece.id);
    });
    await expect(page.getByRole('heading', { name: 'Que encaixe!' })).toBeVisible({ timeout: 15_000 });
  });
});
