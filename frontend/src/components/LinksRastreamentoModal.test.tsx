import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { api } from '../services/api';
import { LinksRastreamentoModal } from './LinksRastreamentoModal';

vi.mock('../services/api', () => ({ api: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }));

it('permite copiar na geração e revogar depois que o modal é reaberto', async () => {
  const user = userEvent.setup();
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
  const entrega = { id: 'entrega', codigo: 'TESTE-01' };
  const endpoint = '/entregas/entrega/rastreamentos';
  const link = { id: 'link', codigoPublico: 'JSB-TESTE', expiraEm: null, revogadoEm: null, acessos: 0 };
  vi.mocked(api.get).mockResolvedValueOnce({ data: [] }).mockResolvedValue({ data: [link] });
  vi.mocked(api.post).mockResolvedValueOnce({ data: { ...link, token: 'token-de-teste' } });
  vi.mocked(api.delete).mockImplementationOnce(async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [{ ...link, revogadoEm: '2026-10-08T11:00:00-03:00' }] });
    return { data: null };
  });

  const props = { entrega, onClose: vi.fn() };
  const { unmount } = render(<LinksRastreamentoModal {...props} />);
  await screen.findByText('Nenhum link gerado.');
  await user.click(screen.getByRole('button', { name: 'Gerar link' }));
  const url = `${window.location.origin}/rastrear/token-de-teste`;
  expect(await screen.findByRole('textbox', { name: 'Link público' })).toHaveValue(url);
  expect(api.post).toHaveBeenCalledWith(endpoint, null, { params: { expiraEm: expect.any(String) } });
  await user.click(screen.getByRole('button', { name: 'Copiar link' }));
  expect(copy).toHaveBeenCalledWith(url);
  unmount();

  render(<LinksRastreamentoModal {...props} />);
  expect(await screen.findByText('JSB-TESTE')).toBeInTheDocument();
  expect(screen.queryByRole('textbox', { name: 'Link público' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Revogar link' }));
  expect(api.delete).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Revogar link' }));
  expect(api.delete).toHaveBeenCalledWith(`${endpoint}/link`);
  expect(await screen.findByText('Revogado')).toBeInTheDocument();
});
