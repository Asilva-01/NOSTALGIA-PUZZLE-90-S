# Compra única no Android (Nostalgia Puzzle 90's)

- Produto: `unlock_full`, **não consumível** (produto único no Play Console).
- Plugin: `cordova-plugin-purchase` 13.20.0, que embute o **Google Play Billing Library 9.0.0**.
- Validação só no aparelho (sem servidor). `transaction.finish()` faz o **acknowledge**; nunca há consume.
- Grátis: fases 1 a `FREE_PHASES` (hoje 10), em `apps/nostalgia-90/src/billing/constants.ts`.
- Só no Android nativo (`Capacitor.isNativePlatform()` e plataforma `android`). Na web (GitHub Pages) nada é bloqueado.
- O flag `unlocked` fica salvo em `localStorage`, e as compras são restauradas a cada abertura do app.
- Tela de compra em pt-BR, com preço da loja, botão "Restaurar compra" e mensagens de cancelamento ou erro.
- Bible Puzzle: não passa `paywall` no `ProductConfig`, então o comportamento é idêntico ao anterior.

## Limitações conhecidas

- Sem servidor, a validação no aparelho aceita fraude simples (root/patch). Reembolsos não revogam o desbloqueio.
- O APK de debug instalado por fora (sideload) não completa a compra: instale pelo link do teste interno do Play.

## Como testar uma compra real

1. Gerar um AAB de **release** assinado com o keystore de upload do dono (fora do repositório) e enviar para o **teste interno**.
2. No Play Console, em Monetizar → Produtos → Produtos únicos, criar `unlock_full` com uma opção de compra e preço, e **ativar**.
3. Em Configuração → Testes de licença, adicionar as contas Google dos testadores.
4. O testador entra pelo link de opt-in do teste interno, instala pela Play Store e compra (cartão de teste, sem cobrança).
