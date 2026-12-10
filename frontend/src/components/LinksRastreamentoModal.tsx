import { Copy, Link2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { formatDateTime, message, useLocale } from '../i18n';
import { api } from '../services/api';
import { apiErrorMessage } from '../services/apiError';
import { Entrega } from '../types';
import { EmptyState, ErrorState, FeedbackMessage, LoadingState } from './AsyncState';
import { Modal } from './Modal';

type LinkRastreamentoResumo = {
  id: string;
  codigoPublico: string;
  expiraEm: string | null;
  revogadoEm: string | null;
  acessos: number;
};

const prazoEmDias = 7;

export function LinksRastreamentoModal({ entrega, onClose }: {
  entrega: Pick<Entrega, 'id' | 'codigo'>;
  onClose: () => void;
}) {
  useLocale();
  const [links, setLinks] = useState<LinkRastreamentoResumo[]>([]);
  const [novoLink, setNovoLink] = useState<{ url: string; id: string } | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [erroLista, setErroLista] = useState('');
  const [erroAcao, setErroAcao] = useState('');
  const [confirmacao, setConfirmacao] = useState<string | null>(null);
  const endpoint = `/entregas/${entrega.id}/rastreamentos`;

  const carregar = useCallback(async () => {
    setLoading(true);
    setErroLista('');
    try {
      const { data } = await api.get<LinkRastreamentoResumo[]>(endpoint);
      setLinks(data);
    } catch (reason) {
      setErroLista(apiErrorMessage(reason, message('rastreamento.erro.listar')));
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => { void carregar(); }, [carregar]);

  async function gerar() {
    if (busy) return;
    setBusy(true);
    setErroAcao('');
    setCopiado(false);
    try {
      const expiraEm = new Date(Date.now() + prazoEmDias * 24 * 60 * 60 * 1000).toISOString();
      const { data } = await api.post<LinkRastreamentoResumo & { token: string }>(endpoint, null, { params: { expiraEm } });
      const url = new URL(`/rastrear/${encodeURIComponent(data.token)}`, window.location.origin).href;
      setNovoLink({ id: data.id, url });
      await carregar();
    } catch (reason) {
      setErroAcao(apiErrorMessage(reason, message('rastreamento.erro.gerar')));
    } finally {
      setBusy(false);
    }
  }

  async function revogar(id: string) {
    if (busy) return;
    setBusy(true);
    setErroAcao('');
    try {
      await api.delete(`${endpoint}/${id}`);
      setConfirmacao(null);
      if (novoLink?.id === id) {
        setNovoLink(null);
        setCopiado(false);
      }
      await carregar();
    } catch (reason) {
      setErroAcao(apiErrorMessage(reason, message('rastreamento.erro.revogar')));
    } finally {
      setBusy(false);
    }
  }

  async function copiar() {
    if (!novoLink) return;
    setErroAcao('');
    try {
      await navigator.clipboard.writeText(novoLink.url);
      setCopiado(true);
    } catch {
      setCopiado(false);
      setErroAcao(message('rastreamento.erro.copiar'));
    }
  }

  return (
    <Modal open onClose={() => !busy && onClose()} title={message('rastreamento.links')} eyebrow={entrega.codigo} maxWidth={640}>
      <p>{message('rastreamento.link.prazo', { dias: prazoEmDias })}</p>
      <button className="primaryButton" type="button" onClick={() => void gerar()} disabled={busy || loading || confirmacao !== null}>
        <Link2 size={17} aria-hidden="true" /> {message('rastreamento.gerar.link')}
      </button>
      {novoLink ? (
        <div className="modalFormGrid">
          <label>{message('rastreamento.link.publico')}
            <input value={novoLink.url} readOnly onFocus={event => event.currentTarget.select()} />
          </label>
          <button className="secondaryButton" type="button" onClick={() => void copiar()}>
            <Copy size={16} aria-hidden="true" /> {message('rastreamento.copiar.link')}
          </button>
        </div>
      ) : null}
      {copiado ? <FeedbackMessage tone="success">{message('rastreamento.link.copiado')}</FeedbackMessage> : null}
      {erroAcao ? <FeedbackMessage tone="error">{erroAcao}</FeedbackMessage> : null}
      {loading ? <LoadingState /> : erroLista ? <ErrorState message={erroLista} onRetry={() => void carregar()} /> : null}
      {!loading && !erroLista && links.length === 0 ? <EmptyState title={message('rastreamento.nenhum.link')} /> : null}
      {!loading && !erroLista && links.length > 0 ? (
        <ul className="trackingTimeline">
          {links.map(link => {
            const expirado = Boolean(link.expiraEm && Date.parse(link.expiraEm) <= Date.now());
            return (
              <li key={link.id}>
                <div>
                  <strong>{link.codigoPublico}</strong>
                  <div>{message(link.revogadoEm ? 'rastreamento.link.revogado' : expirado ? 'rastreamento.link.expirado' : 'rastreamento.link.ativo')}</div>
                  {link.expiraEm ? <div>{message('rastreamento.link.expira', { data: formatDateTime(link.expiraEm) })}</div> : null}
                </div>
                {confirmacao === link.id ? (
                  <div>
                    <p>{message('rastreamento.confirmar.revogacao')}</p>
                    <button type="button" className="secondaryButton" disabled={busy} onClick={() => setConfirmacao(null)}>{message('estado.voltar')}</button>
                    <button type="button" className="dangerButton" disabled={busy} onClick={() => void revogar(link.id)}>{message('rastreamento.revogar.link')}</button>
                  </div>
                ) : !link.revogadoEm && !expirado ? (
                  <button type="button" className="secondaryButton" disabled={busy || confirmacao !== null} onClick={() => setConfirmacao(link.id)}>
                    {message('rastreamento.revogar.link')}
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </Modal>
  );
}
