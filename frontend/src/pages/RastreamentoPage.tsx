import { RouteIllustration, StatusTimeline, DeliveryBadge } from '../components/ClientControls';
import { domainLabel } from '../i18n/domain';
import { getLocale } from '../preferences';
import { AppearancePreferences } from '../components/AppearancePreferences';
import { message, useLocale } from '../i18n';
import { CheckCircle2, Clock3 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ErrorState, LoadingState } from '../components/AsyncState';
import { api } from '../services/api';
import { extractApiError } from '../services/apiError';
import { formatPhone } from '../utils/inputMasks';
import { whatsappHref } from '../utils/whatsapp';
import type { RastreamentoPublico } from '../types/p2';

const label = domainLabel;
const dateTime = (value: string) => new Intl.DateTimeFormat(getLocale(), {
  dateStyle: 'short', timeStyle: 'short',
}).format(new Date(value));

type TrackingResult = { token: string; data: RastreamentoPublico } | { token: string; unavailable: boolean };

export function RastreamentoPage() {
  useLocale();
  const { token = '' } = useParams();
  const [result, setResult] = useState<TrackingResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void api.get<RastreamentoPublico>(`/public/rastreamento/${encodeURIComponent(token)}`, { signal: controller.signal }).then(
      ({ data }) => {
        if (!controller.signal.aborted) setResult({ token, data });
      },
      reason => {
        if (controller.signal.aborted) return;
        const { status } = extractApiError(reason, '');
        setResult({ token, unavailable: status === 404 || status === 410 });
      },
    );
    return () => controller.abort();
  }, [token, attempt]);

  function retry() {
    setResult(null);
    setAttempt(value => value + 1);
  }

  const current = result?.token === token ? result : null;
  return (
    <div className="jb"><main className="track-wrap publicTrack">
      <header className="trackingHeader">
        <Link className="trackingBrand" to="/">
          <img className="trackingBrandLogo" src="/assets/js-boy-logo-oficial-2026.jpg" alt="JS BOY" />
        </Link>
        <AppearancePreferences />
      </header>
      {!current ? (
        <LoadingState label={message('rastreamento.consultando.rastreamento')} />
      ) : 'data' in current ? (
        <TrackingDetails data={current.data} />
      ) : current.unavailable ? (
        <section className="panelCard trackingCard" role="status">
          <h1>{message('rastreamento.link.indisponivel.titulo')}</h1>
          <p>{message('rastreamento.link.indisponivel.orientacao')}</p>
        </section>
      ) : (
        <ErrorState message={message('rastreamento.falha.ao.carregar')} onRetry={retry} />
      )}
    </main></div>
  );
}

function TrackingDetails({ data }: { data: RastreamentoPublico }) {
  const whatsapp = whatsappHref(data.empresa.whatsapp, undefined, false);

  return (
    <>
      <section className="card">
        <div className="track-hero">
        <DeliveryBadge status={data.status}/>
        <h1>{data.codigoPublico}</h1>

        {data.estimativa ? <p><Clock3 size={17} /> {message("rastreamento.previsao.informada")} {dateTime(data.estimativa)}</p> : null}
        {data.concluidaEm ? <p><CheckCircle2 size={17} /> {message("rastreamento.concluida.em")} {dateTime(data.concluidaEm)}</p> : null}
        </div>
        <div className="card-pad">
        <StatusTimeline status={data.status}/>
        <RouteIllustration moving={data.status==='EM_ROTA'}/>
        <ol className="trackingTimeline">
          {data.linhaDoTempo.map((item, index) => (
            <li key={`${item.status}-${item.data}-${index}`}><strong>{label(item.status)}</strong><time>{dateTime(item.data)}</time></li>
          ))}
        </ol></div>
      </section>
      <section className="card card-pad trackingContact">
        <h2>{data.empresa.nome}</h2>
        {data.empresa.telefone ? <a href={`tel:${data.empresa.telefone}`}>{formatPhone(data.empresa.telefone)}</a> : null}
        {whatsapp ? <a href={whatsapp}>{message("rastreamento.whatsapp")}</a> : null}
        {data.empresa.email ? <a href={`mailto:${data.empresa.email}`}>{data.empresa.email}</a> : null}
        {data.empresa.horario ? <p>{data.empresa.horario}</p> : null}
      </section>
      <p className="trust">{message("rastreamento.este.link.mostra.apenas.o.andamento.necessario.nao.ha.localizacao.em")}</p>
    </>
  );
}
