import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { useToast } from '../contexts/ToastContext';
import { api } from '../services/api';
import { EntregadoresPage } from './EntregadoresPage';

vi.mock('../services/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }));
vi.mock('../contexts/ToastContext', () => ({ useToast: vi.fn() }));
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ atualizarPerfil: vi.fn() }) }));

it('cria acesso do entregador com senha inicial e sem convite por e-mail', async () => {
  const user = userEvent.setup();
  const showToast = vi.fn();
  vi.mocked(useToast).mockReturnValue({ showToast });
  vi.mocked(api.get).mockResolvedValue({ data: [{ id: '1', nome: 'Ana Sousa', tipoVeiculo: 'MOTO', ativo: true, possuiAcesso: false }] });
  vi.mocked(api.post).mockResolvedValue({ data: {} });
  render(<EntregadoresPage />);

  const row = within(await screen.findByRole('row', { name: /Ana Sousa/ }));
  await user.click(row.getByRole('button', { name: 'Criar acesso' }));
  const dialog = within(screen.getByRole('dialog'));
  expect(dialog.getByLabelText('Entregador')).toHaveValue('1');
  await user.type(dialog.getByLabelText('E-mail de login'), 'Ana@exemplo.com');
  await user.type(dialog.getByLabelText('Senha inicial'), 'SenhaDeTeste2026');
  await user.click(dialog.getByRole('button', { name: 'Criar acesso' }));

  await waitFor(() => expect(api.post).toHaveBeenCalledExactlyOnceWith('/entregadores/1/acesso', {
    email: 'ana@exemplo.com', senha: 'SenhaDeTeste2026',
  }));
  expect(showToast).toHaveBeenCalledWith('Acesso criado', 'success');
});
