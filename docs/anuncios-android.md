# Anúncios no Android (Nostalgia Puzzle 90's)

O app é 100% grátis, com anúncios, e não vende nada dentro dele. A web (GitHub Pages) e o Bible Puzzle não mostram anúncios.

## Implementação

- Plugin: `@capacitor-community/admob` 8.5.1 (Capacitor 8).
  - Google Mobile Ads SDK `play-services-ads` 25.4.0, fixado em `android/variables.gradle`.
  - UMP `user-messaging-platform` 4.0.0.
- Código: `apps/nostalgia-90/src/ads/`. O plugin só é carregado no Android nativo, com `import()` dinâmico.
- Fluxo: UMP (consentimento) → `initialize` → pré-carrega o intersticial. Sem consentimento, nenhum anúncio é pedido.
- Personalização: o SDK lê a escolha do UMP (TCF) e serve anúncios não personalizados quando for o caso.
- Classificação máxima: `ParentalGuidance`. Nada é marcado como direcionado a crianças.
- Botão "Privacidade" nas configurações: aparece quando o UMP exige (`privacyOptionsRequirementStatus = REQUIRED`).
- Falhas (sem anúncio, sem rede, SDK travado) nunca bloqueiam: a navegação segue após um timeout.

## Regra de frequência (`src/ads/config.ts`)

- Nenhum intersticial nas 3 primeiras partidas concluídas.
- No máximo 1 intersticial a cada 3 partidas concluídas.
- Intervalo mínimo de 3 minutos entre dois intersticiais.
- O intersticial aparece ao sair da tela de conclusão (Próxima, Repetir ou Início), nunca durante a partida.
- Banner: desligado por padrão (`VITE_ADMOB_BANNER_ENABLED`). Quando ligado, aparece só na tela inicial.
- Não há anúncio premiado (rewarded).

## IDs

- **Debug** (`android:debug` / `android:bundle:debug`): IDs de **teste** oficiais do Google, sempre.
  - App ID: `ca-app-pub-3940256099942544~3347511713`
  - Intersticial: `/1033173712`
  - Banner adaptativo: `/9214589741` (o banner continua desligado)
  - O Gradle ignora `ADMOB_APP_ID` no debug, para não misturar com o anúncio real.
- **Release** (`android:release` / `android:bundle:release`): IDs reais em `apps/nostalgia-90/admob-release.json`.
  - App ID: `ca-app-pub-9046449487104209~5750859315`
  - Intersticial: `ca-app-pub-9046449487104209/5722280013`
  - O script de release preenche `VITE_ADMOB_INTERSTITIAL_ID` e `ADMOB_APP_ID`. Ainda dá para sobrescrever por ambiente (veja `.env.example`).
- `app-ads.txt` (raiz do site `asilva-01.github.io`):
  `google.com, pub-9046449487104209, DIRECT, f08c47fec0942fa0`

Assinatura de produção: ver [keystore-android.md](keystore-android.md). Sem a keystore, o release sai assinado com a keystore de **debug** e **não deve ir à Play**.

## Permissões que o SDK adiciona ao manifest

- `com.google.android.gms.permission.AD_ID`
- `ACCESS_ADSERVICES_AD_ID`, `ACCESS_ADSERVICES_ATTRIBUTION` e `ACCESS_ADSERVICES_TOPICS` (Privacy Sandbox)
- `ACCESS_NETWORK_STATE`, `WAKE_LOCK` e `FOREGROUND_SERVICE`

## Testar

1. Instalar o APK de debug no aparelho. Com os IDs de teste, os anúncios mostram o rótulo "Test Ad".
2. Concluir 4 fases: o 1º intersticial aparece ao sair da 4ª.
3. Para testar o formulário de consentimento da UE fora da Europa, use o modo de depuração do UMP (`debugGeography`) com o ID de teste do aparelho.

## Política de privacidade

- Rascunho em `apps/nostalgia-90/public/privacidade/` (pt-BR) e `public/privacy/` (inglês).
- No Pages do projeto, ele fica em `/NOSTALGIA-PUZZLE-90-S/privacidade/`.
- O endereço oficial recomendado é `https://asilva-01.github.io/nostalgia-puzzle/privacidade/`, no site de desenvolvedor, junto com o `app-ads.txt`.
- Nome e e-mail já preenchidos (André Luiz, andre1981luiz@gmail.com). Ainda falta `[DATA DE VIGÊNCIA]` (e o `[LINK DA PLAY STORE]` no site de desenvolvedor) antes de publicar.
