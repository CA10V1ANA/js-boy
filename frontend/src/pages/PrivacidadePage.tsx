import { formatDateTime, message, useLocale } from '../i18n';
import { domainLabel } from '../i18n/domain';
import { Download, Info, ShieldCheck, UserPlus, UserRoundX } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog, EmptyState, ErrorState, FeedbackMessage, LoadingState } from '../components/AsyncState';
import { api } from '../services/api';
import { apiErrorMessage } from '../services/apiError';
import { Cliente } from '../types';
import { titleCase } from '../utils/display';
import { formatPhone } from '../utils/inputMasks';

type StatusSolicitacao = 'REGISTRADA' | 'EM_ANALISE' | 'CONCLUIDA' | 'RECUSADA';
type SolicitacaoTitular = {
  id: string;
  clienteId: string;
  clienteNome: string;
  tipo: 'EXPORTACAO' | 'CORRECAO' | 'ANONIMIZACAO' | 'EXCLUSAO';
  status: StatusSolicitacao;
  solicitadaEm: string;
  concluidaEm?: string;
  justificativa?: string;
};

export function PrivacidadePage() {
  useLocale();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [clienteId, setClienteId] = useState('');
  const [justificativa, setJustificativa] = useState('');
  const [feedback, setFeedback] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [confirmError, setConfirmError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingClients, setLoadingClients] = useState(true);
  const [feedbackTone, setFeedbackTone] = useState<'success' | 'error'>('success');
  const [solicitacao, setSolicitacao] = useState<SolicitacaoTitular | null>(null);
  const [fila, setFila] = useState<SolicitacaoTitular[]>([]);
  const [encerradas, setEncerradas] = useState(false);
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [queueError, setQueueError] = useState('');

  const loadClients = useCallback(() => {
    setLoadingClients(true);
    return api.get<Cliente[]>('/clientes')
      .then(({ data }) => setClientes(data))
      .catch(() => { setFeedbackTone('error'); setFeedback(message("privacidade.nao.foi.possivel.carregar.os.clientes")); })
      .finally(() => setLoadingClients(false));
  }, []);

  const loadQueue = useCallback(async () => {
    setLoadingQueue(true);
    setQueueError('');
    try {
      const { data } = await api.get<SolicitacaoTitular[]>('/lgpd/solicitacoes', { params: { encerradas } });
      setFila(data);
    } catch (reason) {
      setQueueError(apiErrorMessage(reason, message('privacidade.fila.erro')));
    } finally {
      setLoadingQueue(false);
    }
  }, [encerradas]);

  useEffect(() => { void loadClients(); }, [loadClients]);
  useEffect(() => { void loadQueue(); }, [loadQueue]);

  async function alterarStatus(item: SolicitacaoTitular, status: StatusSolicitacao) {
    if (busy) return;
    setBusy(true);
    setFeedback('');
    try {
      await api.patch(`/lgpd/solicitacoes/${item.id}`, null, { params: { status } });
      if (solicitacao?.id === item.id && status !== 'EM_ANALISE') setSolicitacao(null);
      await loadQueue();
    } catch (reason) {
      setFeedbackTone('error');
      setFeedback(apiErrorMessage(reason, message('privacidade.fila.erro.status')));
    } finally {
      setBusy(false);
    }
  }

  async function exportar() {
    if (!clienteId || busy) return;
    setBusy(true); setFeedback('');
    try {
      const response = await api.get(`/lgpd/clientes/${clienteId}/exportacao`);
      const { createPersonalDataPdf } = await import('../reports/personalDataPdf');
      (await createPersonalDataPdf(response.data)).save('dados-do-cliente.pdf');
      setFeedbackTone('success'); setFeedback(message("privacidade.exportacao.gerada.e.registrada.para.entrega.segura.ao.titular"));
    } catch (reason) { setFeedbackTone('error'); setFeedback(apiErrorMessage(reason, message("privacidade.nao.foi.possivel.exportar"))); }
    finally { setBusy(false); }
  }

  async function anonimizar() {
    if (busy || !clienteId || !justificativa.trim()) return;
    setBusy(true); setFeedback(''); setConfirmError('');
    try {
      await api.post(`/lgpd/clientes/${clienteId}/anonimizacao`, null, {
        params: { justificativa, solicitacaoId: solicitacao?.id },
      });
      setFeedbackTone('success'); setFeedback(message("privacidade.cliente.anonimizado.registros.financeiros.foram.preservados"));
      setConfirm(false); setClienteId(''); setJustificativa(''); setSolicitacao(null);
      await Promise.all([loadClients(), loadQueue()]);
    }
    catch (reason) { setConfirmError(apiErrorMessage(reason, message("privacidade.nao.foi.possivel.anonimizar"))); }
    finally { setBusy(false); }
  }

  return <main className="page">
    <div className="pageHeader"><div><h2>{message("privacidade.privacidade")}</h2><p>{message("privacidade.atenda.solicitacoes.de.dados.pessoais.conforme.a.lgpd")}</p></div></div>
    <section className="infoBanner"><span className="infoBannerIcon"><ShieldCheck size={20} /></span><div><strong>{message("privacidade.o.que.voce.pode.fazer.aqui")}</strong><p>{message("privacidade.exportar.os.dados.de.um.cliente.para.entrega.ao.titular.ou.anonimiza")}</p></div></section>
    {feedback ? <FeedbackMessage tone={feedbackTone}>{feedback}</FeedbackMessage> : null}
    <section className="panelCard notificationPanel" aria-labelledby="privacy-queue-title">
      <div className="panelCardHeader">
        <h2 id="privacy-queue-title">{message('privacidade.fila.titulo')}</h2>
        <label><input type="checkbox" checked={encerradas} disabled={loadingQueue || busy}
          onChange={event => setEncerradas(event.target.checked)} /> {message('privacidade.fila.encerradas')}</label>
      </div>
      {loadingQueue ? <LoadingState /> : queueError ? <ErrorState message={queueError} onRetry={() => void loadQueue()} /> :
        fila.length === 0 ? <EmptyState title={message('privacidade.fila.vazia')} /> : fila.map(item => (
          <article key={item.id} className="notificationRow">
            <div>
              <h3>{item.clienteNome} · {domainLabel(item.tipo)}</h3>
              <p>{domainLabel(item.status)} · <time dateTime={item.solicitadaEm}>{formatDateTime(item.solicitadaEm)}</time></p>
              {item.justificativa && <p>{item.justificativa}</p>}
            </div>
            {!encerradas && <div className="quickLinks">
              {item.status === 'REGISTRADA' && <button className="secondaryButton" disabled={busy} type="button"
                onClick={() => void alterarStatus(item, 'EM_ANALISE')}>{message('privacidade.fila.analisar')}</button>}
              {item.tipo === 'ANONIMIZACAO' ? (
                <a href="#privacy-client" className="secondaryButton" onClick={() => {
                  setSolicitacao(item); setClienteId(item.clienteId); setJustificativa('');
                }}>{message('privacidade.fila.preparar')}</a>
              ) : <button className="secondaryButton" disabled={busy} type="button"
                onClick={() => void alterarStatus(item, 'CONCLUIDA')}>{message('privacidade.fila.marcar.concluida')}</button>}
              <button className="secondaryButton" disabled={busy} type="button"
                onClick={() => void alterarStatus(item, 'RECUSADA')}>{message('privacidade.fila.recusar')}</button>
            </div>}
          </article>
        ))}
    </section>
    <section className="panelCard privacyPanel" id="privacy-client">
      <div className="privacyIdentity"><span className="panelIcon"><Info size={18} /></span><div><h2>{message("privacidade.identifique.a.solicitacao")}</h2><p>{message("privacidade.confirme.a.identidade.do.titular.antes.de.executar.qualquer.acao")}</p></div></div>
      {loadingClients ? <p>{message("privacidade.carregando.clientes")}</p> : clientes.length === 0 ? (
        <div className="emptyState">
          <UserPlus size={24} />
          <strong>{message("privacidade.nenhum.cliente.cadastrado")}</strong>
          <span>{message("privacidade.cadastre.um.cliente.para.habilitar.a.exportacao.e.as.demais.acoes.de")}</span>
          <Link className="secondaryButton" to="/clientes">{message("privacidade.cadastrar.cliente")}</Link>
        </div>
      ) : (
        <div className="privacyFields"><label>{message("privacidade.cliente")}<select required disabled={busy} value={clienteId} onChange={(event) => { setClienteId(event.target.value); setSolicitacao(null); }}><option value="">{message("privacidade.selecione.o.cliente")}</option>{clientes.map((cliente) => <option key={cliente.id} value={cliente.id}>{titleCase(cliente.nome)} · {formatPhone(cliente.telefone)}</option>)}</select></label><label>{message("privacidade.justificativa")}<input maxLength={500} disabled={busy} placeholder={message("privacidade.informe.o.motivo.e.a.base.da.solicitacao")} value={justificativa} onChange={(event) => setJustificativa(event.target.value)} /></label></div>
      )}
      {solicitacao && <p>{message('privacidade.fila.solicitacao.selecionada', { cliente: solicitacao.clienteNome })}</p>}
    </section>
    <section className="adminList privacyActionsList"><div className="tableWrap"><table className="responsiveTable"><thead><tr><th>{message("privacidade.solicitacao")}</th><th>{message("privacidade.o.que.acontece")}</th><th>{message("privacidade.requisito")}</th><th style={{ textAlign: 'right' }}>{message("privacidade.acao")}</th></tr></thead><tbody>
      <tr><td data-label={message("privacidade.solicitacao")}><strong className="cellPrimary">{message("privacidade.exportar.dados")}</strong><span className="cellSub">{message("privacidade.direito.de.acesso.do.titular")}</span></td><td data-label={message("privacidade.o.que.acontece")}>{message("privacidade.gera.um.arquivo.json.com.os.dados.cadastrados")}</td><td data-label={message("privacidade.requisito")}>{message("privacidade.cliente.selecionado")}</td><td data-label={message("privacidade.acao")}><button className="secondaryButton" type="button" disabled={busy || !clienteId} title={!clienteId ? message("privacidade.selecione.um.cliente.acima") : undefined} onClick={() => void exportar()}><Download size={16} /> {message("privacidade.exportar.dados")}</button></td></tr>
      <tr><td data-label={message("privacidade.solicitacao")}><strong className="cellPrimary">{message("privacidade.anonimizar.cliente")}</strong><span className="cellSub">{message("privacidade.remocao.de.dados.pessoais")}</span></td><td data-label={message("privacidade.o.que.acontece")}>{message("privacidade.remove.dados.pessoais.e.desativa.o.acesso")}</td><td data-label={message("privacidade.requisito")}>{message("privacidade.cliente.e.justificativa")}</td><td data-label={message("privacidade.acao")}><button className="dangerButton" disabled={busy || !clienteId || !justificativa.trim()} type="button" onClick={() => setConfirm(true)}><UserRoundX size={16} /> {message("privacidade.anonimizar")}</button></td></tr>
    </tbody></table></div></section>
    <ConfirmDialog open={confirm} title={message("privacidade.anonimizar.cliente.2")} description={message("privacidade.a.acao.remove.dados.pessoais.e.desativa.o.acesso.registros.financeir")} confirmLabel={message('privacidade.anonimizar')} danger holdToConfirm busy={busy} error={confirmError} onCancel={() => { setConfirm(false); setConfirmError(''); }} onConfirm={() => void anonimizar()} />
  </main>;
}
