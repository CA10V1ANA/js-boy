import { afterEach, describe, expect, it, vi } from 'vitest';
import { PdfReport } from './pdfTemplate';
import { createPersonalDataPdf, personalDataRows, type PersonalDataExport } from './personalDataPdf';
import { setLocale } from '../preferences';

const personalDataFixture: PersonalDataExport = {
  geradoEm: '2026-10-16T22:00:00-03:00',
  cliente: { id: 'cliente-ficticio', nome: 'Cliente de demonstração', email: 'cliente@example.invalid', telefone: '85999990000', documento: '', endereco: 'Rua de Teste, 12, Centro' },
  entregas: [{ codigo: 'JS-TESTE-001', status: 'ENTREGUE', criadoEm: '2026-10-16T12:00:00Z', valorFinal: 131 }],
  financeiro: [{ id: 'pagamento-teste', tipo: 'RECEBIMENTO', valor: 131, pagoEm: null }],
  enderecosFrequentes: [{ apelido: 'Endereço de demonstração', endereco: 'Rua de Teste, 12', bairro: 'Centro', cidade: 'Fortaleza', estado: 'CE', cep: '60000000', complemento: null, referencia: 'Entrada principal', contato_nome: 'Pessoa de teste', contato_telefone: '85999990000' }],
  mensagensEnviadas: [{ conversa_id: 'conversa-teste', sequencia: 1, conteudo: 'Entregar na recepção, por favor.', criada_em: '2026-10-16T12:00:00Z' }],
};

afterEach(() => { setLocale('pt-BR'); vi.restoreAllMocks(); });

describe('PDF dos dados pessoais', () => {
  it('inclui todas as seções e registros da resposta, sem imprimir JSON', async () => {
    const table = vi.spyOn(PdfReport.prototype, 'table');
    const doc = await createPersonalDataPdf(personalDataFixture, '');
    expect(doc.output()).toMatch(/^%PDF/);
    expect(table.mock.calls.map(call => call[0])).toEqual([
      'Cadastro do cliente', 'Entregas (1/1)', 'Movimentações financeiras (1/1)', 'Endereços frequentes (1/1)', 'Mensagens enviadas (1/1)',
    ]);
    const rows = table.mock.calls.flatMap(call => call[2]);
    expect(rows).toContainEqual(['Mensagem', 'Entregar na recepção, por favor.']);
    expect(rows).toContainEqual(['Código da entrega', 'JS-TESTE-001']);
    expect(rows).toContainEqual(['Data do pagamento', 'Não informado']);
    expect(rows).toContainEqual(['E-mail', 'cliente@example.invalid']);
  });

  it('localiza rótulos e códigos sem traduzir o texto escrito pelo cliente', () => {
    setLocale('es');
    expect(personalDataRows({ status: 'ENTREGUE', conteudo: 'Entregar na recepção.' })).toEqual([
      ['Estado de la entrega', 'Entregada'], ['Mensaje', 'Entregar na recepção.'],
    ]);
  });

  it('divide mensagens extensas em páginas e preserva o final do texto', async () => {
    const table = vi.spyOn(PdfReport.prototype, 'table');
    const text = Array.from({ length: 1200 }, (_, i) => `palavra${i}`).join(' ') + ' FIM-DA-MENSAGEM';
    const doc = await createPersonalDataPdf({ ...personalDataFixture, mensagensEnviadas: [{ conteudo: text }] }, '');
    expect(doc.getNumberOfPages()).toBeGreaterThan(3);
    expect(table.mock.calls[table.mock.calls.length - 1]?.[2]).toContainEqual(['Mensagem', text]);
  });

  it('mostra seções vazias e rejeita resposta incompatível sem gerar arquivo enganoso', async () => {
    const table = vi.spyOn(PdfReport.prototype, 'table');
    await createPersonalDataPdf({ ...personalDataFixture, entregas: [], financeiro: [], enderecosFrequentes: [], mensagensEnviadas: [] }, '');
    expect(table.mock.calls.filter(call => call[2].length === 0)).toHaveLength(4);
    await expect(createPersonalDataPdf({} as PersonalDataExport, '')).rejects.toThrow('Invalid personal data export');
  });
});
