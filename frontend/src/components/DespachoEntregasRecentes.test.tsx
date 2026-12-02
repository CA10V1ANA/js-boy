import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../services/api';
import type { Entrega, Entregador } from '../types';
import { DespachoEntregasRecentes } from './DespachoEntregasRecentes';

vi.mock('../services/api', () => ({ api: { patch: vi.fn() } }));

const entrega: Entrega = {
  id: 'entrega-1', codigo: 'JS-001', clienteId: 'cliente-1', clienteNome: 'Cliente de teste',
  enderecoOrigem: 'Origem', bairroOrigem: 'Centro', enderecoDestino: 'Destino', bairroDestino: 'Benfica',
  destinatarioNome: 'Destinatário de teste', destinatarioTelefone: '85999999999', descricaoMercadoria: '',
  distanciaKm: 0, taxaInicial: 0, valorPorKm: 0, valorCalculado: 15, valorFinal: 15,
  status: 'SOLICITADA', criadoEm: '2026-12-01T18:00:00Z', tipoVeiculo: 'MOTO', origemPreco: 'NEGOCIADO',
  tarifaBairro: 0, possuiRetorno: false, taxaRetornoAplicada: 0, tempoEsperaMinutos: 0,
  taxaEsperaAplicada: 0, valorNegociado: 15, historico: [], versao: 3,
};

const entregador: Entregador = {
  id: 'entregador-1', nome: 'Entregador ativo', cpf: '', telefone: '', tipoVeiculo: 'MOTO',
  ativo: true, disponivel: true, possuiAcesso: true, criadoEm: '2026-12-01T18:00:00Z', versao: 0,
};

function PainelDeTeste() {
  const [atual, setAtual] = useState(entrega);
  return (
    <DespachoEntregasRecentes
      entregas={[atual]}
      entregadores={[entregador, { ...entregador, id: 'entregador-2', nome: 'Entregador inativo', ativo: false }]}
      onAtualizada={setAtual}
    />
  );
}

describe('Entregas recentes do proprietário', () => {
  beforeEach(() => vi.resetAllMocks());

  it('confirma e designa em ações separadas com a versão devolvida pela API', async () => {
    const user = userEvent.setup();
    const confirmada: Entrega = { ...entrega, status: 'CONFIRMADA', versao: 4 };
    vi.mocked(api.patch)
      .mockResolvedValueOnce({ data: confirmada })
      .mockResolvedValueOnce({ data: {
        ...confirmada, status: 'ENTREGADOR_DESIGNADO', versao: 5,
        entregadorId: entregador.id, entregadorNome: entregador.nome,
      } });

    render(<MemoryRouter><PainelDeTeste /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'Entregas recentes', level: 3 })).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirmar entrega JS-001' }));

    expect(api.patch).toHaveBeenNthCalledWith(1, '/entregas/entrega-1/status', { status: 'CONFIRMADA' }, {
      headers: { 'If-Match': '3' },
    });
    const seletor = await screen.findByRole('combobox', { name: 'Designar entregador JS-001' });
    expect(within(seletor).queryByRole('option', { name: 'Entregador inativo' })).not.toBeInTheDocument();
    await user.selectOptions(seletor, entregador.id);
    await user.click(screen.getByRole('button', { name: 'Designar JS-001' }));

    expect(api.patch).toHaveBeenNthCalledWith(2, '/entregas/entrega-1/entregador', { entregadorId: entregador.id }, {
      headers: { 'If-Match': '4' },
    });
    expect(await screen.findByText(entregador.nome)).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('mostra o erro e preserva a entrega quando a confirmação falha', async () => {
    const user = userEvent.setup();
    vi.mocked(api.patch).mockRejectedValueOnce(new Error('Falha de rede'));
    render(<MemoryRouter><PainelDeTeste /></MemoryRouter>);

    const confirmar = screen.getByRole('button', { name: 'Confirmar entrega JS-001' });
    await user.click(confirmar);

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível atualizar o status.');
    expect(confirmar).toBeEnabled();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('direciona a solicitação sem preço negociado para a lista completa', () => {
    render(
      <MemoryRouter>
        <DespachoEntregasRecentes
          entregas={[{ ...entrega, valorNegociado: undefined }]}
          entregadores={[entregador]}
          onAtualizada={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'JS-001' })).toHaveAttribute('href', '/entregas?busca=JS-001');
    expect(screen.queryByRole('button', { name: /Confirmar entrega/ })).not.toBeInTheDocument();
  });
});
