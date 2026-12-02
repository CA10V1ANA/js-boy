import { type FormEvent, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { message, useLocale } from '../i18n';
import { domainLabel } from '../i18n/domain';
import { api } from '../services/api';
import { apiErrorMessage } from '../services/apiError';
import type { Entrega, Entregador, StatusEntrega } from '../types';
import { FeedbackMessage } from './AsyncState';

const statusComDesignacaoDireta = new Set<StatusEntrega>([
  'CONFIRMADA',
  'AGENDADA',
  'AGUARDANDO_ENTREGADOR',
  'ENTREGADOR_DESIGNADO',
]);

type DespachoEntregasRecentesProps = {
  entregas: Entrega[];
  entregadores: Entregador[];
  onAtualizada: (entrega: Entrega) => void;
};

type AcaoEntregaProps = {
  entrega: Entrega;
  entregadores: Entregador[];
  onAtualizada: DespachoEntregasRecentesProps['onAtualizada'];
};

function AcaoEntrega({ entrega, entregadores, onAtualizada }: AcaoEntregaProps) {
  const [entregadorId, setEntregadorId] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const exigeConfirmacao = entrega.status === 'SOLICITADA';
  const podeSalvar = !salvando && (exigeConfirmacao || Boolean(entregadorId));
  const rotuloAcao = exigeConfirmacao ? 'despacho.confirmar.entrega' : 'entregas.designar';

  async function atualizar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!podeSalvar) return;

    setErro('');
    setSalvando(true);
    try {
      const acao = exigeConfirmacao ? 'status' : 'entregador';
      const dados = exigeConfirmacao ? { status: 'CONFIRMADA' } : { entregadorId };
      const { data } = await api.patch<Entrega>(
        `/entregas/${entrega.id}/${acao}`,
        dados,
        { headers: { 'If-Match': String(entrega.versao) } },
      );
      onAtualizada(data);
    } catch (motivo) {
      const mensagem = exigeConfirmacao
        ? 'entrega.nao.foi.possivel.atualizar.o.status'
        : 'entrega.nao.foi.possivel.designar.o.entregador';
      setErro(apiErrorMessage(motivo, message(mensagem)));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <>
      <form className="despachoDesignacao" onSubmit={atualizar}>
        {!exigeConfirmacao && (
          <select
            aria-label={`${message('entrega.designar.entregador')} ${entrega.codigo}`}
            value={entregadorId}
            disabled={salvando}
            onChange={event => setEntregadorId(event.target.value)}
          >
            <option value="">{message('entregadores.selecione.um.entregador')}</option>
            {entregadores.map(entregador => (
              <option key={entregador.id} value={entregador.id}>{entregador.nome}</option>
            ))}
          </select>
        )}
        <button
          aria-label={`${message(salvando ? 'comum.processando' : rotuloAcao)} ${entrega.codigo}`}
          className="smallButton"
          type="submit"
          disabled={!podeSalvar}
        >
          {message(salvando ? 'comum.processando' : rotuloAcao)}
        </button>
      </form>
      {erro && <FeedbackMessage tone="error">{erro}</FeedbackMessage>}
    </>
  );
}

export function DespachoEntregasRecentes({ entregas, entregadores, onAtualizada }: DespachoEntregasRecentesProps) {
  useLocale();
  const tituloId = useId();
  const [ultimaAtualizadaId, setUltimaAtualizadaId] = useState<string>();
  const recentes = [...entregas]
    .sort((primeira, segunda) => Date.parse(segunda.criadoEm) - Date.parse(primeira.criadoEm))
    .slice(0, 6);
  const entregadoresAtivos = entregadores.filter(entregador => entregador.ativo);

  function concluirAtualizacao(entrega: Entrega) {
    onAtualizada(entrega);
    setUltimaAtualizadaId(entrega.id);
  }

  return (
    <section className="panelCard despachoEntregasRecentes" aria-labelledby={tituloId}>
      <div className="panelCardHeader">
        <h3 id={tituloId}>{message('despacho.entregas.recentes')}</h3>
        <Link className="smallButton" to="/entregas">{message('painel.ver.todas')}</Link>
      </div>
      {!recentes.length ? (
        <div className="ownerDeliveryList">
          <p className="emptyNote">{message('entrega.nenhuma.entrega.encontrada')}</p>
        </div>
      ) : (
        <ul className="despachoEntregas" role="list">
          {recentes.map(entrega => {
            const podeConfirmar = entrega.status === 'SOLICITADA'
              && (entrega.origemPreco !== 'NEGOCIADO' || entrega.valorNegociado != null);
            const podeDesignar = statusComDesignacaoDireta.has(entrega.status) && entregadoresAtivos.length > 0;
            const exibirAcao = !entrega.entregadorId && (podeConfirmar || podeDesignar);
            return (
              <li key={entrega.id} className="despachoEntrega">
                <div className="despachoEntregaResumo">
                  <Link to={`/entregas?busca=${encodeURIComponent(entrega.codigo)}`}>{entrega.codigo}</Link>
                  <span>{entrega.clienteNome}</span>
                </div>
                <span className="statusBadge">{domainLabel(entrega.status)}</span>
                <div className="despachoEntregaEntregador">
                  {exibirAcao ? (
                    <AcaoEntrega entrega={entrega} entregadores={entregadoresAtivos} onAtualizada={concluirAtualizacao} />
                  ) : (
                    <span>{entrega.entregadorNome || message('entrega.sem.entregador')}</span>
                  )}
                  {ultimaAtualizadaId === entrega.id && (
                    <FeedbackMessage tone="success">
                      {message(entrega.entregadorId ? 'entrega.entregador.designado' : 'entrega.status.atualizado')}
                    </FeedbackMessage>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
