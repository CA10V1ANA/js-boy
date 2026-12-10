import { FormEvent, useEffect, useRef, useState } from 'react';
import { message, useLocale } from '../i18n';
import { api } from '../services/api';
import { apiErrorMessage } from '../services/apiError';
import { businessDate } from '../utils/businessDate';
import { ErrorState, FeedbackMessage, LoadingState } from './AsyncState';
import { Modal } from './Modal';

type Periodo = { inicio: string; fim: string };
type Fechamento = Periodo & {
  id: string;
  fechadoEm: string;
  reabertoEm: string | null;
  motivoReabertura: string | null;
  versao: number;
};
type Acao = { tipo: 'fechar'; periodo: Periodo } | { tipo: 'reabrir'; periodo: Fechamento };

function periodoMensal(mes: string): Periodo {
  const [ano, indice] = mes.split('-').map(Number);
  const ultimoDia = new Date(Date.UTC(ano, indice, 0)).getUTCDate();
  return { inicio: `${mes}-01`, fim: `${mes}-${ultimoDia}` };
}

export function FechamentosFinanceiros() {
  const locale = useLocale();
  const [ano, indice] = businessDate().split('-').map(Number);
  const ultimoMes = new Date(Date.UTC(ano, indice - 2, 1)).toISOString().slice(0, 7);
  const [mes, setMes] = useState(ultimoMes);
  const [lista, setLista] = useState<{ mes: string; itens: Fechamento[] } | null>(null);
  const [erroLista, setErroLista] = useState('');
  const [atualizacao, setAtualizacao] = useState(0);
  const [acao, setAcao] = useState<Acao | null>(null);
  const [motivo, setMotivo] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [erroAcao, setErroAcao] = useState('');
  const enviando = useRef(false);

  useEffect(() => {
    setErroLista('');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) return;
    const controller = new AbortController();
    api.get<Fechamento[]>('/financeiro/fechamentos', { params: periodoMensal(mes), signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setLista({ mes, itens: data });
      })
      .catch((reason) => {
        if (!controller.signal.aborted) {
          setErroLista(apiErrorMessage(reason, message("financeiro.fechamentos.erro.listar")));
        }
      });
    return () => controller.abort();
  }, [mes, atualizacao]);

  const itens = lista?.mes === mes ? lista.itens : null;
  const mesValido = /^\d{4}-(0[1-9]|1[0-2])$/.test(mes);
  const canClose = mesValido && mes <= ultimoMes && itens && !itens.some((item) => item.reabertoEm === null) && !erroLista;
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeZone: 'UTC' });
  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Fortaleza' });

  function formatPeriodo(periodo: Periodo) {
    const inicio = date.format(new Date(`${periodo.inicio}T00:00:00Z`));
    const fim = date.format(new Date(`${periodo.fim}T00:00:00Z`));
    return `${inicio} – ${fim}`;
  }

  function abrirModal(proxima: Acao) {
    setMotivo('');
    setErroAcao('');
    setFeedback('');
    setAcao(proxima);
  }

  async function enviar(event: FormEvent) {
    event.preventDefault();
    if (!acao || enviando.current || (acao.tipo === 'reabrir' && !motivo.trim())) return;
    enviando.current = true;
    setBusy(true);
    setErroAcao('');
    try {
      if (acao.tipo === 'fechar') {
        await api.post('/financeiro/fechamentos', null, { params: acao.periodo });
        setFeedback(message("financeiro.fechamentos.periodo.fechado"));
      } else {
        await api.post(`/financeiro/fechamentos/${acao.periodo.id}/reabrir`, null, {
          params: { motivo: motivo.trim() },
          headers: { 'If-Match': String(acao.periodo.versao) },
        });
        setFeedback(message("financeiro.fechamentos.periodo.reaberto"));
      }
      setAcao(null);
    } catch (reason) {
      setErroAcao(apiErrorMessage(reason, message("financeiro.fechamentos.erro.alterar")));
    } finally {
      setLista(null);
      setAtualizacao((valor) => valor + 1);
      enviando.current = false;
      setBusy(false);
    }
  }

  const actionLabel = message(acao?.tipo === 'reabrir' ? "financeiro.fechamentos.reabrir" : "financeiro.fechamentos.fechar.mes");
  return (
    <section className="panelCard financePanel financeClosings" aria-labelledby="finance-closings-title">
      <div className="panelCardHeader">
        <div>
          <h2 id="finance-closings-title">{message("financeiro.fechamentos.titulo")}</h2>
          <p>{message("financeiro.fechamentos.ajuda")}</p>
        </div>
      </div>
      <div className="financeForm">
        <div className="financeClosingActions">
          <label>{message("financeiro.fechamentos.mes")}
            <input type="month" value={mes} onChange={(event) => {
              setMes(event.target.value);
              setLista(null);
              setFeedback('');
            }} disabled={busy} />
          </label>
          <button type="button" className="secondaryButton" disabled={!canClose || busy}
            onClick={() => abrirModal({ tipo: 'fechar', periodo: periodoMensal(mes) })}>
            {message("financeiro.fechamentos.fechar.mes")}
          </button>
        </div>
        {feedback ? <FeedbackMessage tone="success">{feedback}</FeedbackMessage> : null}
        {erroLista ? <ErrorState message={erroLista} onRetry={() => setAtualizacao((valor) => valor + 1)} /> : null}
        {!erroLista && mesValido && !itens ? <LoadingState /> : null}
        {itens?.length === 0 ? <p className="emptyNote">{message("financeiro.fechamentos.sem.registros")}</p> : null}
        {itens && itens.length > 0 ? (
          <ul className="financeClosingList">
            {itens.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>{formatPeriodo(item)}</strong>
                  <p>{message("financeiro.fechamentos.fechado.em", { date: dateTime.format(new Date(item.fechadoEm)) })}</p>
                  {item.reabertoEm ? (
                    <p>{message("financeiro.fechamentos.reaberto.em", { date: dateTime.format(new Date(item.reabertoEm)) })} · {item.motivoReabertura}</p>
                  ) : null}
                </div>
                {!item.reabertoEm ? (
                  <button type="button" className="secondaryButton" disabled={busy}
                    onClick={() => abrirModal({ tipo: 'reabrir', periodo: item })}>
                    {message("financeiro.fechamentos.reabrir")}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <Modal open={acao !== null} title={actionLabel} onClose={() => !busy && setAcao(null)}>
        {acao ? (
          <form className="financeForm" onSubmit={enviar}>
            <p>{formatPeriodo(acao.periodo)}</p>
            {acao.tipo === 'fechar' ? (
              <p>{message("financeiro.fechamentos.aviso.fechar")}</p>
            ) : (
              <label>{message("financeiro.fechamentos.motivo")}
                <textarea required maxLength={500} value={motivo} onChange={(event) => setMotivo(event.target.value)} disabled={busy} />
              </label>
            )}
            {erroAcao ? <FeedbackMessage tone="error">{erroAcao}</FeedbackMessage> : null}
            <button type="submit" className="primaryButton" disabled={busy || (acao.tipo === 'reabrir' && !motivo.trim())}>
              {busy ? message("comum.processando") : actionLabel}
            </button>
          </form>
        ) : null}
      </Modal>
    </section>
  );
}
