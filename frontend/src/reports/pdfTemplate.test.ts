import { describe, expect, it, vi } from 'vitest';
import { PdfReport, pdfText } from './pdfTemplate';

function report() {
  return new PdfReport({
    title: 'Relatório financeiro', scope: 'Todo o histórico', generated: '16/10/2026',
    footer: 'JS Boy', pageLabel: (page, total) => `Página ${page} de ${total}`,
  });
}

describe('Base dos relatórios PDF', () => {
  it('repete cabeçalho da tabela e numera todas as páginas sem perder linhas', () => {
    const pdf = report();
    const text = vi.spyOn(pdf.doc, 'text');
    const rows: [string, string][] = Array.from({ length: 80 }, (_, i) => [`Registro ${i + 1}`, `R$ ${i + 1},00`]);
    pdf.table('Pagamentos', ['Descrição', 'Valor'], rows, 'Sem registros');
    const doc = pdf.finish();
    const total = doc.getNumberOfPages();
    expect(total).toBeGreaterThan(1);
    const written = text.mock.calls.map(call => call[0]);
    for (const [label] of rows) expect(written.filter(value => value === label)).toHaveLength(1);
    expect(written.filter(value => value === 'Descrição')).toHaveLength(total);
    for (let page = 1; page <= total; page++) expect(written).toContain(`Página ${page} de ${total}`);
    expect(doc.output()).toMatch(/^%PDF/);
  });

  it('mantém relatórios vazios válidos e informa a ausência de dados', () => {
    const pdf = report();
    const text = vi.spyOn(pdf.doc, 'text');
    pdf.bars('Recebimentos', [], 'Sem recebimentos');
    pdf.table('Pagamentos', ['Forma', 'Participação'], [], 'Sem pagamentos');
    expect(pdf.finish().getNumberOfPages()).toBe(1);
    const written = text.mock.calls.map(call => call[0]);
    expect(written).toContain('Sem recebimentos');
    expect(written).toContain('Sem pagamentos');
    expect(pdf.doc.output()).not.toContain('NaN');
  });

  it('preserva acentos e normaliza espaços de moedas localizadas', () => {
    expect(pdfText('Conclusão: R$\u00a0131,00 • Participación: 1\u202f234')).toBe('Conclusão: R$ 131,00 • Participación: 1 234');
  });

  it('ajusta valores extensos ao bloco de indicadores', () => {
    const pdf = report();
    const text = vi.spyOn(pdf.doc, 'text');
    const font = vi.spyOn(pdf.doc, 'setFontSize');
    pdf.metrics([{ label: 'Recebido acumulado', value: 'R$ 999.999.999.999,99', note: 'Pagamento registrado' }]);
    expect(text.mock.calls.some(call => call[0] === 'R$ 999.999.999.999,99')).toBe(true);
    expect(font.mock.calls.some(([size]) => size < 23 && size > 10)).toBe(true);
    expect(pdf.finish().getNumberOfPages()).toBe(1);
  });
});
