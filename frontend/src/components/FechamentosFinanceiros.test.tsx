import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { api } from '../services/api';
import { FechamentosFinanceiros } from './FechamentosFinanceiros';

vi.mock('../services/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }));

it('fecha o mês inteiro e reabre o período selecionado com motivo e versão', async () => {
  const user = userEvent.setup();
  const item = {
    id: 'fechamento-1', inicio: '2025-02-01', fim: '2025-02-28', fechadoEm: '2025-03-01T15:00:00Z',
    reabertoEm: null as string | null, motivoReabertura: null as string | null, versao: 2,
  };
  let history: typeof item[] = [];
  vi.mocked(api.get).mockImplementation(async () => ({ data: history }));
  vi.mocked(api.post).mockImplementation(async (url) => {
    history = url === '/financeiro/fechamentos'
      ? [item]
      : [{ ...item, reabertoEm: '2025-03-02T15:00:00Z', motivoReabertura: 'Conciliar o extrato' }];
    return { data: {} };
  });
  render(<FechamentosFinanceiros />);
  fireEvent.change(screen.getByLabelText('Mês'), { target: { value: '2025-02' } });
  await screen.findByText('Nenhum fechamento abrange este mês.');

  await user.click(screen.getByRole('button', { name: 'Fechar mês' }));
  const closing = screen.getByRole('dialog', { name: 'Fechar mês' });
  await user.click(within(closing).getByRole('button', { name: 'Fechar mês' }));
  expect(api.post).toHaveBeenCalledWith('/financeiro/fechamentos', null, {
    params: { inicio: '2025-02-01', fim: '2025-02-28' },
  });

  await user.click(await screen.findByRole('button', { name: 'Reabrir período' }));
  const reopening = screen.getByRole('dialog', { name: 'Reabrir período' });
  const confirm = within(reopening).getByRole('button', { name: 'Reabrir período' });
  expect(confirm).toBeDisabled();
  await user.type(within(reopening).getByLabelText('Motivo da reabertura'), 'Conciliar o extrato');
  await user.click(confirm);
  expect(api.post).toHaveBeenCalledWith('/financeiro/fechamentos/fechamento-1/reabrir', null, {
    params: { motivo: 'Conciliar o extrato' },
    headers: { 'If-Match': '2' },
  });
  expect(await screen.findByText(/Reaberto em .*Conciliar o extrato/)).toBeInTheDocument();
});
