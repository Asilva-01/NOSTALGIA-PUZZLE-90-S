# Roadmap — etapas 2 a 10

A etapa 1 (arquitetura + motor jogável 12/24 + UI inicial + 1 imagem por app) já entrou. O lote 1 (10 artes originais por app) e o motor do PR #3 também. Este PR acrescenta o lote 2: 15 artes originais por app (fases 11–25, 24 peças).

## 2. Engine

Fechado neste PR: grupos de peças que se unem ao encostar (não só no slot final), variação de recorte (perfis de aba), prévia parcial com limites casual/desafio, feedback sonoro além do beep (ligado por padrão, paletas distintas Nostalgia vs Bible, confirmação no gesto do botão Som).

## 3. Protótipo 12 / 24 / 48

12 e 24 testados (inclusive e2e de montagem). 48 jogável no celular com zoom/pan, bandeja que pode exigir pan, peças com tamanho mínimo tátil e e2e de abertura + conclusão via motor. Falta telemetria local de tempo médio e renderer/testes de 72–200 peças. No Nostalgia, a campanha própria (opt-in em `ProductConfig.campaign`) já usa 64 e 100 peças (fases 51–96, lote realista; fases 97–120, pacote Fliperama pelo mundo), com 81 em telas de menor lado < 380 px; o Bible segue a tabela padrão.

## 4. Progressão + ajuda

Tabela, presets casual/desafio e limites por partida (imagem, dica, prévia parcial, bordas, mistura) existem. Desafio tem countdown obrigatório (9 s/peça) e derrota por tempo, sem travar a campanha. Falta medalhas, coleções completas, estatísticas na home e limites configuráveis peça a peça.

## 5. Aleatório

Desafio aleatório funcional. “Surpreenda-me” habilitado: imagem + dificuldade alinhadas ao nível, só desbloqueadas, sem repetir o imediato.

## 6–7. UI Nostalgia e Bible

Identidades iniciais distintas. Falta onboarding, loja de temas visuais originais, e telas de coleção cheia.

## 8. Catálogo e 200 desafios

Validador pronto; `--min 25` no CI, aviso abaixo de 200. Lote 2 (fases 11–25) entrou. Nostalgia: lote 3 realista (23 artes, fases 51–96) entrou; lote 4 Fliperama pelo mundo (12 cenários originais em pixel art, fases 97–120) entrou; catálogo do Nostalgia com 60. Produzir o restante rumo a 200, thumbnails preguiçosos, nunca pré-carregar 200 WebP grandes no service worker.

## 9. Persistência / PWA / testes

IndexedDB v1, SW e aviso de atualização existem. Grupos e uso de prévia entram no save da sessão sem migrar o schema. Falta migração v2, favoritos, histórico rico, testes de 72–200 peças no renderer.

## 10. Publicação web e Android

Pages do Nostalgia está **manual** (`workflow_dispatch`). Bible: ver `docs/publicacao-bible-puzzle.md`. Capacitor: Nostalgia já tem o projeto Android (`apps/nostalgia-90/android`, build de debug); falta assinatura de release, Play Billing e publicação. Bible: só o config.
