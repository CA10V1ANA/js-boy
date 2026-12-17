import { DeliveryBadge, FilterChips, SearchInput, StatusTimeline } from '../components/ClientControls';
import { ClientOverview, CurrentDelivery, RouteLine, closed, price, trackUrl } from '../components/ClientOverview';
import { DeliveryRequest, RequestSuccess } from '../components/DeliveryRequest';
import { AppearancePreferences } from '../components/AppearancePreferences';
import { dueDate } from '../utils/clientBalances';
import { emitToast } from '../services/toastBus';
import { domainLabel } from '../i18n/domain';
import { message, useLocale } from '../i18n';
import { operationalDay, portalDate as date } from '../components/PortalOverview';
import { ContaClienteEdicao } from "../components/ContaClienteEdicao";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { SegurancaConta } from "../components/SegurancaConta";
import { Endereco } from "./EnderecosPage";
import { FileCheck2, Mail, MapPin, Phone } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  EmptyState,
  ErrorState,
  FeedbackMessage,
  LoadingState,
} from "../components/AsyncState";
import { Modal } from "../components/Modal";
import { OperacaoEntrega } from "../components/OperacaoEntrega";
import { whatsappHref } from '../utils/whatsapp';
import { api } from "../services/api";
import { apiErrorMessage } from "../services/apiError";
import {
  Cliente,
  ConfiguracaoEmpresa,
  EntregaCliente,
  Pagamento,
  StatusEntrega,
} from "../types";
import type { Comprovante, SolicitacaoEntrega } from "../types/p2";
import { titleCase } from "../utils/display";
import { formatPhone } from "../utils/inputMasks";

