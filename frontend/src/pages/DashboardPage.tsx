import { domainLabel } from '../i18n/domain';
import { getLocale } from '../preferences';
import { message, useLocale } from '../i18n';
import {
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Clock,
  DollarSign,
  MapPin,
  Package,
  Truck,
  UserPlus,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ErrorState, LoadingState } from '../components/AsyncState';
import { SolicitacoesAcesso } from '../components/SolicitacoesAcesso';
import { useApiResource } from '../hooks/useApiResource';
import {
  DashboardResumo,
  Entrega,
  FormaPagamento,
  TipoLancamentoFinanceiro,
  RelatorioFinanceiro,
  StatusEntrega,
} from '../types';
import { titleCase } from '../utils/display';

type EntregasEmAndamento = {
  valorEmTransito: number;
  entregas: Pick<Entrega, 'id' | 'codigo' | 'destinatarioNome' | 'bairroOrigem' | 'bairroDestino' | 'entregadorNome' | 'status' | 'valorFinal'>[];
};

type EventoAtividade = {
  id: string;
  quando: string;
  clienteNome: string;
} & (
  { status: StatusEntrega; destinatarioNome: string }
  | { status: null; valor: number; formaPagamento: FormaPagamento; tipoLancamento: TipoLancamentoFinanceiro }
);

function money(value: number) {
  return new Intl.NumberFormat(getLocale(), { style: 'currency', currency: 'BRL' }).format(value);
}

function labelStatus(status: StatusEntrega) {
  return domainLabel(status);
}

function toneStatus(status: StatusEntrega) {
  if (status === 'ENTREGUE') return 'statusBadge active';
  if (status === 'CANCELADA') return 'statusBadge danger';
  if (status === 'EM_ROTA' || status === 'COLETADA' || status === 'ENTREGADOR_DESIGNADO') return 'statusBadge progress';
  if (status === 'AGUARDANDO_ENTREGADOR' || status === 'SOLICITADA') return 'statusBadge pending';
  return 'statusBadge';
}

function horaCurta(iso: string) {
  return new Date(iso).toLocaleTimeString(getLocale(), { hour: '2-digit', minute: '2-digit' });
}

function apresentarEvento(evento: EventoAtividade) {
  switch (evento.status) {
    case null:
      return {
        texto: message(
          evento.tipoLancamento === 'ESTORNO' ? 'painel.pagamento.estornado' : 'painel.pagamento.de.value.recebido.em.value',
          { value1: money(evento.valor), value2: domainLabel(evento.formaPagamento).toLowerCase() },
        ),
        cor: evento.tipoLancamento === 'ESTORNO' ? '#C0503F' : '#1B8079',
      };
    case 'ENTREGUE':
      return { texto: message('painel.entrega.de.value.marcada.como.entregue', { value1: titleCase(evento.destinatarioNome) }), cor: '#2E8B57' };
    case 'EM_ROTA':
    case 'COLETADA':
      return { texto: message('painel.entrega.de.value.saiu.para.rota', { value1: titleCase(evento.destinatarioNome) }), cor: '#1B8079' };
    case 'SOLICITADA':
      return { texto: message('painel.nova.entrega.registrada.aguardando.entregador'), cor: '#B47A12' };
    case 'CANCELADA':
      return { texto: message('painel.entrega.de.value.cancelada', { value1: titleCase(evento.destinatarioNome) }), cor: '#C0503F' };
    default:
      return {
        texto: message('painel.entrega.de.value.atualizada.para.value', {
          value1: titleCase(evento.destinatarioNome),
          value2: labelStatus(evento.status).toLowerCase(),
        }),
        cor: '#B47A12',
      };
  }
}

