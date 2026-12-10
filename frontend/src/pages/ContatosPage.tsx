import { useCallback, useEffect, useState } from 'react';
import { EmptyState, ErrorState, FeedbackMessage, LoadingState } from '../components/AsyncState';
import { formatDateTime, message, useLocale } from '../i18n';
import { domainLabel } from '../i18n/domain';
import { api } from '../services/api';
import { apiErrorMessage } from '../services/apiError';
import { formatPhone } from '../utils/inputMasks';

const statuses = ['NOVA', 'EM_ANALISE', 'CONCLUIDA', 'DESCARTADA'] as const;
type Status = typeof statuses[number];
type Contato = {
  id: string;
  protocolo: string;
  nome: string;
  empresa?: string;
  email: string;
  telefone: string;
  mensagem: string;
  status: Status;
  criadoEm: string;
};

export function ContatosPage() {
  useLocale();
  const [items, setItems] = useState<Contato[]>([]);
  const [filter, setFilter] = useState<Status | ''>('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [updateError, setUpdateError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const { data } = await api.get<Contato[]>('/contatos', { params: { status: filter || undefined } });
      setItems(data);
    } catch (reason) {
      setLoadError(apiErrorMessage(reason, message('leads.erro.carregar')));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { void load(); }, [load]);

  async function update(id: string, status: Status) {
    if (busy) return;
    setBusy(true);
    setUpdateError('');
    try {
      const { data } = await api.patch<Contato>(`/contatos/${id}/status`, { status });
      setItems(current => current.flatMap(item => item.id !== id ? [item] : !filter || data.status === filter ? [data] : []));
    } catch (reason) {
      setUpdateError(apiErrorMessage(reason, message('leads.erro.status')));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <header className="pageHeader"><div><h2>{message('leads.titulo')}</h2><p>{message('leads.descricao')}</p></div></header>
      <div className="deliveryFilters">
        <label>{message('leads.situacao')}
          <select value={filter} disabled={loading || busy} onChange={event => setFilter(event.target.value as Status | '')}>
            <option value="">{message('leads.situacoes.todas')}</option>
            {statuses.map(status => <option key={status} value={status}>{domainLabel(status)}</option>)}
          </select>
        </label>
      </div>
      {updateError && <FeedbackMessage tone="error">{updateError}</FeedbackMessage>}
      {loading ? <LoadingState /> : loadError ? <ErrorState message={loadError} onRetry={() => void load()} /> :
        items.length === 0 ? <EmptyState title={message('leads.vazio')} /> : (
          <section className="panelCard notificationPanel" aria-label={message('leads.titulo')}>
            {items.map(item => (
              <article className="notificationRow" key={item.id}>
                <div>
                  <h2>{item.nome}{item.empresa ? ` · ${item.empresa}` : ''}</h2>
                  <p>{item.protocolo} · <time dateTime={item.criadoEm}>{formatDateTime(item.criadoEm)}</time></p>
                  <p><a href={`mailto:${item.email}`}>{item.email}</a> · <a href={`tel:${item.telefone}`}>{formatPhone(item.telefone)}</a></p>
                  <details><summary>{message('leads.ver.mensagem')}</summary><p>{item.mensagem}</p></details>
                </div>
                <label>{message('leads.situacao')} <select value={item.status} disabled={busy}
                  aria-label={message('leads.situacao.protocolo', { protocolo: item.protocolo })}
                  onChange={event => void update(item.id, event.target.value as Status)}>
                  {statuses.map(status => <option key={status} value={status}>{domainLabel(status)}</option>)}
                </select></label>
              </article>
            ))}
          </section>
        )}
    </main>
  );
}
