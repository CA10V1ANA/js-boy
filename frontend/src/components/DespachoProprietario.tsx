import { useEffect, useState } from 'react';
import { message } from '../i18n';
import { api } from '../services/api';
import type { Cliente, Entrega, Entregador, TabelaPreco } from '../types';
import { DespachoClientePicker } from './DespachoClientePicker';
import { DespachoEntregaForm } from './DespachoEntregaForm';
import { DespachoEntregasRecentes } from './DespachoEntregasRecentes';
import './despacho.css';

type Props = {
  entregas: Entrega[];
  onEntregaAtualizada: (entrega: Entrega) => void;
  onClienteCriado: () => void;
};

type Dados = {
  clientes: Cliente[];
  entregadores: Entregador[];
  tabela: TabelaPreco;
};

export function DespachoProprietario({ entregas, onEntregaAtualizada, onClienteCriado }: Props) {
  const [dados, setDados] = useState<Dados | null>(null);
  const [clienteId, setClienteId] = useState('');
  const [tentativa, setTentativa] = useState(0);
  const [erro, setErro] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [salvandoCliente, setSalvandoCliente] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([
      api.get<Cliente[]>('/clientes', { signal }),
      api.get<Entregador[]>('/entregadores', { signal }),
      api.get<TabelaPreco>('/configuracoes/preco/tabela', { signal }),
    ]).then(([clientes, entregadores, tabela]) => {
      if (signal.aborted) return;
      setDados({
        clientes: clientes.data,
        entregadores: entregadores.data.filter(({ ativo }) => ativo),
        tabela: tabela.data,
      });
    }).catch(() => {
      if (!signal.aborted) setErro(true);
    });
    return () => controller.abort();
  }, [tentativa]);

  function incluirCliente(cliente: Cliente) {
    setDados((atuais) => atuais && {
      ...atuais,
      clientes: [cliente, ...atuais.clientes.filter(({ id }) => id !== cliente.id)],
    });
    setClienteId(cliente.id);
    onClienteCriado();
  }

  return (
    <section className="despachoProprietario" aria-labelledby="despacho-proprietario-titulo">
      <h2 id="despacho-proprietario-titulo" className="despachoTitulo">{message('despacho.titulo')}</h2>
      <div className="despachoGrade">
        <section className="panelCard despachoNovaEntrega" aria-labelledby="despacho-nova-entrega-titulo">
          <h3 id="despacho-nova-entrega-titulo">{message('entrega.nova.entrega')}</h3>
          {dados ? (
            <>
              <DespachoClientePicker
                clientes={dados.clientes}
                clienteId={clienteId}
                onClienteSelecionado={setClienteId}
                onClienteCriado={incluirCliente}
                onSalvando={setSalvandoCliente}
                disabled={salvando}
              />
              <DespachoEntregaForm
                clienteId={clienteId}
                entregadores={dados.entregadores}
                tabela={dados.tabela}
                onCriada={onEntregaAtualizada}
                onSalvando={setSalvando}
                disabled={salvandoCliente}
              />
            </>
          ) : erro ? (
            <div>
              <p className="errorMessage" role="alert">{message('despacho.erro.carregar')}</p>
              <button className="secondaryButton" type="button" onClick={() => {
                setErro(false);
                setTentativa((valor) => valor + 1);
              }}>{message('estado.tentar.novamente')}</button>
            </div>
          ) : <p role="status">{message('despacho.carregando')}</p>}
        </section>
        <DespachoEntregasRecentes entregas={entregas} entregadores={dados?.entregadores ?? []} onAtualizada={onEntregaAtualizada} />
      </div>
    </section>
  );
}
