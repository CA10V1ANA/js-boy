import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../services/api';
import type { Cliente } from '../types';
import { DespachoClientePicker } from './DespachoClientePicker';

vi.mock('../services/api', () => ({ api: { post: vi.fn() } }));

const cliente: Cliente = {
  id: 'cliente-1', nome: 'João Silva', telefone: '85987654321', ativo: true,
  endereco: '', bairro: '', cidade: 'Fortaleza', criadoEm: '2026-12-01T12:00:00Z',
  logradouro: '', numero: '', semNumero: false, versao: 0,
};

describe('DespachoClientePicker', () => {
  afterEach(() => vi.mocked(api.post).mockReset());

  it('busca clientes ativos pelo nome sem acentos ou pelo telefone formatado', async () => {
    const user = userEvent.setup();
    const outro = { ...cliente, id: 'cliente-2', nome: 'Maria', telefone: '8533334444' };
    const inativo = { ...cliente, id: 'cliente-3', nome: 'Joao inativo', ativo: false };
    const onClienteSelecionado = vi.fn();
    render(<DespachoClientePicker clientes={[cliente, outro, inativo]} clienteId="" onClienteSelecionado={onClienteSelecionado} onClienteCriado={vi.fn()} />);

    const buscar = screen.getByRole('searchbox');
    await user.type(buscar, 'joao');
    expect(screen.getByRole('option', { name: /João Silva/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Maria|inativo/ })).toBeNull();

    await user.clear(buscar);
    await user.type(buscar, '(85) 3333-4444');
    expect(screen.queryByRole('option', { name: /João Silva/ })).toBeNull();
    await user.selectOptions(screen.getByLabelText('Cliente'), outro.id);
    expect(onClienteSelecionado).toHaveBeenCalledWith(outro.id);
  });

  it('mantém o preenchimento se o cadastro falhar e retorna o registro após salvar', async () => {
    vi.mocked(api.post)
      .mockRejectedValueOnce(new Error('Falha de rede'))
      .mockResolvedValueOnce({ data: cliente });
    const user = userEvent.setup();
    const onClienteCriado = vi.fn();
    render(<DespachoClientePicker clientes={[]} clienteId="" onClienteSelecionado={vi.fn()} onClienteCriado={onClienteCriado} />);

    await user.click(screen.getByRole('button', { name: 'Cadastrar cliente' }));
    expect(screen.getByLabelText('Nome')).toHaveFocus();
    await user.type(screen.getByLabelText('Nome'), 'João Silva');
    await user.type(screen.getByLabelText('Telefone'), '(85) 98765-4321');
    await user.click(screen.getByRole('button', { name: 'Salvar cliente' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível salvar o cliente.');
    expect(screen.getByLabelText('Telefone')).toHaveValue('(85) 98765-4321');
    await user.click(screen.getByRole('button', { name: 'Salvar cliente' }));

    await waitFor(() => expect(onClienteCriado).toHaveBeenCalledWith(cliente));
    expect(api.post).toHaveBeenLastCalledWith('/clientes/despacho', { nome: 'João Silva', telefone: '85987654321' });
    expect(screen.queryByLabelText('Telefone')).toBeNull();
    expect(screen.getByRole('button', { name: 'Cadastrar cliente' })).toHaveFocus();
  });
});
