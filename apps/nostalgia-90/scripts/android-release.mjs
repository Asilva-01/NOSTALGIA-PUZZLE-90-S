#!/usr/bin/env node
/**
 * Build Android de release do Nostalgia: IDs reais do AdMob (admob-release.json)
 * e assinatura pela keystore de produção, se as variáveis de ambiente existirem.
 *
 * Sem keystore: o Gradle assina com a keystore de DEBUG. Não enviar esse
 * pacote à Play Console.
 *
 * Uso (na raiz do monorepo ou neste pacote):
 *   npm run android:release -w @puzzle-universe/nostalgia-90
 *   npm run android:bundle:release -w @puzzle-universe/nostalgia-90
 *
 * Variáveis da keystore (todas obrigatórias para assinar de verdade):
 *   ANDROID_KEYSTORE_FILE, ANDROID_KEYSTORE_PASSWORD,
 *   ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const idsPath = path.join(appRoot, 'admob-release.json');
const ids = JSON.parse(readFileSync(idsPath, 'utf8'));

const env = { ...process.env };
env.VITE_ADMOB_INTERSTITIAL_ID = env.VITE_ADMOB_INTERSTITIAL_ID || ids.interstitialId;
env.ADMOB_APP_ID = env.ADMOB_APP_ID || ids.appId;
if (env.VITE_ADMOB_BANNER_ENABLED === undefined || env.VITE_ADMOB_BANNER_ENABLED === '') {
  env.VITE_ADMOB_BANNER_ENABLED = 'false';
}

const keystoreFile = env.ANDROID_KEYSTORE_FILE || '';
const hasKeystoreVars = Boolean(
  keystoreFile && env.ANDROID_KEYSTORE_PASSWORD && env.ANDROID_KEY_ALIAS && env.ANDROID_KEY_PASSWORD,
);
const keystoreOk = hasKeystoreVars && existsSync(keystoreFile);

console.log('AdMob App ID (release):', env.ADMOB_APP_ID);
console.log('AdMob intersticial (release):', env.VITE_ADMOB_INTERSTITIAL_ID);
console.log('Banner:', env.VITE_ADMOB_BANNER_ENABLED === 'true' ? 'ligado' : 'desligado');

if (keystoreOk) {
  console.log('Keystore de release:', keystoreFile);
} else {
  if (hasKeystoreVars && !existsSync(keystoreFile)) {
    console.warn(`Arquivo da keystore não encontrado: ${keystoreFile}`);
  }
  console.warn('============================================================');
  console.warn('Sem keystore de produção (ANDROID_KEYSTORE_FILE e senhas).');
  console.warn('O pacote será assinado com a keystore de DEBUG.');
  console.warn('NÃO ENVIAR ESTE AAB/APK À PLAY CONSOLE.');
  console.warn('============================================================');
}

const isWin = process.platform === 'win32';

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    env,
    cwd,
    shell: isWin,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const npx = isWin ? 'npx.cmd' : 'npx';
run(npx, ['vite', 'build'], appRoot);
run(npx, ['cap', 'sync', 'android'], appRoot);

const tasks = process.argv.slice(2);
const gradleTasks = tasks.length > 0 ? tasks : ['bundleRelease', 'assembleRelease'];
const gradlew = isWin ? 'gradlew.bat' : './gradlew';
run(gradlew, gradleTasks, path.join(appRoot, 'android'));
