import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../services/api';
import { EntregasPage } from './EntregasPage';
import type { Entrega } from '../types';

vi.mock('../contexts/ToastContext', () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock('../services/api', () => ({ api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn() } }));

describe('Nova entrega', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === '/clientes') return { data: [{ id: 'cliente-1', nome: 'Cliente teste', ativo: true }] };
      if (url === '/configuracoes/preco/tabela') return { data: {
        areas: [{ nome: 'Área de teste', bairros: ['Aldeota'], valorMoto: 21, valorCarro: 32, valorNegociado: false }],
        taxaEsperaTrintaMinutos: 0, taxaRetorno: 0,
      } };
      return { data: [] };
    });
    vi.mocked(api.post).mockResolvedValue({ data: {} });
  });

  it('recupera a lista de clientes no formulário e mantém a origem já preenchida', async () => {
    const responder = vi.mocked(api.get).getMockImplementation()!;
    let rejeitar!: (error: Error) => void;
    const tentativa = new Promise<never>((_resolve, reject) => { rejeitar = reject; });
    let consultasClientes = 0;
    vi.mocked(api.get).mockImplementation(async (...args) => {
      if (args[0] === '/clientes' && ++consultasClientes === 1) return tentativa;
      return responder(...args);
    });

    const user = userEvent.setup();
    render(<MemoryRouter><EntregasPage /></MemoryRouter>);
    await user.click(screen.getByRole('button', { name: 'Nova entrega' }));
    const ficha = within(screen.getByRole('dialog'));
    expect(ficha.getByText('Carregando clientes...')).toBeInTheDocument();
    expect(ficha.getByRole('button', { name: 'Próximo' })).toBeDisabled();
    fireEvent.change(ficha.getByLabelText('Endereco de origem'), { target: { value: 'Rua de Teste, 10' } });

    rejeitar(new Error('Rede indisponível'));
    expect(await ficha.findByRole('alert')).toHaveTextContent('Não foi possível carregar os clientes.');
    await user.click(ficha.getByRole('button', { name: 'Tentar novamente' }));
    expect(await ficha.findByRole('option', { name: 'Cliente teste' })).toBeInTheDocument();
    expect(ficha.getByLabelText('Endereco de origem')).toHaveValue('Rua de Teste, 10');
    expect(ficha.getByRole('button', { name: 'Próximo' })).toBeEnabled();
  });

  it('distingue uma lista vazia de uma falha na consulta', async () => {
    const responder = vi.mocked(api.get).getMockImplementation()!;
    vi.mocked(api.get).mockImplementation(async (...args) => args[0] === '/clientes' ? { data: [] } : responder(...args));
    const user = userEvent.setup();
    render(<MemoryRouter><EntregasPage /></MemoryRouter>);
    await user.click(screen.getByRole('button', { name: 'Nova entrega' }));
    const ficha = within(screen.getByRole('dialog'));
    expect(await ficha.findByText(/Nenhum cliente ativo disponível/)).toBeInTheDocument();
    expect(ficha.getByRole('link', { name: 'Ver clientes' })).toHaveAttribute('href', '/clientes');
    expect(ficha.queryByRole('alert')).not.toBeInTheDocument();
    expect(ficha.getByRole('button', { name: 'Próximo' })).toBeDisabled();
  });

  it('exibe a tarifa no campo vazio e envia o mesmo valor zero que mostra como total', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><EntregasPage /></MemoryRouter>);
    await user.click(screen.getByRole('button', { name: 'Nova entrega' }));
    const ficha = within(screen.getByRole('dialog'));
    await ficha.findByRole('option', { name: 'Cliente teste' });
    await user.selectOptions(ficha.getByRole('combobox', { name: /^Cliente/ }), 'cliente-1');
    fireEvent.change(ficha.getByLabelText('Endereco de origem'), { target: { value: 'Rua A, 10' } });
    fireEvent.change(ficha.getByLabelText('Bairro'), { target: { value: 'Centro' } });
    await user.click(ficha.getByRole('button', { name: 'Próximo' }));
    fireEvent.change(ficha.getByLabelText('Endereco de destino'), { target: { value: 'Rua B, 20' } });
    fireEvent.change(ficha.getByLabelText('Bairro'), { target: { value: 'Aldeota' } });
    fireEvent.change(ficha.getByLabelText('Destinatário'), { target: { value: 'Pessoa teste' } });
    fireEvent.change(ficha.getByLabelText('Telefone'), { target: { value: '85999991111' } });
    await user.click(ficha.getByRole('button', { name: 'Próximo' }));
    fireEvent.change(ficha.getByLabelText('Mercadoria'), { target: { value: 'Envelope' } });
    await user.click(ficha.getByRole('button', { name: 'Próximo' }));

    const total = ficha.getByText('Total estimado').parentElement;
    expect(total).toHaveTextContent(/R\$\s*21,00/);
    fireEvent.change(ficha.getByRole('spinbutton', { name: 'Valor final' }), { target: { value: '0' } });
    expect(total?.querySelector('span')).toHaveTextContent('Valor final');
    expect(total?.querySelector('strong')).toHaveTextContent(/^R\$\s*0,00$/);
    fireEvent.change(ficha.getByLabelText('Motivo do valor manual'), { target: { value: 'Cortesia' } });
    await user.click(ficha.getByRole('button', { name: 'Cadastrar entrega' }));
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/entregas', expect.objectContaining({ valorFinal: 0, observacaoValorManual: 'Cortesia' }));
  });
});

