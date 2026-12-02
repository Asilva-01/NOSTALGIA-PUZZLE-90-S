# Puzzle Universe

Monorepo da primeira entrega: dois jogos independentes que compartilham o motor de quebra-cabeça.

- **Nostalgia Puzzle 90's** — cartoon retrô / arcade
- **Bible Puzzle Adventures** — livro ilustrado, aquarela, histórias bíblicas (Antigo e Novo Testamento)

Sem backend, sem serviço pago, sem imagens de franquia.

## Requisitos

- Node.js 20+

## Comandos

```bash
npm install
npm run assets:rasterize   # ícones PWA a partir dos SVG
npm run assets:optimize    # lote 1 JPG → WebP + hashes (precisa de LOTE1_SRC; preserva lotes seguintes)
npm run assets:optimize:lote2  # lote 2 JPG → WebP + hashes (precisa de LOTE2_SRC; não toca no lote 1)
npm run assets:optimize:lote3  # lote 3 realista (só Nostalgia, LOTE3_SRC): fases 51–96 com 64/100 peças
npm run dev:nostalgia      # http://127.0.0.1:5173
npm run dev:bible          # http://127.0.0.1:5174
npm run lint
npm run typecheck
npm test
npm run validate:catalog
npm run build
npm run test:e2e
```

Atalhos de desenvolvimento: `/?play=12`, `/?play=24` e `/?play=48` abrem o item do catálogo direto na contagem pedida. `/?play=12&preset=desafio` força o preset Desafio (countdown e derrota por tempo).

## Catálogo (mínimo 200 na etapa 8)

Nesta entrega cada app tem **25 imagens originais** (fases 1–10 com 12 peças; fases 11–25 com 24). O validador roda com `--min 25 --warn-below 200`: passa no CI e emite aviso rumo à meta de 200. Na etapa 8, troque para `--min 200` (documentado no workflow e em `docs/pipeline-de-conteudo.md`). Créditos em [docs/creditos-arte.md](docs/creditos-arte.md).

## GitHub Pages

O workflow `.github/workflows/pages.yml` publica o Nostalgia **somente via `workflow_dispatch`**. Não há deploy automático no `main` até o dono aprovar. Base path: `/NOSTALGIA-PUZZLE-90-S/`.

## Capacitor

Cada app tem `capacitor.config.ts`. Só o **Nostalgia** tem projeto Android gerado (`apps/nostalgia-90/android`, appId `io.github.asilva01.nostalgiapuzzle`); o Bible Puzzle continua só com o config.

Requisitos para o Android: Node 22+ (exigido pelo Capacitor 8 CLI), JDK 21 e Android SDK (platform 36, build-tools 36) com `ANDROID_HOME` apontando para ele.

```bash
npm run android:sync -w @puzzle-universe/nostalgia-90          # build web + cap sync
npm run android:debug -w @puzzle-universe/nostalgia-90         # APK de debug
npm run android:bundle:debug -w @puzzle-universe/nostalgia-90  # AAB de debug
```

Saída: `apps/nostalgia-90/android/app/build/outputs/apk/debug/app-debug.apk` (e `bundle/debug/app-debug.aab`). Só assinatura de debug; nenhum keystore de produção entra no repositório.

Anúncios (AdMob) só no Android do Nostalgia, com IDs de teste por padrão: ver [docs/anuncios-android.md](docs/anuncios-android.md). Na web e no Bible não há anúncios.

## Documentação

- [Arquitetura](docs/arquitetura.md)
- [Pipeline de conteúdo](docs/pipeline-de-conteudo.md)
- [Créditos de arte](docs/creditos-arte.md)
- [Direitos autorais](docs/direitos-autorais.md)
- [Roadmap (etapas 2–10)](docs/roadmap.md)
- [Como o Bible Puzzle sai deste monorepo](docs/publicacao-bible-puzzle.md)
