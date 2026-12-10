import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../services/api';
import { storeAuth } from '../services/authStorage';
import { OperacaoEntrega } from './OperacaoEntrega';
vi.mock('../services/api', () => ({ api: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }));
let state: Record<string, unknown>;
const stops = [
  { id: 'stop-1', ordem: 1, tipo: 'COLETA', endereco: 'Rua A', status: 'PENDENTE', versao: 0 },
  { id: 'stop-2', ordem: 2, tipo: 'ENTREGA', endereco: 'Rua B', status: 'PENDENTE', versao: 0 },
];
describe('Operação e confirmação financeira', () => {
  beforeEach(() => {
    localStorage.clear();
    storeAuth('test-only', { id: 'b4b7c67b-821f-4081-acf1-cee4b0d6918b', nome: 'Teste', email: 'teste@example.invalid', perfil: 'ENTREGADOR' });
    vi.clearAllMocks();
    state = { formaPagamento: 'DINHEIRO', valorRecebido: 0, saldo: 80, recebedorNome: 'Jean',
      referenciaRecebedor: 'ref-recebedor', recebidoConfirmado: false, podeConfirmar: true,
      podeFinalizar: false, pendencia: 'Confirme o recebimento em dinheiro para finalizar', statusEntrega: 'EM_ROTA' };
    vi.mocked(api.get).mockImplementation(async url => ({ data: String(url).includes('/recebimentos/') ? { ...state } : stops }));
  });
  it('dinheiro não mostra chave Pix e finalização espera a confirmação do servidor', async () => {
    const user = userEvent.setup();
    vi.mocked(api.post).mockImplementation(async () => {
      state = { ...state, saldo: 0, valorRecebido: 80, recebidoConfirmado: true, podeConfirmar: false,
        podeFinalizar: false, pendencia: 'Conclua as paradas pendentes' };
      return { data: {} };
    });
    render(<OperacaoEntrega entregaId="entrega-1" versao={2} perfil="ENTREGADOR" />);
    expect(await screen.findByRole('button', { name: 'Finalizar entrega' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Copiar chave Pix' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirmar dinheiro recebido' }));
    expect(api.post).toHaveBeenCalledWith('/operacao-entregador/recebimentos/entrega-1/confirmar',
      { valor: 80, formaPagamento: 'DINHEIRO', referenciaRecebedor: 'ref-recebedor' },
      { headers: { 'Idempotency-Key': expect.any(String) } });
    expect(await screen.findByText('Recebimento regularizado')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Finalizar entrega' })).toBeDisabled();
    expect(api.patch).not.toHaveBeenCalled();
  });
  it('falha de rede bloqueia finalização e repete a mesma operação', async () => {
    const user = userEvent.setup();
    vi.mocked(api.post).mockRejectedValueOnce(new Error('resposta perdida')).mockResolvedValueOnce({ data: {} });
    render(<OperacaoEntrega entregaId="entrega-1" versao={2} perfil="ENTREGADOR" />);
    await user.click(await screen.findByRole('button', { name: 'Confirmar dinheiro recebido' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.queryByText('Recebimento regularizado')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Finalizar entrega' })).toBeDisabled();
    const attempt = vi.mocked(api.post).mock.calls[0];
    await user.click(await screen.findByRole('button', { name: 'Conferir tentativa anterior' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(2));
    expect(vi.mocked(api.post).mock.calls[1]).toEqual(attempt);
  });
  it('mostra somente a primeira parada pendente como ação disponível', async () => {
    render(<OperacaoEntrega entregaId="entrega-1" versao={2} perfil="ENTREGADOR" />);
    expect(await screen.findByRole('button', { name: 'Concluir coleta' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Concluir parada' })).not.toBeInTheDocument();
  });
  it('pede conclusão da coleta inicial antes da mudança de etapa e início da rota antes da entrega', async () => {
    const user = userEvent.setup();
    state.statusEntrega = 'ENTREGADOR_DESIGNADO';
    let rota = stops;
    vi.mocked(api.get).mockImplementation(async url => ({ data: String(url).includes('/recebimentos/') ? { ...state } : rota }));
    vi.mocked(api.post).mockImplementation(async () => {
      rota = [{ ...stops[0], status: 'CONCLUIDA' }, stops[1]];
      return { data: {} };
    });
    vi.mocked(api.patch).mockImplementation(async () => {
      state.statusEntrega = 'COLETADA';
      return { data: {} };
    });

    render(<OperacaoEntrega entregaId="entrega-1" versao={2} perfil="ENTREGADOR" />);
    await user.click(await screen.findByRole('button', { name: 'Concluir coleta' }));
    expect(screen.queryByRole('button', { name: 'Confirmar etapa de coleta' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirmar conclusão' }));
    const coleta = await screen.findByRole('button', { name: 'Confirmar etapa de coleta' });
    expect(screen.queryByRole('button', { name: 'Concluir parada' })).not.toBeInTheDocument();
    await user.click(coleta);
    expect(api.patch).toHaveBeenCalledWith('/entregas/minhas-entregas/entrega-1/status',
      { status: 'COLETADA' }, { headers: { 'If-Match': '2' } });
    expect(await screen.findByRole('button', { name: 'Iniciar rota' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Registrar tentativa frustrada' })).not.toBeInTheDocument();
  });
  it('confirma uma devolução com a versão da entrega e mostra o histórico final', async () => {
    const user = userEvent.setup();
    state.statusEntrega = 'EM_DEVOLUCAO';
    vi.mocked(api.patch).mockImplementation(async () => {
      state.statusEntrega = 'DEVOLVIDA';
      return { data: {} };
    });

    render(<OperacaoEntrega entregaId="entrega-1" versao={2} perfil="ENTREGADOR" />);
    await user.click(await screen.findByRole('button', { name: 'Confirmar devolução' }));
    expect(api.patch).toHaveBeenCalledWith('/entregas/minhas-entregas/entrega-1/status',
      { status: 'DEVOLVIDA' }, { headers: { 'If-Match': '2' } });
    expect(await screen.findByRole('heading', { name: 'Entrega encerrada' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Finalização bloqueada' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Usar Pix' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Concluir coleta' })).not.toBeInTheDocument();
  });
  it('registra tentativa somente na próxima parada e limpa o formulário após salvar', async () => {
    const user = userEvent.setup();
    const rota = [{ ...stops[0], status: 'CONCLUIDA', realizadaEm: '2026-10-08T12:00:00Z' }, stops[1]];
    vi.mocked(api.get).mockImplementation(async url => ({ data: String(url).includes('/recebimentos/') ? { ...state } : rota }));
    vi.mocked(api.post).mockResolvedValue({ data: {} });

    render(<OperacaoEntrega entregaId="entrega-1" versao={2} perfil="ENTREGADOR" />);
    const toggle = await screen.findByRole('button', { name: 'Registrar tentativa frustrada' });
    await user.click(toggle);
    expect(screen.queryByRole('option', { name: '1. Rua A' })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Local'), 'stop-2');
    await user.type(screen.getByLabelText('Motivo'), 'Ninguém no endereço');
    await user.type(screen.getByLabelText('Próxima ação'), 'Tentar novamente amanhã');
    await user.click(screen.getByRole('button', { name: 'Registrar ocorrência' }));
    expect(api.post).toHaveBeenCalledWith('/operacao-entregador/entregas/entrega-1/ocorrencias',
      expect.objectContaining({ paradaId: 'stop-2', tipo: 'TENTATIVA_SEM_SUCESSO' }));
    await user.click(await screen.findByRole('button', { name: 'Registrar tentativa frustrada' }));
    expect(screen.getByLabelText('Motivo')).toHaveValue('');
    expect(screen.getByLabelText('Próxima ação')).toHaveValue('');
  });
  it('conclui a entrega com quem recebeu, observação opcional e sem foto ou código', async () => {
    const user = userEvent.setup();
    const pendente = [{ ...stops[0], status: 'CONCLUIDA', realizadaEm: '2026-10-08T12:00:00Z' }, stops[1]];
    vi.mocked(api.get).mockImplementation(async url => ({ data: String(url).includes('/recebimentos/') ? { ...state } : pendente }));
    vi.mocked(api.post).mockResolvedValue({ data: {} });
    render(<OperacaoEntrega entregaId="entrega-1" versao={2} perfil="ENTREGADOR" />);
    expect(screen.queryByLabelText('Quem recebeu (opcional)')).not.toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Concluir parada' }));
    const dialog = screen.getByRole('dialog', { name: 'Concluir parada' });
    const concluir = within(dialog).getByRole('button', { name: 'Confirmar conclusão' });
    expect(concluir).toBeEnabled();
    expect(screen.queryByText(/foto/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/código/i)).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Quem recebeu (opcional)'), 'Alysson');
    await user.click(concluir);
    expect(api.post).toHaveBeenCalledWith('/operacao-entregador/entregas/entrega-1/paradas/stop-2/concluir',
      { recebedorNome: 'Alysson', observacao: null }, { headers: { 'If-Match': '0' } });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
  it('fecha o modal sem registrar e preserva os campos quando o envio falha', async () => {
    const user = userEvent.setup();
    vi.mocked(api.get).mockImplementation(async url => ({ data: String(url).includes('/recebimentos/') ? { ...state } : [stops[1]] }));
    vi.mocked(api.post).mockRejectedValue(new Error('falha no envio'));
    render(<OperacaoEntrega entregaId="entrega-1" perfil="ENTREGADOR" />);
    await user.click(await screen.findByRole('button', { name: 'Concluir parada' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Concluir parada' }));
    await user.type(screen.getByLabelText('Quem recebeu (opcional)'), 'Alysson');
    await user.type(screen.getByLabelText(/Observação/), 'Entregue na recepção');
    await user.click(screen.getByRole('button', { name: 'Confirmar conclusão' }));
    const dialog = screen.getByRole('dialog', { name: 'Concluir parada' });
    expect(await within(dialog).findByRole('alert')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Quem recebeu (opcional)')).toHaveValue('Alysson');
    expect(api.post).toHaveBeenCalledWith('/operacao-entregador/entregas/entrega-1/paradas/stop-2/concluir',
      { recebedorNome: 'Alysson', observacao: 'Entregue na recepção' }, { headers: { 'If-Match': '0' } });
  });
  it('não apresenta controles de documentação ou upload', async () => {
    render(<OperacaoEntrega entregaId="entrega-1" perfil="ENTREGADOR" />);
    await screen.findByRole('button', { name: 'Concluir coleta' });
    expect(screen.queryByText('Documentar')).not.toBeInTheDocument();
    expect(screen.queryByText('Comprovante de entrega')).not.toBeInTheDocument();
    expect(document.querySelector('input[type=file]')).not.toBeInTheDocument();
  });
  it('recupera a mesma confirmação após fechar a tela com resposta perdida', async () => {
    const user = userEvent.setup();
    vi.mocked(api.post).mockRejectedValueOnce(new Error('resposta perdida')).mockResolvedValueOnce({ data: {} });
    const first = render(<OperacaoEntrega entregaId="entrega-1" versao={2} perfil="ENTREGADOR" />);
    await user.click(await screen.findByRole('button', { name: 'Confirmar dinheiro recebido' }));
    await screen.findByRole('alert');
    const attempt = vi.mocked(api.post).mock.calls[0];
    first.unmount();
    state = { ...state, saldo: 0, valorRecebido: 80, recebidoConfirmado: true, podeConfirmar: false };
    render(<OperacaoEntrega entregaId="entrega-1" versao={2} perfil="ENTREGADOR" />);
    await user.click(await screen.findByRole('button', { name: 'Conferir tentativa anterior' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(2));
    expect(vi.mocked(api.post).mock.calls[1]).toEqual(attempt);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Conferir tentativa anterior' })).not.toBeInTheDocument());
  });
  it('respeita a permissão retornada pelo servidor', async () => {
    state.podeConfirmar = false;
    render(<OperacaoEntrega entregaId="entrega-1" versao={2} perfil="ENTREGADOR" />);
    await screen.findByRole('button', { name: 'Finalizar entrega' });
    expect(screen.queryByRole('button', { name: 'Confirmar dinheiro recebido' })).not.toBeInTheDocument();
  });
  it('permite ao entregador escolher a forma quando o pagamento legado bloqueia a finalização', async () => {
    const user = userEvent.setup();
    state = { ...state, formaPagamento: 'OUTRO', podeConfirmar: false,
      pendencia: 'Escolha Pix ou Dinheiro e regularize o saldo pendente' };
    const concluidas = stops.map(parada => ({ ...parada, status: 'CONCLUIDA', realizadaEm: '2026-10-09T12:00:00Z' }));
    vi.mocked(api.get).mockImplementation(async url => ({ data: String(url).includes('/recebimentos/') ? { ...state } : concluidas }));
    vi.mocked(api.patch).mockImplementation(async () => {
      state = { ...state, formaPagamento: 'DINHEIRO', podeConfirmar: true,
        pendencia: 'Confirme o recebimento em dinheiro para finalizar. Existe saldo pendente' };
      return { data: {} };
    });

    render(<OperacaoEntrega entregaId="entrega-1" versao={2} perfil="ENTREGADOR" />);

    expect(await screen.findByRole('heading', { name: 'Finalização bloqueada' })).toBeInTheDocument();
    expect(screen.getByText('Todas as paradas concluídas')).toBeInTheDocument();
    expect(screen.getByText('R$ 80,00 ainda pendente')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Usar Dinheiro' }));
    expect(api.patch).toHaveBeenCalledWith(
      '/operacao-entregador/recebimentos/entrega-1/forma-pagamento',
      { formaPagamento: 'DINHEIRO' },
    );
    expect(await screen.findByRole('button', { name: 'Confirmar dinheiro recebido' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Finalizar entrega' })).toBeDisabled();
  });
  it('permite trocar Pix sem chave por dinheiro antes de qualquer recebimento', async () => {
    const user = userEvent.setup();
    state = { ...state, formaPagamento: 'PIX', chavePix: undefined, podeConfirmar: false,
      pendencia: 'Confirme o recebimento do Pix para finalizar. Existe saldo pendente' };
    vi.mocked(api.patch).mockImplementation(async () => {
      state = { ...state, formaPagamento: 'DINHEIRO', podeConfirmar: true,
        pendencia: 'Confirme o recebimento em dinheiro para finalizar. Existe saldo pendente' };
      return { data: {} };
    });

    render(<OperacaoEntrega entregaId="entrega-1" versao={2} perfil="ENTREGADOR" />);

    expect(await screen.findByText('Cadastre a chave Pix do entregador designado para apresentar o pagamento.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pix selecionado' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Usar Dinheiro' }));
    expect(api.patch).toHaveBeenCalledWith(
      '/operacao-entregador/recebimentos/entrega-1/forma-pagamento',
      { formaPagamento: 'DINHEIRO' },
    );
    expect(await screen.findByRole('button', { name: 'Confirmar dinheiro recebido' })).toBeEnabled();
  });
});