type PortalData = {
  cliente: Cliente;
  entregas: EntregaCliente[];
  pagamentos: Pagamento[];
  contato: ConfiguracaoEmpresa;
};
type Ocorrencia = { id: string; tipo: string; motivo: string; proximaAcao: string; ocorridaEm: string };
type Detail = { ocorrencias: Ocorrencia[] | null; comprovantes: Comprovante[] };
type Tab = "RESUMO" | "ENTREGAS" | "CONTA";
const emptyRequest: SolicitacaoEntrega = {
  enderecoOrigem: "",
  bairroOrigem: "",
  enderecoDestino: "",
  bairroDestino: "",
  destinatarioNome: "",
  destinatarioTelefone: "",
  descricaoMercadoria: "",
  observacoes: "",
  distanciaKm: 0,
  formaPagamento: "DINHEIRO",
};
function group(status: StatusEntrega) {
  if (status === 'ENTREGUE') return 'done';
  if (status === 'CANCELADA') return 'closed';
  if (closed.includes(status)) return status;
  return ['SOLICITADA','CONFIRMADA','AGENDADA','AGUARDANDO_ENTREGADOR'].includes(status) ? 'waiting' : 'active';
}
const statusLabel = domainLabel;
function localDatetime(v?: string) {
  if (!v) return undefined;
  const d = new Date(v);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
export function ClientePortalPage() {
  useLocale();
  const [data, setData] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const showError = (text: string) => setFeedback({ tone: "error", text });
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const tab: Tab = location.pathname.includes("/entregas")
    ? "ENTREGAS"
    : location.pathname.includes("/conta")
      ? "CONTA"
      : "RESUMO";
  const [enderecos, setEnderecos] = useState<Endereco[]>([]);
  const [busca, setBusca] = useState("");
  const [editing, setEditing] = useState<{ id: string; versao: number } | null>(
    null,
  );
  const [cancelamento, setCancelamento] = useState<{
    id: string;
    versao: number;
  } | null>(null);
  const [motivoCancelamento, setMotivoCancelamento] = useState("");
  const [statusFiltro, setStatusFiltro] = useState("");
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");
  const requestOpen = params.get('solicitar') === '1';
  const tracking = params.get('acompanhar');
  const [success,setSuccess] = useState<string | null>(null);
  const [request, setRequest] = useState(emptyRequest);
  const [sending, setSending] = useState(false);
  const [detail, setDetail] = useState<Record<string, Detail>>({});
  const [detailLoading, setDetailLoading] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [cliente, entregas, pagamentos, contato] = await Promise.all([
        api.get<Cliente>("/cliente/me"),
        api.get<EntregaCliente[]>("/cliente/entregas"),
        api.get<Pagamento[]>("/cliente/pagamentos"),
        api.get<ConfiguracaoEmpresa>("/cliente/contato"),
      ]);
      setData({
        cliente: cliente.data,
        entregas: entregas.data,
        pagamentos: pagamentos.data,
        contato: contato.data,
      });
    } catch (reason) {
      setError(
        apiErrorMessage(reason, message("portal.cliente.nao.foi.possivel.carregar.seu.portal")),
      );
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function submit(request: SolicitacaoEntrega) {
    if (sending) return;
    setSending(true);
    setFeedback(null);
    try {
      const payload = {
        ...request,
        distanciaKm: Number(request.distanciaKm),
        fusoHorario: request.agendadaInicio
          ? Intl.DateTimeFormat().resolvedOptions().timeZone
          : undefined,
        agendadaInicio: request.agendadaInicio
          ? new Date(request.agendadaInicio).toISOString()
          : undefined,
        agendadaFim: request.agendadaFim
          ? new Date(request.agendadaFim).toISOString()
          : undefined,
      };
      const result = editing
        ? await api.put<EntregaCliente>('/cliente/entregas/' + editing.id, payload, {
            headers: { 'If-Match': String(editing.versao) },
          })
        : await api.post<EntregaCliente>('/cliente/entregas', payload);
      setSuccess(result?.data?.codigo || '');
      setEditing(null);
      setRequest(emptyRequest);
      document.documentElement.scrollTo?.({ top: 0, behavior: 'instant' });
      await load();
    } catch (reason) {
      showError(
        apiErrorMessage(reason, message("portal.cliente.nao.foi.possivel.enviar.a.solicitacao")),
      );
    } finally {
      setSending(false);
    }
  }

  function openRequest() {
    setEditing(null);
    setRequest(emptyRequest);
    setFeedback(null);
    setSuccess(null);
    navigate(location.pathname + '?solicitar=1');
  }

  useEffect(() => {
    if (!requestOpen) {
      setSuccess(null);
      setFeedback(null);
      setEditing(null);
      setRequest(emptyRequest);
    }
  }, [requestOpen]);

  useEffect(() => {
    if (!tracking || !data?.entregas.some(e=>e.id===tracking)) return;
    let active = true;
    const timer = setInterval(async () => {
      if (document.hidden) return;
      try {
        const response = await api.get<EntregaCliente>('/cliente/entregas/' + encodeURIComponent(tracking));
        if (active) setData(current => current && ({ ...current, entregas: current.entregas.map(e => e.id === tracking ? response.data : e) }));
      } catch (reason) {
        if (active) showError(apiErrorMessage(reason,message('portal.cliente.nao.foi.possivel.carregar.os.detalhes')));
      }
    }, 30000);
    return () => { active = false; clearInterval(timer); };
  }, [tracking, !!data]);

  useEffect(() => {
    if (!requestOpen) return;
    let active = true;
    api
      .get<Endereco[]>("/cliente/enderecos")
      .then((r) => {
        if (active) setEnderecos(r.data);
      })
      .catch((r) => {
        if (active)
          showError(
            apiErrorMessage(
              r,
              message("portal.cliente.nao.foi.possivel.carregar.enderecos.frequentes"),
            ),
          );
      });
    return () => {
      active = false;
    };
  }, [requestOpen]);
  function repetirPedido(delivery: EntregaCliente) {
    setFeedback(null);
    setEditing(null);
    setRequest({
      ...emptyRequest,
      enderecoOrigem: delivery.enderecoOrigem,
      bairroOrigem: delivery.bairroOrigem,
      enderecoDestino: delivery.enderecoDestino,
      bairroDestino: delivery.bairroDestino,
      destinatarioNome: delivery.destinatarioNome,
      descricaoMercadoria: delivery.descricaoMercadoria,
    });
    setDetail({});
    navigate(location.pathname + '?solicitar=1');
  }

  async function editarPedido(id: string) {
    try {
      const r = await api.get<{
        solicitacao: SolicitacaoEntrega;
        versao: number;
      }>(`/cliente/entregas/${id}/edicao`);
      setEditing({ id, versao: r.data.versao });
      setRequest({
        ...r.data.solicitacao,
        observacoes: r.data.solicitacao.observacoes || "",
        agendadaInicio: localDatetime(r.data.solicitacao.agendadaInicio),
        agendadaFim: localDatetime(r.data.solicitacao.agendadaFim),
      });
      setFeedback(null);
      setDetail({});
      navigate(location.pathname + '?solicitar=1');
    } catch (e) {
      showError(apiErrorMessage(e, message("portal.cliente.nao.foi.possivel.editar")));
    }
  }
  async function cancelarPedido(id: string) {
    try {
      const r = await api.get<{ versao: number }>(
        `/cliente/entregas/${id}/cancelamento`,
      );
      setCancelamento({ id, versao: r.data.versao });
      setFeedback(null);
      setMotivoCancelamento("");
    } catch (e) {
      showError(
        apiErrorMessage(e, message("portal.cliente.nao.foi.possivel.consultar.a.solicitacao")),
      );
    }
  }
  async function loadDetail(deliveryId: string) {
    if (detailLoading) return;
    setDetailLoading(deliveryId);
    try {
      const [proofs, occurrences] = await Promise.all([
        api.get<Comprovante[]>(`/cliente/entregas/${deliveryId}/comprovantes`),
        api.get<Ocorrencia[]>(`/cliente/entregas/${deliveryId}/ocorrencias`).then(({ data }) => data, () => null),
      ]);
      setDetail({
        [deliveryId]: { ocorrencias: occurrences, comprovantes: proofs.data },
      });
    } catch (reason) {
      showError(
        apiErrorMessage(reason, message("portal.cliente.nao.foi.possivel.carregar.os.detalhes")),
      );
    } finally {
      setDetailLoading("");
    }
  }

  useEffect(() => {
    const id = params.get("entrega");
    if (id) {
      setBusca(''); setStatusFiltro(''); setInicio(''); setFim('');
    }
    if (data && id && data.entregas.some((e) => e.id === id) && !detail[id])
      void loadDetail(id);
  }, [data, params.get("entrega")]);

  function openProof(deliveryId: string, proofId: string) {
    void api
      .get(`/comprovantes/${deliveryId}/${proofId}/arquivo`, {
        responseType: "blob",
      })
      .then((response) =>
        window.open(URL.createObjectURL(response.data), "_blank", "noopener"),
      );
  }

  if (requestOpen && success !== null) return <RequestSuccess code={success} restart={openRequest}/>;
  if (loading)
    return (
      <main className="page">
        <LoadingState label={message("portal.cliente.montando.seu.portal")} />
      </main>
    );
  if (error || !data)
    return (
      <main className="page">
        <ErrorState
          message={error || message("portal.cliente.nao.foi.possivel.carregar.seu.portal")}
          onRetry={() => void load()}
        />
      </main>
    );
  const companyAddress = [
    data.contato.logradouro,
    data.contato.numero,
    data.contato.bairro,
    data.contato.cidade,
    data.contato.estado,
  ]
    .filter(Boolean)
    .join(", ");
  if (requestOpen) return <DeliveryRequest initial={request} addresses={enderecos} onSend={submit}
    adjusted={data.entregas.find(e => e.id === editing?.id)?.vencimentoAjustado}
    onClose={() => navigate(location.pathname)} busy={sending} error={feedback?.text} />;
  if (tracking) {
    const delivery = data.entregas.find(e => e.id === tracking);
    return <main className="track-wrap">
      <Link className="btn btn-ghost btn-sm" to="/portal">← {message('portal.web.back')}</Link>
      {feedback && <FeedbackMessage tone={feedback.tone}>{feedback.text}</FeedbackMessage>}
      {delivery ? <CurrentDelivery delivery={delivery} expanded/> : <EmptyState title={message('portal.cliente.nenhuma.entrega.vinculada')}/>}
    </main>;
  }
  const filtered = Boolean(busca || statusFiltro || inicio || fim);
  const requestButton = <button type="button" className="btn btn-primary" onClick={openRequest}>
    {message('navegacao.solicitar.entrega')}
  </button>;
  const deliveryList = (deliveries: EntregaCliente[]) =>
    deliveries.length === 0 ? (
      <EmptyState
        action={filtered ? <button className="secondaryButton" onClick={() => {
          setBusca(''); setStatusFiltro(''); setInicio(''); setFim('');
        }}>{message('portal.ui.clear')}</button> : requestButton}
        title={message(filtered ? 'portal.ui.empty' : 'portal.cliente.nenhuma.entrega.vinculada')}
        description={message("portal.cliente.suas.solicitacoes.e.entregas.aparecerao.aqui")}
      />
    ) : (
      <div className="delivery-grid stagger">
        {deliveries.map(delivery => (
          <article className="card delivery" key={delivery.id}>
            <div className="delivery-head"><b>{delivery.codigo}</b><DeliveryBadge status={delivery.status}/></div>
            <RouteLine delivery={delivery} compact/>
            <StatusTimeline status={delivery.status} mini/>
            <div className="delivery-meta"><span>{date(delivery.criadoEm)}</span><span>{delivery.descricaoMercadoria}</span>
              <span>{message('portal.cliente.valor')} <b>{price(delivery)}</b></span></div>
            <div className="acts">
              <button className="btn btn-ghost btn-sm" disabled={!!detailLoading} onClick={() => void loadDetail(delivery.id)}>
                {message(detailLoading === delivery.id ? 'portal.cliente.carregando' : 'portal.web.details')}</button>
              {!closed.includes(delivery.status) && <Link className="btn btn-dark btn-sm" to={trackUrl(delivery.id)}>{message('portal.cliente.acompanhar.entrega')}</Link>}
              {['SOLICITADA','CONFIRMADA','AGENDADA','AGUARDANDO_ENTREGADOR','ENTREGADOR_DESIGNADO'].includes(delivery.status) &&
                <button className="btn btn-danger btn-sm" onClick={() => void cancelarPedido(delivery.id)}>{message('portal.cliente.cancelar.solicitacao')}</button>}
            </div>
            {detail[delivery.id] ? (
              <Modal drawer open title={delivery.codigo} onClose={() => {
                setDetail({});
                if (params.has('entrega')) navigate('/portal/entregas', { replace: true });
              }}>
                <div className="drawerIntro">
                  <DeliveryBadge status={delivery.status} />
                  {delivery.status === 'SOLICITADA' && <button className="secondaryButton" onClick={() => void editarPedido(delivery.id)}>{message('portal.cliente.editar.solicitacao')}</button>}
                  <button className="secondaryButton" onClick={() => repetirPedido(delivery)}>{message('portal.cliente.repetir.solicitacao')}</button>
                  <Link className="secondaryButton" to={`/conversas?entrega=${delivery.id}`}>{message('portal.cliente.conversar')}</Link>
                </div>
                <div className="jb">
                  <StatusTimeline status={delivery.status} />
                  <RouteLine delivery={delivery} compact />
                </div>
                {delivery.status !== 'CANCELADA' && delivery.vencimento && <p>{message('portal.ui.due')} · {dueDate(delivery.vencimento)}</p>}
                <OperacaoEntrega entregaId={delivery.id} />
                <div className="clientDeliveryDetail">
                  <div className="deliveryTimeline">
                    {delivery.historico.map((h, i) => (
                      <div key={i}>
                        <span className="done" />
                        <div>
                          <strong>{statusLabel(h.novoStatus)}</strong>
                          <small>{date(h.alteradoEm)}</small>
                        </div>
                      </div>
                    ))}
                  </div>
                  {detail[delivery.id].ocorrencias === null ? (
                    <p role="status">{message('portal.cliente.ocorrencias.erro')}</p>
                  ) : detail[delivery.id].ocorrencias?.length ? (
                    <section aria-label={message('portal.cliente.ocorrencias')}>
                      <h3>{message('portal.cliente.ocorrencias')}</h3>
                      <ul>
                        {detail[delivery.id].ocorrencias?.map(item => (
                          <li key={item.id}>
                            <strong>{domainLabel(item.tipo)}</strong> · <time dateTime={item.ocorridaEm}>{date(item.ocorridaEm)}</time>
                            <p>{item.motivo}</p>
                            <p>{item.proximaAcao}</p>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                  <div className="proofLinks">
                    {detail[delivery.id].comprovantes.length
                      ? detail[delivery.id].comprovantes.map((proof) => (
                          <button
                            key={proof.id}
                            className="proofLink"
                            type="button"
                            onClick={() => openProof(delivery.id, proof.id)}
                          >
                            <FileCheck2 size={16} /> {message("portal.cliente.comprovante.de")}{" "}
                            {statusLabel(proof.tipo)}
                          </button>
                        ))
                      : null}
                  </div>
                </div>
              </Modal>
            ) : null}
          </article>
        ))}
      </div>
    );

  return (
    <main>
      {feedback && !cancelamento && <FeedbackMessage tone={feedback.tone}>{feedback.text}</FeedbackMessage>}
      {tab === 'RESUMO' && <ClientOverview {...data}/>}
      {tab === "ENTREGAS" ? (
        <section>
          <div className="toolbar">
            <FilterChips label={message('portal.cliente.status')} value={statusFiltro} onChange={setStatusFiltro}
              options={[
                ['',message('cliente.pagamentos.todas')],['active',message('portal.cliente.em.andamento')],
                ['waiting',message('portal.web.waiting')],['done',message('portal.web.completed')],
                ['closed',message('portal.web.canceled')],
                ...(['DEVOLVIDA','FALHA_OPERACIONAL'] as const)
                  .filter(status => data.entregas.some(e => e.status === status))
                  .map((status): [string,string] => [status, statusLabel(status)]),
              ]}/>
            <SearchInput label={message('portal.cliente.buscar.entrega')} value={busca} onChange={setBusca} placeholder={message('portal.web.search')}/>
          </div>
          <details className="dateRange"><summary>{message('portal.web.period')}</summary><div className="fields">
            <label className="field">
              {message("portal.cliente.de")} <input
                type="date"
                value={inicio}
                onChange={(e) => setInicio(e.target.value)}
              />
            </label>
            <label className="field">
              {message("portal.cliente.ate")} <input
                type="date"
                value={fim}
                onChange={(e) => setFim(e.target.value)}
              />
            </label>
          </div></details>
          {deliveryList(
            data.entregas.filter(
              (e) =>
                [e.codigo, e.destinatarioNome, e.enderecoDestino, e.enderecoOrigem, e.bairroOrigem, e.bairroDestino, e.descricaoMercadoria, e.status, statusLabel(e.status)]
                  .join(" ")
                  .toLowerCase()
                  .includes(busca.toLowerCase()) &&
                (!statusFiltro || group(e.status) === statusFiltro) &&
                (!inicio || operationalDay(e.criadoEm) >= inicio) &&
                (!fim || operationalDay(e.criadoEm) <= fim),
            ),
          )}
        </section>
      ) : null}
      {tab === "CONTA" ? (
        <div className="account-grid">
          <section className="card card-pad profileEditor">
            <h3>{message('portal.web.info')}</h3>
            <p>{titleCase(data.cliente.nome)}</p>
            <ContaClienteEdicao
              cliente={data.cliente}
              onChange={cliente => setData(current => current ? { ...current, cliente } : current)}
            />
          </section>
          <aside className="profileOptions">
            <section className="card card-pad">
              <h3>{message('portal.web.appearance')}</h3>
              <p>{message('portal.web.theme')}</p>
              <AppearancePreferences />
            </section>
            <section className="card card-pad">
              <details><summary>{message('conta.seguranca.seguranca.da.conta')}</summary><SegurancaConta /></details>
            </section>
            <section className="card card-pad">
              <h3>{message('portal.cliente.contato.da.js.boy')}</h3>
              <p>{data.contato.horarioAtendimento}</p>
            <ul className="portalContacts">
              {data.contato.telefone ? (
                <li>
                  <Phone size={17} />
                  <a href={`tel:${data.contato.telefone}`}>
                    {formatPhone(data.contato.telefone)}
                  </a>
                </li>
              ) : null}
              {data.contato.whatsapp ? (
                <li>
                  <Phone size={17} />
                  <a href={whatsappHref(data.contato.whatsapp, undefined, false)}>
                    {message("portal.cliente.whatsapp")} </a>
                </li>
              ) : null}
              {data.contato.email ? (
                <li>
                  <Mail size={17} />
                  <a href={`mailto:${data.contato.email}`}>
                    {data.contato.email}
                  </a>
                </li>
              ) : null}
              {companyAddress ? (
                <li>
                  <MapPin size={17} />
                  {companyAddress}
                </li>
              ) : null}
            </ul>
            </section>
          </aside>
        </div>
      ) : null}

      <Modal
        open={!!cancelamento}
        onClose={() => !sending && setCancelamento(null)}
        title={message("portal.cliente.cancelar.solicitacao")}
      >
        <form
          className="settingsForm"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!cancelamento || sending) return;
            setSending(true);
            setFeedback(null);
            try {
              await api.post(
                "/cliente/entregas/" + cancelamento.id + "/cancelar",
                { motivo: motivoCancelamento },
                { headers: { "If-Match": String(cancelamento.versao) } },
              );
              emitToast(message('servidor.entrega.cancelada'), 'success');
              setCancelamento(null);
              await load();
            } catch (r) {
              showError(apiErrorMessage(r, message("portal.cliente.nao.foi.possivel.cancelar")));
            } finally {
              setSending(false);
            }
          }}
        >
          {feedback?.tone === "error" ? <FeedbackMessage tone="error">{feedback.text}</FeedbackMessage> : null}
          <p>
            {message("portal.cliente.o.cancelamento.depende.do.estado.atual.e.da.ausencia.de.recebimento")} </p>
          <label>
            {message("portal.cliente.motivo")} <input
              required
              maxLength={500}
              value={motivoCancelamento}
              onChange={(e) => setMotivoCancelamento(e.target.value)}
            />
          </label>
          <button className="primaryButton" disabled={sending}>
            {message("portal.cliente.confirmar.cancelamento")} </button>
        </form>
      </Modal>
    </main>
  );
}
