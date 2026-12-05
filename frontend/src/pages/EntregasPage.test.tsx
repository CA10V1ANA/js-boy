import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../services/api';
import { EntregasPage } from './EntregasPage';

vi.mock('../contexts/ToastContext', () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock('../services/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }));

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
