import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { OwnerDashboard } from './OwnerDashboard';
import type { Cliente, Entrega, OwnerOperations } from './ownerOperations';

const cliente: Cliente = { id: 'cliente-1', nome: 'Ana Souza', telefone: '85999991111' };
const entregador = { id: 'entregador-1', nome: 'João Lima' };
const entrega: Entrega = {
  id: 'entrega-1',
  codigo: 'JSB-0001',
  cliente_nome: cliente.nome,
  coleta: 'Rua da Coleta, 123',
  destino: 'Rua da Entrega, 456',
  entregador_nome: null,
  status: 'AGUARDANDO_ENTREGADOR',
  valor: 25.5,
  criada_em: '2026-12-01T12:00:00Z',
};
const entregaDesignada: Entrega = {
  ...entrega,
  status: 'ENTREGADOR_DESIGNADO',
  entregador_nome: entregador.nome,
};

function mockOperations() {
  let entregas: Entrega[] = [];
  return {
    carregarPainel: vi.fn<OwnerOperations['carregarPainel']>(async () => ({ entregadores: [entregador], entregas })),
    buscarClientes: vi.fn<OwnerOperations['buscarClientes']>().mockResolvedValue([]),
    cadastrarCliente: vi.fn<OwnerOperations['cadastrarCliente']>().mockResolvedValue(cliente),
    criarEntrega: vi.fn<OwnerOperations['criarEntrega']>(async ({ entregadorId }) => {
      const criada = entregadorId ? entregaDesignada : entrega;
      entregas = [criada];
      return criada;
    }),
    designarEntrega: vi.fn<OwnerOperations['designarEntrega']>(async () => {
      entregas = [entregaDesignada];
      return entregaDesignada;
    }),
  };
}

type User = ReturnType<typeof userEvent.setup>;

async function selecionarCliente(user: User) {
  await user.type(await screen.findByRole('searchbox', { name: /buscar cliente/i }), '+55 (85) 99999-1111');
  await user.click(await screen.findByRole('button', { name: /ana souza/i }));
}

async function preencherEntrega(user: User, formulario: HTMLElement) {
  const campos = within(formulario);
  await user.type(campos.getByLabelText(/endereço de coleta/i), entrega.coleta);
  await user.type(campos.getByLabelText(/endereço de destino/i), entrega.destino);
  await user.type(campos.getByLabelText(/nome do destinatário/i), 'Luiza Gomes');
  await user.type(campos.getByLabelText(/telefone do destinatário/i), '85999992222');
  await user.type(campos.getByLabelText(/mercadoria/i), 'Documentos');
  await user.type(campos.getByLabelText(/valor da entrega/i), '25,50');
}

describe('OwnerDashboard', () => {
  it('encontra um cliente pelo telefone, cria a entrega e a designa na mesma página', async () => {
    const operations = mockOperations();
    operations.buscarClientes.mockResolvedValue([cliente]);
    const user = userEvent.setup();
    render(<OwnerDashboard operations={operations} />);

    const formulario = await screen.findByRole('form', { name: /nova entrega/i });
    await selecionarCliente(user);
    expect(operations.buscarClientes).toHaveBeenLastCalledWith(cliente.telefone);
    await preencherEntrega(user, formulario);
    await user.click(within(formulario).getByRole('button', { name: /criar entrega/i }));

    await waitFor(() => expect(operations.criarEntrega).toHaveBeenCalledWith(expect.objectContaining({
      clienteId: cliente.id,
      coleta: entrega.coleta,
      destino: entrega.destino,
      destinatario: 'Luiza Gomes',
      telefoneDestinatario: '85999992222',
      mercadoria: 'Documentos',
      valor: entrega.valor,
      entregadorId: null,
    })));
    expect(operations.cadastrarCliente).not.toHaveBeenCalled();
    const entregaNaFila = within(await screen.findByRole('article', { name: `Entrega ${entrega.codigo}` }));
    await user.selectOptions(entregaNaFila.getByRole('combobox', { name: /designar entregador/i }), entregador.id);
    await user.click(entregaNaFila.getByRole('button', { name: /^designar$/i }));

    await waitFor(() => expect(operations.designarEntrega).toHaveBeenCalledWith(entrega.id, entregador.id));
    expect(await entregaNaFila.findByText('Entregador designado')).toBeInTheDocument();
    expect(entregaNaFila.getByText(entregador.nome)).toBeInTheDocument();
  });

  it('cadastra e seleciona um novo cliente e cria uma entrega já designada', async () => {
    const operations = mockOperations();
    const user = userEvent.setup();
    render(<OwnerDashboard operations={operations} />);

    const formulario = await screen.findByRole('form', { name: /nova entrega/i });
    const cadastro = within(screen.getByRole('region', { name: /^cliente$/i }));
    await user.click(cadastro.getByRole('button', { name: /cadastrar cliente/i }));
    await user.type(cadastro.getByLabelText(/nome do cliente/i), cliente.nome);
    await user.type(cadastro.getByLabelText(/telefone do cliente/i), '(85) 99999-1111');
    await user.click(cadastro.getByRole('button', { name: /salvar e selecionar/i }));

    await waitFor(() => expect(operations.cadastrarCliente).toHaveBeenCalledWith(cliente.nome, cliente.telefone));
    await preencherEntrega(user, formulario);
    const campos = within(formulario);
    await user.selectOptions(campos.getByRole('combobox', { name: /entregador/i }), entregador.id);
    await user.click(campos.getByRole('button', { name: /criar entrega/i }));

    await waitFor(() => expect(operations.criarEntrega).toHaveBeenCalledWith(expect.objectContaining({
      clienteId: cliente.id,
      entregadorId: entregador.id,
    })));
    const entregaNaFila = within(await screen.findByRole('article', { name: `Entrega ${entrega.codigo}` }));
    expect(entregaNaFila.getByText(entregador.nome)).toBeInTheDocument();
    expect(operations.designarEntrega).not.toHaveBeenCalled();
  });

  it('mantém os dados e reaproveita a identificação da solicitação ao tentar de novo', async () => {
    const operations = mockOperations();
    operations.buscarClientes.mockResolvedValue([cliente]);
    operations.criarEntrega.mockRejectedValueOnce(new Error('A entrega não pôde ser salva.'));
    const user = userEvent.setup();
    render(<OwnerDashboard operations={operations} />);

    const formulario = await screen.findByRole('form', { name: /nova entrega/i });
    const campos = within(formulario);
    await selecionarCliente(user);
    await preencherEntrega(user, formulario);
    await user.click(campos.getByRole('button', { name: /criar entrega/i }));

    expect(await campos.findByText('A entrega não pôde ser salva.')).toBeInTheDocument();
    expect(campos.getByLabelText(/endereço de destino/i)).toHaveValue(entrega.destino);
    expect(campos.getByLabelText(/mercadoria/i)).toHaveValue('Documentos');
    await user.click(campos.getByRole('button', { name: /criar entrega/i }));

    expect(await screen.findByRole('article', { name: `Entrega ${entrega.codigo}` })).toBeInTheDocument();
    expect(operations.criarEntrega).toHaveBeenCalledTimes(2);
    const primeiraTentativa = operations.criarEntrega.mock.calls[0][0];
    expect(primeiraTentativa.solicitacaoId).toEqual(expect.any(String));
    expect(operations.criarEntrega).toHaveBeenNthCalledWith(2, primeiraTentativa);
  });
});