export function DashboardPage() {
  const locale = useLocale();
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const ehProprietario = usuario?.perfil === 'PROPRIETARIO';
  const resumoConsulta = useApiResource<DashboardResumo>('/dashboard/resumo');
  const entregasConsulta = useApiResource<EntregasEmAndamento>(ehProprietario ? '/dashboard/entregas-em-andamento' : null);
  const financeiroConsulta = useApiResource<Pick<RelatorioFinanceiro, 'valorRecebido' | 'valorPendente'>>(ehProprietario ? '/dashboard/financeiro' : null);
  const atividadeConsulta = useApiResource<EventoAtividade[]>(ehProprietario ? '/dashboard/atividade' : null);
  const resumo = resumoConsulta.data;
  const relatorio = financeiroConsulta.data;
  const [agora, setAgora] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setAgora(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const timeline = useMemo(
    () => atividadeConsulta.data?.map((evento) => ({ ...evento, ...apresentarEvento(evento) })),
    [atividadeConsulta.data, locale],
  );

  const kpis = [
    {
      label: message("painel.entregas"),
      value: resumo ? String(resumo.totalEntregas).padStart(2, '0') : '—',
      icon: Package,
      tone: 'yellow',
      delta: message("painel.value.entregues", { value1: resumo?.entregues ?? 0 }),
      deltaTone: 'up',
    },
    {
      label: message("painel.em.andamento"),
      value: resumo ? String(resumo.emAndamento).padStart(2, '0') : '—',
      icon: Truck,
      tone: 'green',
      delta: message('painel.agora'),
      deltaTone: 'vs',
    },
    {
      label: message("painel.aguardando"),
      value: resumo ? String(resumo.solicitadas).padStart(2, '0') : '—',
      icon: Clock,
      tone: 'red',
      delta: (resumo?.solicitadas ?? 0) > 0 ? message("painel.sem.entregador") : message("painel.em.dia"),
      deltaTone: (resumo?.solicitadas ?? 0) > 0 ? 'warn' : 'vs',
    },
    {
      label: message("painel.recebido.acumulado"),
      value: relatorio ? money(relatorio.valorRecebido) : '—',
      icon: DollarSign,
      tone: 'blue',
      delta: relatorio
        ? relatorio.valorPendente > 0 ? message('painel.value.pendente', { value1: money(relatorio.valorPendente) }) : message('painel.tudo.recebido')
        : message(financeiroConsulta.status === 'error' ? 'painel.financeiro.indisponivel' : 'estado.carregando'),
      deltaTone: !relatorio ? 'vs' : relatorio.valorPendente > 0 ? 'warn' : 'up',
      smaller: true,
      financeiro: true,
      retry: financeiroConsulta.status === 'error' ? financeiroConsulta.reload : undefined,
    },
  ] as const;

  const quickActions = [
    { label: message("painel.registrar.pagamento"), sub: message("painel.recebimento"), icon: DollarSign, tone: 'green', to: '/pagamentos', perfil: 'PROPRIETARIO' },
    { label: message("painel.novo.cliente"), sub: message("painel.cadastrar"), icon: UserPlus, tone: 'slate', to: '/clientes', perfil: 'TODOS' },
    { label: message("painel.relatorios"), sub: message("painel.visualizar"), icon: BarChart3, tone: 'navy', to: '/relatorios', perfil: 'PROPRIETARIO' },
  ].filter((acao) => acao.perfil === 'TODOS' || ehProprietario);

  const prioridade = !resumo ? null : resumo.solicitadas > 0
    ? {
        icon: Clock,
        tone: 'warning',
        title: message("painel.value.value.de.atencao", { value1: resumo.solicitadas, value2: message(resumo.solicitadas === 1 ? 'painel.solicitacao.precisa' : 'painel.solicitacoes.precisam') }),
        description: message("painel.revise.o.pedido.confirme.os.dados.e.designe.o.entregador.quando.esti"),
        action: message("painel.revisar.entregas"),
        to: '/entregas',
      }
    : relatorio && relatorio.valorPendente > 0
      ? {
          icon: DollarSign,
          tone: 'warning',
          title: message("painel.value.ainda.pendente", { value1: money(relatorio.valorPendente) }),
          description: message("painel.acompanhe.os.recebimentos.o.entregador.designado.pode.confirmar.a.pr"),
          action: message("painel.ver.pagamentos"),
          to: '/pagamentos',
        }
      : resumo.emAndamento > 0
        ? {
            icon: Truck,
            tone: 'active',
            title: `${resumo.emAndamento} ${message(resumo.emAndamento === 1 ? 'painel.entrega.em.andamento' : 'painel.entregas.em.andamento')}`,
            description: message("painel.a.operacao.esta.seguindo.entre.apenas.se.houver.atraso.ocorrencia.ou"),
            action: message("painel.acompanhar.entregas"),
            to: '/entregas',
          }
        : relatorio ? {
            icon: CheckCircle2,
            tone: 'done',
            title: message("painel.operacao.em.dia"),
            description: message("painel.nenhuma.pendencia.exige.sua.acao.agora"),
            action: message("painel.ver.entregas"),
            to: '/entregas',
          } : null;

  const PrioridadeIcon = prioridade?.icon;

  return (
    <main className="page">
      <div className="statusRibbon">
        <span className="ribbonLive">{message("painel.operacao.ativa")}</span>
        <div className="ribbonItem">
          <Package size={17} />
          <div>
            <small>{message("painel.entregas")}</small>
            <strong>{resumo ? String(resumo.totalEntregas).padStart(2, '0') : '—'}</strong>
          </div>
        </div>
        <div className="ribbonItem">
          <Truck size={17} />
          <div>
            <small>{message("painel.em.andamento.2")}</small>
            <strong className="green">{resumo ? String(resumo.emAndamento).padStart(2, '0') : '—'}</strong>
          </div>
        </div>
        {ehProprietario ? (
          <>
            <div className="ribbonItem">
              <Truck size={17} />
              <div>
                <small>{message("painel.em.transito")}</small>
                <strong>{entregasConsulta.data ? money(entregasConsulta.data.valorEmTransito) : '—'}</strong>
              </div>
            </div>
            <div className="ribbonItem">
              <DollarSign size={17} />
              <div>
                <small>{message("painel.recebido.acumulado.2")}</small>
                <strong className="amber">{relatorio ? money(relatorio.valorRecebido) : '—'}</strong>
              </div>
            </div>
          </>
        ) : null}
        <div className="ribbonClock">
          <MapPin size={15} />
          <strong>{agora.toLocaleTimeString(getLocale(), { hour: '2-digit', minute: '2-digit' })}</strong>
        </div>
      </div>

      {ehProprietario && prioridade && PrioridadeIcon ? (
        <section className={`ownerDailyFocus ${prioridade.tone}`} aria-labelledby="owner-daily-focus-title">
          <span className="ownerDailyFocusIcon"><PrioridadeIcon size={22} /></span>
          <div>
            <small>{message("painel.prioridade.agora")}</small>
            <h2 id="owner-daily-focus-title">{prioridade.title}</h2>
            <p>{prioridade.description}</p>
          </div>
          <button type="button" onClick={() => navigate(prioridade.to)}>
            {prioridade.action} <ChevronRight size={18} />
          </button>
        </section>
      ) : null}

      {ehProprietario ? (
            <div className="panelCard ownerQuickActions">
              <h2 style={{ margin: '0 0 15px', fontSize: 15, fontWeight: 700 }}>{message("painel.acoes.rapidas")}</h2>
              <div className="quickGrid">
                {quickActions.map((acao) => (
                  <button className="quickTile" key={acao.label} type="button" onClick={() => navigate(acao.to)}>
                    <span className={`metricIcon tone-${acao.tone}`}>
                      <acao.icon size={17} />
                    </span>
                    <strong>{acao.label}</strong>
                    <small>{acao.sub}</small>
                  </button>
                ))}
              </div>
            </div>
      ) : null}
      {ehProprietario && <SolicitacoesAcesso />}
      <div className={ehProprietario ? 'dashGrid' : undefined}>
        <div>
          <h2 className="sectionTitle">{message("painel.resumo.da.operacao")}</h2>

          {resumoConsulta.status === 'loading' && <LoadingState />}
          {resumoConsulta.status === 'error' && (
            <ErrorState message={message('painel.nao.foi.possivel.carregar.os.dados.da.operacao')} onRetry={resumoConsulta.reload} />
          )}
          <section className="metricGrid">
            {kpis.filter((kpi) => 'financeiro' in kpi ? ehProprietario : resumo).map((kpi) => (
              <article className="metricCard" key={kpi.label}>
                <span className={`metricIcon tone-${kpi.tone}`} style={{ marginBottom: 14, borderRadius: '50%' }}>
                  <kpi.icon size={19} />
                </span>
                <span>{kpi.label}</span>
                <strong className={'smaller' in kpi && kpi.smaller ? 'smaller' : undefined}>{kpi.value}</strong>
                <div className="metricDelta">
                  {'financeiro' in kpi && !relatorio ? (
                    <>
                      <span role={kpi.retry ? 'alert' : 'status'}>{kpi.delta}</span>
                      {kpi.retry && <button className="linkButton" type="button" onClick={kpi.retry}>{message('estado.tentar.novamente')}</button>}
                    </>
                  ) : <span className={kpi.deltaTone}>{kpi.delta}</span>}
                </div>
              </article>
            ))}
          </section>

          {ehProprietario ? (
            <div className="panelCard">
              <div className="panelCardHeader">
                <h2>{message("painel.entregas.em.andamento")}</h2>
                <button className="smallButton" type="button" onClick={() => navigate('/entregas')}>{message("painel.ver.todas")}</button>
              </div>
              <div className="ownerDeliveryList">
                {entregasConsulta.status === 'loading' && <LoadingState />}
                {entregasConsulta.status === 'error' && (
                  <ErrorState message={message('entrega.nao.foi.possivel.carregar.as.entregas')} onRetry={entregasConsulta.reload} />
                )}
                {entregasConsulta.data?.entregas.map(entrega => <button className="ownerDeliveryCard" key={entrega.id} type="button" onClick={() => navigate('/entregas?busca=' + encodeURIComponent(entrega.codigo))}>
                  <div><strong>{entrega.codigo}</strong><span>{entrega.destinatarioNome}</span><small>{entrega.bairroOrigem} → {entrega.bairroDestino}</small></div>
                  <div><small>{message("painel.entregador")}</small><span>{entrega.entregadorNome || message("painel.aguardando.designacao")}</span></div>
                  <div><span className={toneStatus(entrega.status)}>{labelStatus(entrega.status)}</span><strong>{money(entrega.valorFinal)}</strong></div>
                </button>)}
                {entregasConsulta.data?.entregas.length === 0 ? <p className="emptyNote">{message("painel.nenhuma.entrega.em.andamento")}</p> : null}
              </div>
            </div>
          ) : null}
        </div>

        {ehProprietario ? (
          <div className="dashSide">
            <div className="panelCard">
              <div className="panelCardHeader" style={{ paddingBottom: 6 }}>
                <h2>{message("painel.atividade.recente")}</h2>
                <button className="linkButton" type="button" onClick={() => navigate('/relatorios')}>{message("painel.ver.tudo")}</button>
              </div>
              <div className="timeline">
                {atividadeConsulta.status === 'loading' && <LoadingState />}
                {atividadeConsulta.status === 'error' && (
                  <ErrorState message={message('painel.atividade.indisponivel')} onRetry={atividadeConsulta.reload} />
                )}
                {timeline?.map((evento) => (
                  <div className="timelineItem" key={evento.id}>
                    <div className="timelineTrack">
                      <span className="timelineDot" style={{ color: evento.cor, background: `${evento.cor}22` }} />
                      <span className="timelineLine" />
                    </div>
                    <div className="timelineBody">
                      <time dateTime={evento.quando}>{horaCurta(evento.quando)}</time>
                      <p>{evento.texto}</p>
                      <small>{evento.clienteNome}</small>
                    </div>
                  </div>
                ))}
                {timeline?.length === 0 ? <p style={{ color: 'var(--faint)', fontSize: 13, padding: '8px 0' }}>{message("painel.sem.atividade.registrada.ainda")}</p> : null}
              </div>
            </div>

          </div>
        ) : null}
      </div>

    </main>
  );
}