describe('Gestão de entregas', () => {
  const entrega: Partial<Entrega> = {
    id: 'entrega', codigo: 'JSB-TESTE', clienteId: 'cliente', clienteNome: 'Cliente Teste',
    enderecoOrigem: 'Rua da coleta', bairroOrigem: 'Centro', enderecoDestino: 'Rua do destino', bairroDestino: 'Cocó',
    destinatarioNome: 'Destinatária Teste', destinatarioTelefone: '85999990000', descricaoMercadoria: 'Documento',
    formaPagamento: 'CARTAO', versao: 5, valorFinal: 50, valorCalculado: 50, distanciaKm: 2,
    entregadorId: 'entregador', entregadorNome: 'Pessoa Entregadora', tipoVeiculo: 'MOTO',
    status: 'AGENDADA', editavel: true, designavel: true, transicoesPermitidas: ['AGUARDANDO_ENTREGADOR', 'CANCELADA'],
  };

  function abrirPagina(path = '/entregas') {
    render(<MemoryRouter initialEntries={[path]}><EntregasPage /></MemoryRouter>);
  }

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === '/entregas') return { data: [entrega] };
      if (url === '/clientes') return { data: [{ id: 'cliente', nome: 'Cliente Teste', ativo: true }] };
      if (url === '/entregadores') return { data: [{ id: 'entregador', nome: 'Pessoa Entregadora', ativo: true }] };
      if (url === '/configuracoes/preco/tabela' || url === '/configuracoes/preco') return { data: null };
      return { data: [] };
    });
  });

  it('abre o cadastro pelo atalho de nova entrega', () => {
    abrirPagina('/entregas?nova=1');
    expect(screen.getByRole('dialog', { name: 'Origem da coleta' })).toBeInTheDocument();
  });

  it('mantém o status atual e deixa o modal aberto quando o salvamento falha', async () => {
    vi.mocked(api.patch).mockRejectedValueOnce(new Error('network error'));
    const user = userEvent.setup();
    abrirPagina();
    await screen.findByText('JSB-TESTE');
    await user.click(screen.getByRole('button', { name: 'Aguardando' }));
    expect(screen.getByText('JSB-TESTE')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Alterar status' }));
    const dialog = screen.getByRole('dialog', { name: 'Alterar status' });
    expect(within(dialog).getByRole('combobox')).toHaveValue('AGENDADA');
    expect(within(dialog).getByRole('button', { name: 'Salvar status' })).toBeDisabled();
    await user.selectOptions(within(dialog).getByRole('combobox'), 'AGUARDANDO_ENTREGADOR');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar status' }));
    expect(await within(dialog).findByRole('alert')).toBeInTheDocument();
    expect(api.patch).toHaveBeenCalledWith('/entregas/entrega/status', { status: 'AGUARDANDO_ENTREGADOR' }, { headers: { 'If-Match': '5' } });
  });

  it('edita o cadastro com o entregador original e preserva a forma de pagamento legada', async () => {
    vi.mocked(api.put).mockResolvedValueOnce({ data: entrega });
    const user = userEvent.setup();
    abrirPagina();
    await user.click(await screen.findByRole('button', { name: 'Editar entrega' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('textbox', { name: 'Entregador' })).toHaveAttribute('readonly');
    for (let passo = 0; passo < 3; passo++) {
      await user.click(within(dialog).getByRole('button', { name: 'Próximo' }));
    }
    expect(within(dialog).getByRole('combobox', { name: 'Forma de pagamento' })).toHaveValue('CARTAO');
    expect(within(dialog).getByRole('spinbutton', { name: 'Valor final' })).toHaveValue(null);
    expect(within(dialog).queryByRole('spinbutton', { name: 'Valor negociado' })).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Salvar entrega' }));
    expect(api.put).toHaveBeenCalledWith('/entregas/entrega', expect.objectContaining({
      entregadorId: 'entregador', valorFinal: null, valorNegociado: null, formaPagamento: null,
    }), { headers: { 'If-Match': '5' } });
  });
});
