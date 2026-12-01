import { ArrowDown, CheckCircle2, LogOut, Package, Truck } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { OwnerDispatchForm } from './OwnerDispatchForm';
import type { Entrega, Entregador, OwnerOperations, Painel } from './ownerOperations';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function DeliveryCard({
  delivery, couriers, onAssign,
}: {
  delivery: Entrega;
  couriers: Entregador[];
  onAssign: (courierId: string) => Promise<void>;
}) {
  const [courierId, setCourierId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const waiting = delivery.status === 'AGUARDANDO_ENTREGADOR';

  async function assign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!courierId || busy) return;
    setError('');
    setBusy(true);
    try {
      await onAssign(courierId);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não foi possível designar o entregador.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="ownerDelivery" id={`entrega-${delivery.id}`} tabIndex={-1} aria-label={`Entrega ${delivery.codigo}`}>
      <div className="ownerDeliveryTop">
        <div><p className="ownerDeliveryCode">{delivery.codigo}</p><h3>{delivery.cliente_nome}</h3></div>
        <strong>{currency.format(delivery.valor)}</strong>
      </div>
      <span className={`ownerDeliveryStatus ${waiting ? 'isWaiting' : ''}`}>
        {waiting ? 'Aguardando entregador' : 'Entregador designado'}
      </span>
      <dl className="ownerDeliveryRoute">
        <div><dt>Coleta</dt><dd>{delivery.coleta}</dd></div>
        <div><dt>Destino</dt><dd>{delivery.destino}</dd></div>
        {delivery.entregador_nome && <div><dt>Entregador</dt><dd>{delivery.entregador_nome}</dd></div>}
      </dl>
      {waiting && couriers.length > 0 && (
        <form className="ownerAssign" onSubmit={assign}>
          <label>
            Designar entregador
            <select value={courierId} onChange={(event) => setCourierId(event.target.value)} disabled={busy} required>
              <option value="">Selecione</option>
              {couriers.map((courier) => <option key={courier.id} value={courier.id}>{courier.nome}</option>)}
            </select>
          </label>
          <button className="secondaryButton" type="submit" disabled={busy || !courierId}>
            {busy ? 'Designando…' : 'Designar'}
          </button>
          {error && <p className="fieldError" role="alert">{error}</p>}
        </form>
      )}
    </article>
  );
}

export function OwnerDashboard({
  operations, email, onSignOut,
}: {
  operations: OwnerOperations;
  email?: string;
  onSignOut?: () => Promise<void>;
}) {
  const [panel, setPanel] = useState<Painel | null>(null);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState<{ delivery: Entrega; created: boolean } | null>(null);
  const noticeElement = useRef<HTMLParagraphElement>(null);
  const [signOutError, setSignOutError] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let current = true;
    void operations.carregarPainel().then((data) => {
      if (current) setPanel(data);
    }).catch((error: unknown) => {
      if (current) setLoadError(error instanceof Error ? error.message : 'Não foi possível carregar o painel.');
    });
    return () => { current = false; };
  }, [operations, attempt]);

  useEffect(() => {
    if (notice) noticeElement.current?.focus();
  }, [notice]);

  function updateDelivery(delivery: Entrega, created: boolean) {
    setPanel((previous) => {
      if (!previous) return previous;
      const otherDeliveries = previous.entregas.filter((item) => item.id !== delivery.id);
      return { ...previous, entregas: [delivery, ...otherDeliveries] };
    });
    setNotice({ delivery, created });
  }

  async function signOut() {
    if (!onSignOut || signingOut) return;
    setSigningOut(true);
    setSignOutError('');
    try {
      await onSignOut();
    } catch {
      setSignOutError('Não foi possível sair. Tente novamente.');
    } finally {
      setSigningOut(false);
    }
  }

  const deliveries = panel?.entregas.slice().sort((first, second) => {
    const waitingFirst = Number(second.status === 'AGUARDANDO_ENTREGADOR')
      - Number(first.status === 'AGUARDANDO_ENTREGADOR');
    return waitingFirst || Date.parse(second.criada_em) - Date.parse(first.criada_em);
  });

  return (
    <div className="ownerShell">
      <header className="ownerHeader">
        <div className="ownerHeaderInner">
          <div className="ownerBrand">
            <span className="brandMark"><Package size={20} aria-hidden="true" /></span>
            <span><strong>JS BOY</strong><small>Despacho</small></span>
          </div>
          {onSignOut && (
            <div className="ownerSession">
              {email && <span className="ownerSessionEmail">{email}</span>}
              <button type="button" className="secondaryButton" onClick={() => void signOut()} disabled={signingOut}>
                <LogOut size={16} aria-hidden="true" /> Sair
              </button>
            </div>
          )}
        </div>
      </header>
      <main className="ownerMain">
        {signOutError && <p className="fieldError" role="alert">{signOutError}</p>}
        <div className="ownerIntro">
          <h1>Painel de entregas</h1>
          {panel && <a href="#entregas-recentes" className="ownerQueueLink">Ver entregas <ArrowDown size={16} aria-hidden="true" /></a>}
        </div>
        {!panel && (loadError ? (
          <section className="panelCard ownerLoad">
            <p role="alert">{loadError}</p>
            <button type="button" className="secondaryButton" onClick={() => {
              setLoadError('');
              setAttempt((count) => count + 1);
            }}>Tentar novamente</button>
          </section>
        ) : <p role="status">Carregando entregas…</p>)}
        {panel && (
          <div className="ownerWorkspace">
            <section className="panelCard ownerCreate" aria-labelledby="owner-create-title">
              <div className="ownerPanelTitle">
                <span className="metricIcon tone-yellow"><Package size={20} aria-hidden="true" /></span>
                <h2 id="owner-create-title">Nova entrega</h2>
              </div>
              {notice?.created && (
                <p ref={noticeElement} className="ownerNotice" role="status" tabIndex={-1}>
                  <CheckCircle2 size={19} aria-hidden="true" />
                  <span>
                    Entrega {notice.delivery.codigo} cadastrada{notice.delivery.entregador_nome ? ` e designada para ${notice.delivery.entregador_nome}` : ''}.
                    {!notice.delivery.entregador_nome && panel.entregadores.length > 0 && (
                      <> <a href={`#entrega-${notice.delivery.id}`}>Designar agora</a></>
                    )}
                  </span>
                </p>
              )}
              <OwnerDispatchForm operations={operations} entregadores={panel.entregadores} onCreated={(delivery) => updateDelivery(delivery, true)} />
            </section>
            <section className="panelCard ownerQueue" id="entregas-recentes" aria-labelledby="owner-queue-title">
              <div className="ownerPanelTitle">
                <span className="metricIcon tone-green"><Truck size={20} aria-hidden="true" /></span>
                <h2 id="owner-queue-title">Entregas recentes</h2>
              </div>
              {notice && !notice.created && (
                <p ref={noticeElement} className="ownerNotice" role="status" tabIndex={-1}>
                  <CheckCircle2 size={19} aria-hidden="true" /> Entregador designado para a entrega {notice.delivery.codigo}.
                </p>
              )}
              {deliveries?.length ? deliveries.map((delivery) => (
                <DeliveryCard key={delivery.id} delivery={delivery} couriers={panel.entregadores}
                  onAssign={async (courierId) => updateDelivery(await operations.designarEntrega(delivery.id, courierId), false)} />
              )) : <p className="ownerEmpty">As entregas cadastradas aparecem aqui.</p>}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
