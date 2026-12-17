import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, MessageCircle, Package, Plus, Wallet } from 'lucide-react';
import { formatMoney, message as t } from '../i18n';
import { getLocale } from '../preferences';
import type { Cliente, ConfiguracaoEmpresa, EntregaCliente, Pagamento } from '../types';
import { clientBalances, dueDate, firstDue } from '../utils/clientBalances';
import { iniciais, titleCase } from '../utils/display';
import { whatsappHref } from '../utils/whatsapp';
import { Counter, DeliveryBadge, RouteIllustration, StatusTimeline } from './ClientControls';
import { operationalDay, portalDate, PortalRoute, useOverviewRoute } from './PortalOverview';

export const closed = ['ENTREGUE','DEVOLVIDA','FALHA_OPERACIONAL','CANCELADA'];
export const trackUrl = (id: string) => '/portal?acompanhar=' + encodeURIComponent(id);
export const price = (e: EntregaCliente) => e.status === 'SOLICITADA' && !e.valorFinal
  ? t('portal.resumo.a.confirmar') : formatMoney(e.valorFinal);

export function RouteLine({ delivery: e, compact }: { delivery: EntregaCliente; compact?: boolean }) {
  const pickup = e.historico.find(h => h.novoStatus === 'COLETADA');
  return <div className="route-line">
    <div className="route-pts" aria-hidden><i/><b/><i/></div>
    <div className="route-txt">
      <div><b>{e.bairroOrigem}{!compact && pickup && ' · ' + t('portal.resumo.coleta.realizada') + ' ' + portalDate(pickup.alteradoEm)}</b>
        {!compact && <span>{e.enderecoOrigem}</span>}</div>
      <div><b>{e.bairroDestino} · {e.destinatarioNome}</b>{!compact && <span>{e.enderecoDestino}</span>}</div>
    </div>
  </div>;
}

export function CurrentDelivery({ delivery: e, expanded = false }: { delivery: EntregaCliente; expanded?: boolean }) {
  const { paradas, error } = useOverviewRoute(e.id);
  return <article className="card card-pad">
    <div className="ongoing-head">
      <div><h3>{e.codigo} · {e.descricaoMercadoria} {t('portal.cliente.para')} {e.bairroDestino}</h3>
        <p>{t('portal.resumo.solicitada.em')} {portalDate(e.criadoEm)} · {price(e)}</p></div>
      {e.agendadaFim && !closed.includes(e.status) ? <div className="eta"><b>{portalDate(e.agendadaFim)}</b>
        <span>{t('portal.web.deadline')}</span></div> : <DeliveryBadge status={e.status}/>}
    </div>
    <StatusTimeline status={e.status}/>
    <RouteIllustration from={e.bairroOrigem} to={e.bairroDestino} moving={e.status === 'EM_ROTA'}/>
    <RouteLine delivery={e}/>
    {error && <p role="alert">{error}</p>}
    {paradas && paradas.length > 0 && <details open={expanded || paradas.length > 2}>
      <summary>{t('portal.resumo.rota.da.entrega')}</summary>
      <PortalRoute compact paradas={paradas} bairros={{ origem: e.bairroOrigem, destino: e.bairroDestino }}/>
    </details>}
    <div className="courier">
      <div className="avatar">{e.entregadorPrimeiroNome ? iniciais(e.entregadorPrimeiroNome) : 'JB'}</div>
      <div><b>{e.entregadorPrimeiroNome || 'JS BOY'}</b>
        <span>{e.entregadorPrimeiroNome ? t('portal.web.courier') : t('navegacao.despacho')}</span></div>
      <div className="acts">
        <Link className="btn btn-ghost btn-sm" to={'/conversas?entrega=' + e.id}>{t('portal.cliente.conversar')}</Link>
        <Link className="btn btn-dark btn-sm" to={expanded ? '/portal/entregas?entrega=' + e.id : trackUrl(e.id)}>
          {t(expanded ? 'portal.resumo.ver.detalhes' : 'portal.web.live')}</Link>
      </div>
    </div>
  </article>;
}

type Props = { cliente: Cliente; entregas: EntregaCliente[]; pagamentos: Pagamento[]; contato: ConfiguracaoEmpresa };

