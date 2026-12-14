import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../services/api';
import { RastreamentoPage } from './RastreamentoPage';

vi.mock('../services/api', () => ({ api: { get: vi.fn() } }));

const getTracking = vi.mocked(api.get);

function renderTracking() {
  render(
    <MemoryRouter initialEntries={['/rastrear/link-de-teste']}>
      <Routes>
        <Route path="/rastrear/:token" element={<RastreamentoPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('RastreamentoPage', () => {
  beforeEach(() => { getTracking.mockReset(); });

  it('orienta a pedir outro link quando o rastreio não existe mais', async () => {
    getTracking.mockRejectedValue({ isAxiosError: true, response: { status: 404 } });
    renderTracking();

    expect(await screen.findByRole('heading', { name: 'Link de rastreio indisponível' })).toBeInTheDocument();
    expect(screen.getByText(/Peça um novo link/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tentar novamente' })).not.toBeInTheDocument();
  });

  it('permite tentar de novo quando a consulta falha temporariamente', async () => {
    getTracking
      .mockRejectedValueOnce({ isAxiosError: true, response: { status: 503 } })
      .mockResolvedValueOnce({ data: { codigoPublico: 'JS-DEMO', status: 'EM_ROTA', linhaDoTempo: [], empresa: { nome: 'JS Boy' } } });
    renderTracking();

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('heading', { name: 'JS-DEMO' })).toBeInTheDocument();
  });
});
