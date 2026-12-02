import { useId, useRef, useState, type FormEvent } from 'react';
import { formatMoney, message } from '../i18n';
import { api } from '../services/api';
import { apiErrorMessage } from '../services/apiError';
import type { Entrega, Entregador, TabelaPreco } from '../types';
import { onlyDigits } from '../utils/inputMasks';
import { encontrarAreaPreco } from '../utils/precoEntrega';

type Props = {
  clienteId: string;
  entregadores: Entregador[];
  tabela: TabelaPreco;
  onCriada: (entrega: Entrega) => void;
  onSalvando: (salvando: boolean) => void;
  disabled: boolean;
};

export function DespachoEntregaForm({ clienteId, entregadores, tabela, onCriada, onSalvando, disabled }: Props) {
  const bairrosId = useId();
  const [bairroDestino, setBairroDestino] = useState('');
  const [tipoVeiculo, setTipoVeiculo] = useState<'MOTO' | 'CARRO'>('MOTO');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [ultimaEntrega, setUltimaEntrega] = useState('');
  const envioEmCurso = useRef(false);
  const area = encontrarAreaPreco(tabela, bairroDestino);
  const bairros = tabela.areas.flatMap(({ bairros: nomes }) => nomes);
  const solicitaDistancia = Boolean(bairroDestino.trim()) && !area;

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || envioEmCurso.current) return;
    setErro('');
    setUltimaEntrega('');

    const formulario = event.currentTarget;
    const dados = new FormData(formulario);
    const campo = (nome: string) => String(dados.get(nome) ?? '').trim();
    const telefone = onlyDigits(campo('destinatarioTelefone'));
    if (!clienteId) {
      setErro(message('despacho.cliente.obrigatorio'));
      return;
    }
    if (telefone.length < 10 || telefone.length > 15) {
      setErro(message('despacho.telefone.invalido'));
      return;
    }

    envioEmCurso.current = true;
    setSalvando(true);
    onSalvando(true);
    try {
      const { data } = await api.post<Entrega>('/entregas', {
        clienteId,
        entregadorId: campo('entregadorId') || null,
        enderecoOrigem: campo('enderecoOrigem'),
        bairroOrigem: campo('bairroOrigem'),
        enderecoDestino: campo('enderecoDestino'),
        bairroDestino: bairroDestino.trim(),
        destinatarioNome: campo('destinatarioNome'),
        destinatarioTelefone: telefone,
        descricaoMercadoria: campo('descricaoMercadoria'),
        observacoes: campo('observacoes') || null,
        distanciaKm: solicitaDistancia ? Number(campo('distanciaKm')) : 0,
        tipoVeiculo,
        valorNegociado: area?.valorNegociado ? Number(campo('valorNegociado')) : null,
        formaPagamento: campo('formaPagamento'),
      });
      onCriada(data);
      formulario.reset();
      setBairroDestino('');
      setTipoVeiculo('MOTO');
      setUltimaEntrega(data.codigo);
    } catch (reason) {
      setErro(apiErrorMessage(reason, message('despacho.erro.salvar')));
    } finally {
      envioEmCurso.current = false;
      setSalvando(false);
      onSalvando(false);
    }
  }

  return (
    <form className="despachoEntregaForm" onSubmit={salvar}>
      <fieldset className="despachoCampos" disabled={disabled || salvando}>
        <div className="despachoRota">
          <fieldset className="despachoCampos">
            <legend>{message('entrega.origem.da.coleta')}</legend>
            <label>{message('despacho.endereco.coleta')}
              <input name="enderecoOrigem" placeholder={message('entrega.rua.numero')} required />
            </label>
            <label>{message('despacho.bairro.coleta')}
              <input name="bairroOrigem" list={bairrosId} required />
            </label>
          </fieldset>
          <fieldset className="despachoCampos">
            <legend>{message('entrega.destino.da.entrega')}</legend>
            <label>{message('despacho.endereco.destino')}
              <input name="enderecoDestino" placeholder={message('entrega.rua.numero')} required />
            </label>
            <label>{message('despacho.bairro.destino')}
              <input name="bairroDestino" list={bairrosId} value={bairroDestino} onChange={(event) => setBairroDestino(event.target.value)} required />
            </label>
          </fieldset>
          <datalist id={bairrosId}>{bairros.map((bairro) => <option key={bairro} value={bairro} />)}</datalist>
        </div>

        <div className="despachoCamposDuplos">
          <label>{message('entrega.destinatario')}<input name="destinatarioNome" required /></label>
          <label>{message('despacho.telefone.destinatario')}
            <input name="destinatarioTelefone" type="tel" placeholder="(85) 99999-9999" maxLength={22} required />
          </label>
        </div>
        <label>{message('entregas.mercadoria')}
          <input name="descricaoMercadoria" placeholder={message('entrega.o.que.sera.transportado')} required />
        </label>
        <label>{message('entrega.observacoes')}
          <textarea name="observacoes" rows={2} placeholder={message('entrega.instrucoes.para.o.entregador.opcional')} />
        </label>

        <div className="despachoCamposDuplos">
          <label>{message('entrega.tipo.de.veiculo')}
            <select value={tipoVeiculo} onChange={(event) => setTipoVeiculo(event.target.value as 'MOTO' | 'CARRO')}>
              <option value="MOTO">{message('entregas.moto')}</option>
              <option value="CARRO">{message('entregas.carro')}</option>
            </select>
          </label>
          <label>{message('entrega.forma.de.pagamento')}
            <select name="formaPagamento" defaultValue="DINHEIRO">
              <option value="DINHEIRO">{message('entrega.dinheiro')}</option>
              <option value="PIX">{message('entrega.pix.direto.do.entregador')}</option>
            </select>
          </label>
        </div>

        {area?.valorNegociado && <label>{message('entrega.valor.negociado')}
          <input name="valorNegociado" type="number" min="0" step="0.01" required />
        </label>}
        {solicitaDistancia && <label>{message('entrega.distancia.para.calculo.alternativo.km')}
          <input name="distanciaKm" type="number" min="0" step="0.01" required />
          <small>{message('entrega.bairro.fora.da.tabela')}</small>
        </label>}
        {area && !area.valorNegociado && <p className="despachoTarifa">
          {message('entrega.tarifa.identificada.value', { value1: formatMoney(tipoVeiculo === 'MOTO' ? area.valorMoto : area.valorCarro) })}
        </p>}

        <label>{message('entrega.entregador')}
          <select name="entregadorId">
            <option value="">{message('despacho.designar.depois')}</option>
            {entregadores.map((entregador) => <option key={entregador.id} value={entregador.id}>{entregador.nome}</option>)}
          </select>
        </label>
        <div className="despachoSalvar">
          <button className="primaryButton" type="submit">
            {message(salvando ? 'comum.salvando' : 'entrega.salvar.entrega')}
          </button>
          {erro && <p className="errorMessage" role="alert">{erro}</p>}
          {ultimaEntrega && <p className="despachoSucesso" role="status">{message('despacho.entrega.salva', { codigo: ultimaEntrega })}</p>}
        </div>
      </fieldset>
    </form>
  );
}
