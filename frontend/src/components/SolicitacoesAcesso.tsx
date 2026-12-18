import { KeyRound } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { formatDateTime, message, useLocale } from '../i18n';
import { api } from '../services/api';
import { extractApiError } from '../services/apiError';
import { formatPhone, onlyDigits } from '../utils/inputMasks';
import { ErrorState, FeedbackMessage, LoadingState } from './AsyncState';
import { Modal } from './Modal';

const endpoint = '/solicitacoes-de-acesso';

type Solicitacao = {
  id: string;
  cliente: boolean;
  nome: string;
  email: string;
  telefone: string | null;
  solicitadaEm: string;
};

export function SolicitacoesAcesso() {
  useLocale();
  const [solicitacoes, setSolicitacoes] = useState<Solicitacao[]>([]);
  const [buscando, setBuscando] = useState(true);
  const [falhaBusca, setFalhaBusca] = useState(false);
  const [revisao, setRevisao] = useState(0);
  const [selecionada, setSelecionada] = useState<Solicitacao | null>(null);
  const [copia, setCopia] = useState<'copiado' | 'manual' | null>(null);
  const [autorizacao, setAutorizacao] = useState<{ codigo: string; expiraEm: string } | null>(null);
  const [senha, setSenha] = useState('');
  const [identidadeConfirmada, setIdentidadeConfirmada] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erroSenha, setErroSenha] = useState('');
  const [resultado, setResultado] = useState<'salva' | 'encerrada' | null>(null);

  useEffect(() => {
    let ativa = true;
    setBuscando(true);
    setFalhaBusca(false);
    api.get<Solicitacao[]>(endpoint)
      .then(({ data }) => { if (ativa) setSolicitacoes(data); })
      .catch(() => { if (ativa) setFalhaBusca(true); })
      .finally(() => { if (ativa) setBuscando(false); });
    return () => { ativa = false; };
  }, [revisao]);

  function atualizar() {
    setRevisao(atual => atual + 1);
  }

  function abrir(solicitacao: Solicitacao) {
    setSelecionada(solicitacao);
    setSenha('');
    setIdentidadeConfirmada(false);
    setErroSenha('');
    setResultado(null);
  }

  function fechar() {
    if (salvando) return;
    setSelecionada(null);
    setAutorizacao(null);
    setCopia(null);
    setSenha('');
  }

  async function copiarCodigo(codigo: string) {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopia('copiado');
    } catch {
      setCopia('manual');
    }
  }

  async function redefinir(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selecionada || !identidadeConfirmada || salvando) return;
    if (new TextEncoder().encode(senha).length > 72) {
      setErroSenha(message('solicitacoes.acesso.senha.limite'));
      return;
    }

    setSalvando(true);
    setErroSenha('');
    try {
      if (selecionada.cliente) {
        const { data } = await api.post(`${endpoint}/${selecionada.id}/autorizar`, { identidadeConfirmada });
        setAutorizacao(data);
        setSolicitacoes(atual => atual.filter(item => item.id !== selecionada.id));
        return;
      }
      await api.post(`${endpoint}/${selecionada.id}/redefinir-senha`, { senha });
      setSolicitacoes(atual => atual.filter(item => item.id !== selecionada.id));
      setSelecionada(null);
      setSenha('');
      setResultado('salva');
    } catch (erro) {
      const falha = extractApiError(erro, message('solicitacoes.acesso.erro.senha'));
      if (falha.status === 404 || falha.status === 409) {
        setSelecionada(null);
        setSenha('');
        setResultado('encerrada');
        atualizar();
      } else {
        setErroSenha(falha.message);
      }
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="panelCard" aria-labelledby="solicitacoes-acesso-titulo">
      <div className="panelCardHeader">
        <h2 id="solicitacoes-acesso-titulo">{message('solicitacoes.acesso.titulo')}</h2>
        <button className="smallButton" type="button" onClick={atualizar} disabled={buscando}>
          {message('solicitacoes.acesso.atualizar')}
        </button>
      </div>
      {resultado && (
        <FeedbackMessage tone={resultado === 'salva' ? 'success' : 'error'}>
          {message(resultado === 'salva' ? 'solicitacoes.acesso.senha.salva' : 'solicitacoes.acesso.encerrada')}
        </FeedbackMessage>
      )}
      {buscando && <LoadingState />}
      {!buscando && falhaBusca && (
        <ErrorState message={message('solicitacoes.acesso.erro.lista')} onRetry={atualizar} />
      )}
      {!buscando && !falhaBusca && solicitacoes.length === 0 && (
        <div className="ownerDeliveryList"><p className="emptyNote">{message('solicitacoes.acesso.vazia')}</p></div>
      )}
      {!buscando && !falhaBusca && solicitacoes.length > 0 && (
        <div className="tableWrap">
          <table className="responsiveTable" aria-labelledby="solicitacoes-acesso-titulo">
            <thead>
              <tr>
                <th scope="col">{message('clientes.nome')}</th>
                <th scope="col">{message('clientes.contato')}</th>
                <th scope="col">{message('solicitacoes.acesso.data')}</th>
                <th scope="col">{message('clientes.acoes')}</th>
              </tr>
            </thead>
            <tbody>
              {solicitacoes.map(solicitacao => {
                const telefone = onlyDigits(solicitacao.telefone ?? '');
                const internacional = telefone.length > 11;
                return (
                  <tr key={solicitacao.id}>
                    <td data-label={message('clientes.nome')}>
                      <strong className="cellPrimary">{solicitacao.nome}</strong>
                    </td>
                    <td data-label={message('clientes.contato')}>
                      <div>
                        {telefone && (
                          <a className="cellPrimary" href={`tel:${internacional ? '+' : ''}${telefone}`}>
                            {internacional ? `+${telefone}` : formatPhone(telefone)}
                          </a>
                        )}
                        <span className="cellSub">{solicitacao.email}</span>
                      </div>
                    </td>
                    <td data-label={message('solicitacoes.acesso.data')}>
                      <time dateTime={solicitacao.solicitadaEm}>
                        {formatDateTime(solicitacao.solicitadaEm, { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Fortaleza' })}
                      </time>
                    </td>
                    <td data-label={message('clientes.acoes')}>
                      <button
                        type="button"
                        className="smallButton"
                        aria-label={message('solicitacoes.acesso.redefinir.de', { value1: solicitacao.nome })}
                        onClick={() => abrir(solicitacao)}
                      >
                        <KeyRound size={15} aria-hidden="true" /> {message('solicitacoes.acesso.redefinir')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={selecionada !== null} onClose={fechar} title={message('solicitacoes.acesso.redefinir')} maxWidth={480}>
        {autorizacao && (
          <div className="settingsForm compactForm">
            <p role="status">{message('recuperacao.entrega', {
              value1: selecionada?.nome ?? '',
              value2: formatDateTime(autorizacao.expiraEm, { dateStyle: 'short', timeStyle: 'short' }),
            })}</p>
            <label>
              {message('recuperacao.codigo')}
              <input readOnly autoComplete="off" value={autorizacao.codigo} onFocus={e => e.target.select()} />
            </label>
            <button type="button" className="smallButton" onClick={() => copiarCodigo(autorizacao.codigo)}>
              {message('recuperacao.copiar')}
            </button>
            {copia && <p role="status">{message(copia === 'copiado' ? 'recuperacao.copiado' : 'recuperacao.manual')}</p>}
            <button type="button" className="primaryButton" onClick={fechar}>{message('modal.fechar')}</button>
          </div>
        )}
        {selecionada && !autorizacao && (
          <form className="settingsForm compactForm" onSubmit={redefinir}>
            <p className="formHelp">{message('solicitacoes.acesso.confirmar.ajuda', { value1: selecionada.nome })}</p>
            <label className="checkboxLine wizardCheckbox">
              <input
                type="checkbox"
                required
                checked={identidadeConfirmada}
                disabled={salvando}
                onChange={event => setIdentidadeConfirmada(event.target.checked)}
              />
              <span>{message('solicitacoes.acesso.identidade.confirmada')}</span>
            </label>
            {selecionada.cliente ? (
              <p className="formHelp">{message('recuperacao.autorizar.ajuda')}</p>
            ) : (
              <>
                <label>
                  {message('clientes.senha.temporaria')}
                  <input
                    type="password"
                    minLength={12}
                    maxLength={72}
                    pattern="(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9]).{12,72}"
                    autoComplete="new-password"
                    aria-describedby="solicitacoes-acesso-requisitos"
                    value={senha}
                    disabled={salvando}
                    required
                    onChange={event => { setSenha(event.target.value); setErroSenha(''); }}
                  />
                </label>
                <p className="formHelp" id="solicitacoes-acesso-requisitos">{message('cliente.cadastro.requisitos.senha')}</p>
              </>
            )}
            {erroSenha && <FeedbackMessage tone="error">{erroSenha}</FeedbackMessage>}
            <button className="primaryButton" type="submit" disabled={!identidadeConfirmada || salvando}>
              {message(salvando ? 'comum.salvando' : selecionada.cliente ? 'recuperacao.autorizar' : 'solicitacoes.acesso.definir.senha')}
            </button>
          </form>
        )}
      </Modal>
    </section>
  );
}
