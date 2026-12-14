import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { PrivacidadePage } from './PrivacidadePage';

const mocks = vi.hoisted(() => ({ get: vi.fn(), pdf: vi.fn(), save: vi.fn() }));
vi.mock('../services/api', () => ({ api: { get: mocks.get } }));
vi.mock('../reports/personalDataPdf', () => ({ createPersonalDataPdf: mocks.pdf }));

it('exporta PDF do cliente selecionado usando a consulta existente', async () => {
  const user = userEvent.setup();
  const data = { cliente: { nome: 'Cliente de teste' } };
  mocks.get.mockImplementation(async url => {
    if (url === '/clientes') return { data: [{ id: 'customer-1', nome: 'Cliente de teste', telefone: '85999990000' }] };
    if (url === '/lgpd/solicitacoes') return { data: [] };
    if (url === '/lgpd/clientes/customer-1/exportacao') return { data };
    throw new Error(`Consulta inesperada: ${url}`);
  });
  mocks.pdf.mockResolvedValue({ save: mocks.save });
  render(<MemoryRouter><PrivacidadePage /></MemoryRouter>);
  await user.selectOptions(await screen.findByLabelText('Cliente'), 'customer-1');
  await user.click(screen.getByRole('button', { name: 'Exportar dados' }));
  await waitFor(() => expect(mocks.save).toHaveBeenCalledWith('dados-do-cliente.pdf'));
  expect(mocks.get).toHaveBeenCalledWith('/lgpd/solicitacoes', { params: { encerradas: false } });
  expect(mocks.get).toHaveBeenCalledWith('/lgpd/clientes/customer-1/exportacao');
  expect(mocks.pdf).toHaveBeenCalledWith(data);
});