export function ClientOverview({ cliente, entregas, pagamentos, contato }: Props) {
  const today = operationalDay(new Date());
  const month = today.slice(0,7);
  const active = entregas.filter(e => !closed.includes(e.status) && e.status !== 'SOLICITADA');
  const current = active.find(e => e.status === 'EM_ROTA') || active[0] || entregas.find(e => e.status === 'SOLICITADA');
  const requested = entregas.filter(e => operationalDay(e.criadoEm).startsWith(month));
  const durations = entregas.flatMap(e => {
    const end = e.concluidaEm || [...e.historico].reverse().find(h => h.novoStatus === 'ENTREGUE')?.alteradoEm;
    return e.status === 'ENTREGUE' && end && operationalDay(end).startsWith(month)
      ? [Math.max(0, Date.parse(end) - Date.parse(e.criadoEm))] : [];
  });
  const average = durations.length ? Math.round(durations.reduce((a,b) => a+b,0) / durations.length / 60000) : null;
  const due = firstDue(clientBalances(entregas, pagamentos));
  const paid = paidInMonth(pagamentos);
  const whatsapp = whatsappHref(contato.whatsapp, undefined, false);
  const stats = [
    { icon: Package, value: requested.length, label: t('portal.web.ordersMonth'), hint: active.length + ' ' + t('painel.inProgress') },
    { icon: CheckCircle2, value: durations.length, label: t('portal.web.completed'), hint: t('portal.cliente.concluidas.no.mes') },
    { icon: Clock, value: average, label: t('portal.web.avg'), hint: t('portal.web.timeHint') },
    { icon: Wallet, value: paid, label: t('portal.web.invested'), hint: t('portal.web.confirmed') },
  ];
  return <>
    <div className="hero">
      <svg className="hero-route" viewBox="0 0 900 320" preserveAspectRatio="none" aria-hidden>
        <path d="M-20 270 C 180 190, 260 300, 430 205 S 720 60, 930 120" fill="none" stroke="rgba(245,179,1,.6)" strokeWidth="2.5"/>
        <path d="M-20 90 C 200 150, 380 40, 560 110 S 800 230, 930 180" fill="none" stroke="rgba(255,255,255,.16)" strokeWidth="2"/>
        <circle cx="430" cy="205" r="6" fill="#f5b301"/><circle cx="720" cy="92" r="5" fill="#fff" opacity=".7"/>
      </svg>
      <div className="hero-inner">
        <div><h2>{t('navegacao.ola.value', {value1:titleCase(cliente.nome.split(' ')[0])})}
          {current?.status === 'EM_ROTA' && <> {t('portal.web.onway')} <em>{t('portal.web.way')}</em>.</>}</h2>
          <p>{t('portal.web.intro')}</p>
          <div className="hero-ctas">
            <Link className="btn btn-primary" to="/portal?solicitar=1"><Plus/>{t('navegacao.solicitar.entrega')}</Link>
            <Link className="btn btn-glass" to={current ? trackUrl(current.id) : '/portal/enderecos'}>
              {t(current ? 'portal.web.share' : 'navegacao.enderecos.e.contatos')}</Link>
          </div>
        </div>
        <div className="glass">
          <h3>{new Intl.DateTimeFormat(getLocale(), {month:'long',timeZone:'America/Fortaleza'}).format(new Date())} {t('portal.web.monthToDate')}</h3>
          <div className="glass-row"><span>{t('entregador.faturamento.entregas.concluidas')}</span><b>{durations.length}</b></div>
          <div className="glass-row"><span>{t('portal.cliente.em.andamento')}</span><b>{active.length}</b></div>
          <div className="glass-row"><span>{t('portal.web.avg')}</span><b>{average === null ? '—' : average + ' min'}</b></div>
          <Link className="glass-row" to="/portal/pagamentos"><span>{t(due && due.date < today ? 'portal.ui.late':'portal.ui.next')}</span>
            <b>{due ? dueDate(due.date) + ' · ' + formatMoney(due.amount) : '—'}</b></Link>
        </div>
      </div>
    </div>
    <div className="section-title"><h2>{t('portal.web.ongoing')}</h2><Link className="link" to="/portal/entregas">{t('portal.cliente.ver.todas')}</Link></div>
    {current ? <CurrentDelivery delivery={current}/> : <div className="card empty"><b>{t('painel.nenhuma.entrega.em.andamento')}</b>
      <Link className="btn btn-primary" to="/portal?solicitar=1">{t('navegacao.solicitar.entrega')}</Link></div>}
    <div className="section-title"><h2>{t('portal.web.monthly')}</h2></div>
    <div className="stats stagger">{stats.map(({icon:Icon,value,label,hint},i) =>
      <article className="card stat" key={label}><div className="ic"><Icon/></div>
        <b>{value === null ? '—' : i === 3 ? formatMoney(value) : <><Counter value={value}/>{i === 2 && ' min'}</>}</b>
        <span>{label}</span><small className={i < 3 ? 'up' : ''}>{hint}</small>
      </article>)}</div>
    <div className="section-title"><h2>{t('portal.cliente.historico.recente')}</h2><Link className="link" to="/portal/entregas">{t('portal.web.history')}</Link></div>
    <div className="card list">
      {entregas.slice(0,4).map(e => <Link className="row" key={e.id} to={'/portal/entregas?entrega=' + e.id}>
        <div className="ic"><Package/></div><div><b>{e.codigo} · {e.bairroDestino}</b><span>{e.descricaoMercadoria} · {portalDate(e.criadoEm)}</span></div>
        <div className="end"><DeliveryBadge status={e.status}/><b>{price(e)}</b></div>
      </Link>)}
      {!entregas.length && <div className="empty">{t('portal.cliente.suas.solicitacoes.e.entregas.aparecerao.aqui')}</div>}
    </div>
    <div className="section-title"><h2>{t('portal.cliente.como.funciona')}</h2></div>
    <div className="how stagger">{[1,2,3].map(n => <div className="card" key={n}><div className="num">{n}</div>
      <h3>{t('portal.web.how'+n)}</h3><p>{t('portal.web.how'+n+'p')}</p></div>)}</div>
    <div className="section-title"><h2>{t('portal.cliente.precisa.de.ajuda')}</h2></div>
    <div className="card contact"><div><h3>{t('portal.web.talk')}</h3><p>{[contato.horarioAtendimento,contato.cidade,contato.estado].filter(Boolean).join(' · ')}</p></div>
      {whatsapp ? <a className="btn btn-whats" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle/>{t('portal.web.whats')}</a>
        : <Link className="btn btn-primary" to="/ajuda">{t('navegacao.ajuda.e.contato')}</Link>}</div>
  </>;
}

export function paidInMonth(payments: Pagamento[]) {
  const month = operationalDay(new Date()).slice(0,7);
  return payments.filter(p => p.pagoEm && operationalDay(p.pagoEm).startsWith(month))
    .reduce((sum,p) => sum + (p.tipo === 'ESTORNO' ? -1 : 1) * Math.round(p.valor * 100),0) / 100;
}
