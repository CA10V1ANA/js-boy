import { Plus } from 'lucide-react';
import { type FormEvent, useId, useRef, useState } from 'react';
import { message, useLocale } from '../i18n';
import { api } from '../services/api';
import { apiErrorMessage } from '../services/apiError';
import type { Cliente } from '../types';
import { formatPhone, onlyDigits } from '../utils/inputMasks';
import { FeedbackMessage } from './AsyncState';

type Props = {
  clientes: Cliente[];
  clienteId: string;
  onClienteSelecionado: (id: string) => void;
  onClienteCriado: (cliente: Cliente) => void;
  onSalvando?: (salvando: boolean) => void;
  disabled?: boolean;
};

const limiteOpcoes = 30;

function normalizarNome(valor: string) {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('pt-BR');
}

export function DespachoClientePicker({ clientes, clienteId, onClienteSelecionado, onClienteCriado, onSalvando, disabled = false }: Props) {
  useLocale();
  const cadastroId = useId();
  const [busca, setBusca] = useState('');
  const [cadastroAberto, setCadastroAberto] = useState(false);
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const envioEmCurso = useRef(false);
  const devolverFoco = useRef(false);

  const buscaNome = normalizarNome(busca);
  const buscaTelefone = /^[+\d\s().-]+$/.test(busca) ? onlyDigits(busca) : '';
  const ativos = clientes.filter(cliente => cliente.ativo);
  const encontrados = ativos.filter(cliente => normalizarNome(cliente.nome).includes(buscaNome)
    || (buscaTelefone !== '' && onlyDigits(cliente.telefone).includes(buscaTelefone)));
  const opcoes = encontrados.slice(0, limiteOpcoes);
  const selecionado = ativos.find(cliente => cliente.id === clienteId);
  if (selecionado && !opcoes.some(cliente => cliente.id === clienteId)) opcoes.unshift(selecionado);

  function fecharCadastro() {
    devolverFoco.current = true;
    setCadastroAberto(false);
    setNome('');
    setTelefone('');
    setErro('');
  }

  async function cadastrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || envioEmCurso.current) return;

    const nomeLimpo = nome.trim();
    const telefoneLimpo = onlyDigits(telefone);
    if (!nomeLimpo) {
      setErro(message('cliente.validacao.informe.o.nome'));
      return;
    }
    if (telefoneLimpo.length < 10 || telefoneLimpo.length > 15) {
      setErro(message('contato.formulario.informe.um.telefone.valido'));
      return;
    }

    envioEmCurso.current = true;
    setSalvando(true);
    onSalvando?.(true);
    setErro('');
    try {
      const { data } = await api.post<Cliente>('/clientes/despacho', { nome: nomeLimpo, telefone: telefoneLimpo });
      onClienteCriado(data);
      setBusca('');
      fecharCadastro();
    } catch (falha) {
      setErro(apiErrorMessage(falha, message('clientes.nao.foi.possivel.salvar.o.cliente')));
    } finally {
      envioEmCurso.current = false;
      setSalvando(false);
      onSalvando?.(false);
    }
  }

  return (
    <div className="despachoClientePicker">
      <div className="formGrid despachoClienteCampos">
        <label>
          {message('despacho.cliente.buscar')}
          <input type="search" value={busca} disabled={disabled || salvando} onChange={event => setBusca(event.target.value)} />
        </label>
        <label>
          {message('clientes.cliente')}
          <select
            value={selecionado?.id ?? ''}
            disabled={disabled || salvando || opcoes.length === 0}
            onChange={event => { onClienteSelecionado(event.target.value); setBusca(''); }}
          >
            <option value="">{message('entregas.selecione')}</option>
            {opcoes.map(cliente => {
              const digitos = onlyDigits(cliente.telefone);
              const contato = digitos.length > 11 ? `+${digitos}` : formatPhone(digitos);
              return <option key={cliente.id} value={cliente.id}>{[cliente.nome, contato].filter(Boolean).join(' · ')}</option>;
            })}
          </select>
        </label>
      </div>
      {!disabled && encontrados.length === 0 && (
        <p role="status" className="formHelp">{message('clientes.nenhum.cliente.encontrado')}</p>
      )}
      {encontrados.length > limiteOpcoes && (
        <p className="formHelp">{message('despacho.cliente.refinar.busca')}</p>
      )}
      {!cadastroAberto && (
        <button
          className="secondaryButton"
          type="button"
          disabled={disabled}
          ref={botao => {
            if (!botao || !devolverFoco.current) return;
            devolverFoco.current = false;
            botao.focus();
          }}
          onClick={() => setCadastroAberto(true)}
        >
          <Plus size={16} aria-hidden="true" /> {message('clientes.cadastrar.cliente')}
        </button>
      )}
      {cadastroAberto && (
        <form className="despachoClienteCadastro" aria-labelledby={cadastroId} onSubmit={cadastrar}>
          <h3 id={cadastroId}>{message('clientes.cadastrar.cliente')}</h3>
          <div className="formGrid despachoClienteCampos">
            <label>
              {message('clientes.nome')}
              <input value={nome} required autoFocus maxLength={140} disabled={disabled || salvando} onChange={event => setNome(event.target.value)} />
            </label>
            <label>
              {message('clientes.telefone')}
              <input type="tel" value={telefone} required maxLength={30} disabled={disabled || salvando} onChange={event => setTelefone(event.target.value)} />
            </label>
          </div>
          {erro && <FeedbackMessage tone="error">{erro}</FeedbackMessage>}
          <div className="despachoClienteAcoes">
            <button className="primaryButton" type="submit" disabled={disabled || salvando}>
              {message(salvando ? 'comum.salvando' : 'clientes.salvar.cliente')}
            </button>
            <button className="secondaryButton" type="button" disabled={salvando} onClick={fecharCadastro}>
              {message('clientes.voltar')}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
