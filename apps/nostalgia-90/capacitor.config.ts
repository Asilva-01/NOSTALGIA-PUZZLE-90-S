import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Capacitor (Android) do Nostalgia Puzzle 90's.
 * O projeto nativo fica em apps/nostalgia-90/android (gerado com `npx cap add android`).
 * Fluxo: `npm run android:sync -w @puzzle-universe/nostalgia-90` (build web + cap sync)
 * e depois `npm run android:debug -w @puzzle-universe/nostalgia-90` (APK de debug).
 * O Bible Puzzle tem config próprio e não é afetado.
 */
const config: CapacitorConfig = {
  appId: 'io.github.asilva01.nostalgiapuzzle',
  appName: "Nostalgia Puzzle 90's",
  webDir: 'dist',
  android: {
    // Só debug local; assinatura de produção fica fora do repositório.
    webContentsDebuggingEnabled: false,
  },
};

export default config;
