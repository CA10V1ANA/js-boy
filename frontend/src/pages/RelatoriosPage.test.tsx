import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '../preferences';
import { RelatoriosPage } from './RelatoriosPage';

const pdf = vi.hoisted(() => ({
  options: vi.fn(), metrics: vi.fn(), bars: vi.fn(), table: vi.fn(),
  logo: vi.fn(), save: vi.fn(), toast: vi.fn(),
}));

vi.mock('../contexts/ToastContext', () => ({ useToast: () => ({ showToast: pdf.toast }) }));
vi.mock('../reports/pdfTemplate', () => ({
  loadReportLogo: pdf.logo,
  PdfReport: class {
    constructor(options: unknown) { pdf.options(options); }
    metrics = pdf.metrics;
    bars = pdf.bars;
    table = pdf.table;
    paragraph() {}
    finish() { return { save: pdf.save }; }
  },
}));
const get = vi.hoisted(() => vi.fn());
vi.mock('../services/api', () => ({ api: { get } }));

beforeEach(() => {
  vi.clearAllMocks();
  pdf.logo.mockResolvedValue('logo');
  get.mockResolvedValue({ data: {
    valorRecebido: 131, valorPendente: 0, pagamentosRegistrados: 3,
    entregas: { total: 1, entregues: 1, canceladas: 0 }, clientes: [],
    formas: [{ forma: 'DINHEIRO', quantidade: 3 }], meses: [{ mes: '2026-07', valor: 131 }],
  } });
});
afterEach(() => setLocale('pt-BR'));

describe('Exportação dos relatórios', () => {
  it('oculta indicadores e exportação após uma falha e recupera os dados ao tentar novamente', async () => {
    get.mockRejectedValueOnce(new Error('indisponível'));
    render(<RelatoriosPage />);
    await screen.findByRole('alert');
    expect(screen.queryByRole('button', { name: /PDF/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/tudo recebido/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /tentar novamente/i }));
    await screen.findAllByText('R$ 131,00', { exact: false });
    expect(get).toHaveBeenCalledWith('/pagamentos/relatorio/resumo');
  });

  it('exporta valores da tela e atualiza os meses quando muda o idioma', async () => {
    render(<RelatoriosPage />);
    await screen.findAllByText('R$ 131,00', { exact: false });
    act(() => setLocale('es'));
    fireEvent.click(screen.getByRole('button', { name: /PDF/ }));
    await waitFor(() => expect(pdf.save).toHaveBeenCalledOnce());
    expect(pdf.options).toHaveBeenCalledWith(expect.objectContaining({ title: 'Informe financiero', logo: 'logo' }));
    expect(pdf.metrics.mock.calls[0][0][0].value).toContain('131,00');
    expect(pdf.bars.mock.calls[0][1][0]).toEqual(expect.objectContaining({ label: expect.stringContaining('jul'), value: 131 }));
    expect(pdf.table.mock.calls[0][2]).toEqual([['Efectivo', '100%']]);
  });

  it('avisa sobre falha na logo e libera nova tentativa sem baixar arquivo incompleto', async () => {
    pdf.logo.mockRejectedValueOnce(new Error('Logo indisponível'));
    render(<RelatoriosPage />);
    await screen.findAllByText('R$ 131,00', { exact: false });
    const button = screen.getByRole('button', { name: /PDF/ });
    fireEvent.click(button);
    await waitFor(() => expect(pdf.toast).toHaveBeenCalledWith(expect.any(String), 'error'));
    expect(pdf.save).not.toHaveBeenCalled();
    expect(button).toBeEnabled();
  });

  it('exibe meses com estorno líquido do lado negativo do gráfico', async () => {
    get.mockResolvedValueOnce({ data: {
      valorRecebido: 30, valorPendente: 10, pagamentosRegistrados: 2,
      entregas: { total: 4, entregues: 2, canceladas: 1 },
      meses: [{ mes: '2026-09', valor: 40 }, { mes: '2026-10', valor: -10 }],
      formas: [{ forma: 'PIX', quantidade: 1 }, { forma: 'DINHEIRO', quantidade: 1 }],
      clientes: [{ id: 'cliente-1', nome: 'Maria', quantidade: 2 }],
    } });
    render(<RelatoriosPage />);

    const chart = await screen.findByRole('region', { name: 'Recebimento líquido por mês' });
    expect(get).toHaveBeenCalledExactlyOnceWith('/pagamentos/relatorio/resumo');
    expect(within(chart).getByText(/-R\$\s*10,00/)).toBeInTheDocument();
    expect(chart.querySelector('.revenueBarTrack .negative')).toHaveStyle({ width: '12.5%' });
    expect(screen.getAllByText('50%')).toHaveLength(3);
    expect(screen.getByText('Maria')).toBeInTheDocument();
  });
});
