import type { PaywallController, PaywallState } from '../paywall.ts';
import type { ProductConfig } from '../types.ts';

type Props = {
  config: ProductConfig;
  paywall: PaywallController;
  state: PaywallState;
  onBack: () => void;
};

export function PaywallView({ config, paywall, state, onBack }: Props) {
  const busy = state.status === 'purchasing' || state.status === 'restoring' || state.status === 'loading';
  const canBuy = !state.unlocked && state.status !== 'unavailable' && !busy;
  const buyLabel =
    state.status === 'purchasing'
      ? 'Abrindo o Google Play…'
      : state.price
        ? `Desbloquear tudo por ${state.price}`
        : 'Desbloquear tudo';

  return (
    <div className="home paywall" data-testid="paywall">
      <header className="topbar">
        <div className="brand">
          <small>{config.shortName}</small>
          <strong>Versão completa</strong>
        </div>
      </header>
      <section className="panel">
        <h1>{state.unlocked ? 'Versão completa ativa' : 'Libere todas as fases'}</h1>
        {state.unlocked ? (
          <p>Obrigado! Todas as fases estão liberadas nesta conta Google.</p>
        ) : (
          <>
            <p>
              As fases 1 a {paywall.freePhases} são grátis. Com uma compra única você libera todas as
              outras fases de {config.name}, para sempre, sem assinatura.
            </p>
            <ul>
              <li>Pagamento único pelo Google Play</li>
              <li>Vale em todos os aparelhos com a mesma conta Google</li>
              <li>Troca de aparelho? Use “Restaurar compra”</li>
            </ul>
          </>
        )}
        {state.status === 'loading' ? <p role="status">Conectando ao Google Play…</p> : null}
        {state.status === 'unavailable' && !state.unlocked ? (
          <p role="alert">
            A loja do Google Play não está disponível agora. Confira a conexão e se o app foi instalado
            pela Play Store.
          </p>
        ) : null}
        {state.notice ? (
          <p
            className={`paywall-notice ${state.notice.kind}`}
            role={state.notice.kind === 'error' ? 'alert' : 'status'}
          >
            {state.notice.text}
          </p>
        ) : null}
        <div className="actions">
          {!state.unlocked ? (
            <button
              className="btn primary"
              type="button"
              disabled={!canBuy}
              onClick={() => void paywall.purchase()}
            >
              {buyLabel}
            </button>
          ) : null}
          {!state.unlocked ? (
            <button
              className="btn"
              type="button"
              disabled={busy}
              onClick={() => void paywall.restore()}
            >
              {state.status === 'restoring' ? 'Restaurando…' : 'Restaurar compra'}
            </button>
          ) : null}
          <button
            className="btn"
            type="button"
            onClick={() => {
              paywall.dismissNotice();
              onBack();
            }}
          >
            Voltar
          </button>
        </div>
      </section>
    </div>
  );
}
