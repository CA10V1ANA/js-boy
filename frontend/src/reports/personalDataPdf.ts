import { message } from '../i18n';
import { domainLabel } from '../i18n/domain';
import { getLocale } from '../preferences';
import { loadReportLogo, PdfReport } from './pdfTemplate';

const fieldKeys: Record<string, string> = {
  id: 'pdf.dados.campo.id', nome: 'pdf.dados.campo.nome', email: 'pdf.dados.campo.email',
  telefone: 'pdf.dados.campo.telefone', documento: 'pdf.dados.campo.documento', endereco: 'pdf.dados.campo.endereco',
  codigo: 'pdf.dados.campo.codigo', status: 'pdf.dados.campo.status', criadoEm: 'pdf.dados.campo.criado',
  valorFinal: 'pdf.dados.campo.valor.entrega', tipo: 'pdf.dados.campo.tipo', valor: 'pdf.dados.campo.valor',
  pagoEm: 'pdf.dados.campo.pago', apelido: 'pdf.dados.campo.apelido', bairro: 'pdf.dados.campo.bairro',
  cidade: 'pdf.dados.campo.cidade', estado: 'pdf.dados.campo.estado', cep: 'pdf.dados.campo.cep',
  complemento: 'pdf.dados.campo.complemento', referencia: 'pdf.dados.campo.referencia',
  contato_nome: 'pdf.dados.campo.contato.nome', contato_telefone: 'pdf.dados.campo.contato.telefone',
  conversa_id: 'pdf.dados.campo.conversa', sequencia: 'pdf.dados.campo.sequencia',
  conteudo: 'pdf.dados.campo.conteudo', criada_em: 'pdf.dados.campo.enviada', geradoEm: 'pdf.dados.campo.gerado',
};

export interface PersonalDataExport {
  geradoEm: string;
  cliente: Record<string, unknown>;
  entregas: Record<string, unknown>[];
  financeiro: Record<string, unknown>[];
  enderecosFrequentes: Record<string, unknown>[];
  mensagensEnviadas: Record<string, unknown>[];
}

/** Convert authorized API fields to readable rows without serializing JSON or truncating values. */
export function personalDataRows(record: Record<string, unknown>): [string, string][] {
  const rows: [string, string][] = [];
  function visit(key: string, value: unknown, prefix = '') {
    const label = fieldKeys[key] ? message(fieldKeys[key]) : key.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
    const path = prefix ? `${prefix} / ${label}` : label;
    if (value !== null && typeof value === 'object') {
      const entries = Object.entries(value);
      if (!entries.length) rows.push([path, message('pdf.dados.nao.informado')]);
      entries.forEach(([child, item]) => visit(child, item, path));
      return;
    }
    let formatted = value === null || value === undefined || value === '' ? message('pdf.dados.nao.informado') : String(value);
    if ((key === 'tipo' || key === 'status') && typeof value === 'string') formatted = domainLabel(value);
    if ((key === 'valor' || key === 'valorFinal') && typeof value === 'number') {
      formatted = new Intl.NumberFormat(getLocale(), { style: 'currency', currency: 'BRL' }).format(value);
    }
    if (['criadoEm', 'pagoEm', 'criada_em', 'geradoEm'].includes(key) && typeof value === 'string') {
      const date = new Date(value);
      if (!Number.isNaN(date.getTime())) formatted = new Intl.DateTimeFormat(getLocale(), { dateStyle: 'short', timeStyle: 'medium' }).format(date);
    }
    if (typeof value === 'boolean') formatted = message(value ? 'pdf.dados.sim' : 'pdf.dados.nao');
    rows.push([path, formatted]);
  }
  Object.entries(record).forEach(([key, value]) => visit(key, value));
  return rows;
}

export async function createPersonalDataPdf(data: PersonalDataExport, logo?: string) {
  // Snapshot wording/data before fetching the asset; preserve the source generation timestamp.
  if (!data || !data.cliente || ![data.entregas, data.financeiro, data.enderecosFrequentes, data.mensagensEnviadas].every(Array.isArray)) {
    throw new Error('Invalid personal data export');
  }
  const headers: [string, string] = [message('pdf.dados.campo'), message('pdf.dados.informacao')];
  const empty = message('pdf.dados.sem.registros');
  const pageLabel = message('pdf.paginacao');
  const options = {
    title: message('pdf.dados.titulo'), scope: message('pdf.dados.escopo'),
    generated: message('relatorios.gerado.em.value', { value1: new Intl.DateTimeFormat(getLocale(), { dateStyle: 'short', timeStyle: 'short' }).format(new Date(data.geradoEm)) }),
    footer: message('pdf.dados.rodape'), pageLabel: (page: number, total: number) => pageLabel.replace('{{page}}', String(page)).replace('{{total}}', String(total)),
  };
  const customerTitle = message('pdf.dados.cadastro');
  const customer = personalDataRows(data.cliente);
  const sections: { title: string; records: [string, string][][] }[] = ([
    ['pdf.dados.entregas', data.entregas], ['pdf.dados.financeiro', data.financeiro],
    ['pdf.dados.enderecos', data.enderecosFrequentes], ['pdf.dados.mensagens', data.mensagensEnviadas],
  ] satisfies [string, Record<string, unknown>[]][]).map(([key, records]) => ({ title: message(key), records: records.map(personalDataRows) }));
  const report = new PdfReport({ ...options, logo: logo ?? await loadReportLogo() });
  report.table(customerTitle, headers, customer, empty, 50, 'left');
  for (const section of sections) {
    if (!section.records.length) report.table(section.title, headers, [], empty, 50, 'left');
    section.records.forEach((rows, index) => report.table(`${section.title} (${index + 1}/${section.records.length})`, headers, rows, empty, 50, 'left'));
  }
  return report.finish();
}
