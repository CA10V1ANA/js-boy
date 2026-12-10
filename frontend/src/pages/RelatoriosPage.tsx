import { ErrorState, LoadingState } from '../components/AsyncState';
import { domainLabel } from '../i18n/domain';
import { getLocale } from '../preferences';
import { formatMoney as money, message, useLocale } from '../i18n';
import { useEffect, useState } from 'react';
import { useToast } from '../contexts/ToastContext';
import { api } from '../services/api';
import { FormaPagamento } from '../types';

interface Resumo {
  valorRecebido: number;
  valorPendente: number;
  pagamentosRegistrados: number;
  entregas: { total: number; entregues: number; canceladas: number };
  clientes: { id: string; nome: string; quantidade: number }[];
  formas: { forma: FormaPagamento; quantidade: number }[];
  meses: { mes: string; valor: number }[];
}

const coresForma: Record<string, string> = {
  PIX: '#2E8B57',
  DINHEIRO: '#E9A81C',
  CARTAO: 'var(--theme-fg-4b4b84, #4b4b84)',
  BOLETO: '#3E6EA8',
  TRANSFERENCIA: '#1B8079',
  OUTRO: '#8A8578',
};

function labelForma(forma: FormaPagamento) {
  return domainLabel(forma);
}

export function RelatoriosPage() {
  useLocale();
  const { showToast } = useToast();
  const [relatorio, setRelatorio] = useState<Resumo | null>(null);
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading');
  const [exportando, setExportando] = useState(false);

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function carregar() {
    setStatus('loading');
    try {
      setRelatorio((await api.get<Resumo>('/pagamentos/relatorio/resumo')).data);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }

  if (status === 'loading') return <main className="page"><LoadingState /></main>;
  if (status === 'error' || !relatorio) return <main className="page"><ErrorState message={message("relatorios.nao.foi.possivel.carregar.os.relatorios")} onRetry={carregar} /></main>;

  const { entregues, canceladas, total } = relatorio.entregas;
  const ticketMedio = relatorio.pagamentosRegistrados ? relatorio.valorRecebido / relatorio.pagamentosRegistrados : 0;
  const taxaConclusao = total ? Math.round(entregues / total * 100) : 0;
  const totalFormas = relatorio.formas.reduce((sum, item) => sum + item.quantidade, 0);
  const formasPagamento = relatorio.formas.map(item => ({
    forma: item.forma, pct: Math.round(100 * item.quantidade / totalFormas),
  }));
  const topClientes = relatorio.clientes;

  const metricas = [
    { label: message("relatorios.recebido.acumulado"), value: money(relatorio.valorRecebido), nota: relatorio.valorPendente > 0 ? message("relatorios.value.pendente", { value1: money(relatorio.valorPendente) }) : message("relatorios.tudo.recebido"), tone: relatorio.valorPendente > 0 ? '#C67A15' : '#2E8B57' },
    { label: message("relatorios.entregas.concluidas"), value: String(entregues), nota: message("relatorios.de.value.no.total", { value1: total }), tone: '#2E8B57' },
    { label: message("relatorios.ticket.medio"), value: money(ticketMedio), nota: message("relatorios.value.transacoes", { value1: relatorio.pagamentosRegistrados }), tone: '#ABA89B' },
    { label: message("relatorios.taxa.de.conclusao"), value: `${taxaConclusao}%`, nota: message(canceladas === 1 ? 'relatorios.cancelada.resumo' : 'relatorios.canceladas.resumo', { count: canceladas }), tone: canceladas > 0 ? '#C67A15' : '#2E8B57' },
  ];

  const faturamentoMensal = relatorio.meses.map(({ mes, valor }) => ({
    mes: new Intl.DateTimeFormat(getLocale(), { month: 'short', year: '2-digit', timeZone: 'UTC' })
      .format(new Date(mes + '-01T00:00:00Z')),
    valor,
  }));
  const maiorValorMensal = Math.max(1, ...faturamentoMensal.map(item => Math.abs(item.valor)));

  async function exportarPdf() {
    if (exportando || status !== 'ready') return;
    setExportando(true);
    try {
      // Capture wording and formatting before awaiting assets, even if locale changes.
      const generatedAt = new Date();
      const labels = {
        title: message('pdf.financeiro.titulo'), scope: message('pdf.financeiro.escopo'),
        generated: message('relatorios.gerado.em.value', { value1: new Intl.DateTimeFormat(getLocale(), { dateStyle: 'short', timeStyle: 'short' }).format(generatedAt) }),
        footer: message('pdf.rodape'), pages: message('pdf.paginacao'),
          monthly: message('relatorios.recebimento.liquido.mensal'),
        monthlyNote: message('pdf.financeiro.meses.nota'),
        emptyMonths: message('relatorios.os.pagamentos.recebidos.aparecerao.aqui.por.mes'),
        methods: message('relatorios.formas.de.pagamento'), method: message('pdf.financeiro.forma'),
        share: message('pdf.financeiro.participacao'), methodsNote: message('pdf.financeiro.formas.nota'),
        emptyMethods: message('relatorios.nenhum.pagamento.registrado.ainda'),
      };
      const metrics = metricas.map(item => ({ label: item.label, value: item.value, note: item.nota }));
      const months = faturamentoMensal.map(item => ({ label: item.mes, value: item.valor, formatted: money(item.valor) }));
      const methods: [string, string][] = formasPagamento.map(item => [labelForma(item.forma), `${item.pct}%`]);
      const { PdfReport, loadReportLogo } = await import('../reports/pdfTemplate');
      const report = new PdfReport({
        ...labels, logo: await loadReportLogo(),
        pageLabel: (page, total) => labels.pages.replace('{{page}}', String(page)).replace('{{total}}', String(total)),
      });
      report.metrics(metrics);
      report.bars(labels.monthly, months, labels.emptyMonths);
      report.paragraph(labels.monthlyNote);
      report.table(labels.methods, [labels.method, labels.share], methods, labels.emptyMethods);
      report.paragraph(labels.methodsNote);
      // Match the filename to the user's local date rather than the next UTC day.
      const date = `${generatedAt.getFullYear()}-${String(generatedAt.getMonth() + 1).padStart(2, '0')}-${String(generatedAt.getDate()).padStart(2, '0')}`;
      report.finish().save(`relatorio-js-boy-${date}.pdf`);
    } catch { showToast(message("relatorios.nao.foi.possivel.gerar.o.pdf"), 'error'); }
    finally { setExportando(false); }
  }

  return (
    <main className="page">
      <div className="reportToolbar"><div><h2>{message("relatorios.relatorios")}</h2><p>{message("relatorios.visao.consolidada.da.operacao.e.do.faturamento")}</p></div><button className="primaryButton" type="button" disabled={exportando} aria-busy={exportando} onClick={() => void exportarPdf()}>{message(exportando ? 'pdf.gerando' : 'relatorios.baixar.relatorio.em.pdf')}</button></div>
      <section className="metricGrid">
        {metricas.map((metrica) => (
          <article className="metricCard" key={metrica.label}>
            <span>{metrica.label}</span>
            <strong style={{ fontSize: 23 }}>{metrica.value}</strong>
            <div className="metricDelta">
              <span style={{ color: metrica.tone }}>{metrica.nota}</span>
            </div>
          </article>
        ))}
      </section>

      <section className="panelCard revenueChart" aria-labelledby="revenue-chart-title">
        <h2 id="revenue-chart-title">{message('relatorios.recebimento.liquido.mensal')}</h2>
        {faturamentoMensal.length ? (
          <div className="revenueBars">{faturamentoMensal.map(item => (
            <div className="revenueBarItem" key={item.mes}>
              <strong>{money(item.valor)}</strong>
              <div className="revenueBarTrack" aria-hidden="true">
                <span className={item.valor < 0 ? 'negative' : undefined}
                  style={{ width: `${Math.abs(item.valor) / maiorValorMensal * 50}%` }} />
              </div>
              <span>{item.mes}</span>
            </div>
          ))}</div>
        ) : <p className="emptyChart">{message('relatorios.os.pagamentos.recebidos.aparecerao.aqui.por.mes')}</p>}
      </section>

      <div className="reportGrid">
        <div className="panelCard" style={{ padding: 20 }}>
          <h2 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700 }}>{message("relatorios.formas.de.pagamento")}</h2>
          {formasPagamento.map((item) => (
            <div key={item.forma} style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-2)' }}>{labelForma(item.forma)}</span>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--muted)' }}>{item.pct}%</span>
              </div>
              <div className="barTrack">
                <div className="barFill" style={{ width: `${item.pct}%`, background: coresForma[item.forma] || '#8A8578' }} />
              </div>
            </div>
          ))}
          {formasPagamento.length === 0 ? <p style={{ color: 'var(--faint)', fontSize: 13 }}>{message("relatorios.nenhum.pagamento.registrado.ainda")}</p> : null}
        </div>

        <div className="panelCard" style={{ padding: 20 }}>
          <h2 style={{ margin: '0 0 10px', fontSize: 15, fontWeight: 700 }}>{message("relatorios.clientes.que.mais.pedem")}</h2>
          {topClientes.map((cliente, index) => (
            <div
              key={cliente.id}
              style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderBottom: '1px solid var(--row-divider)' }}
            >
              <span className="rankBadge">{index + 1}</span>
              <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 600, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cliente.nome}</span>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700 }}>{String(cliente.quantidade).padStart(2, '0')}</strong>
              <span style={{ fontSize: 11.5, fontWeight: 500, color: 'var(--faint)' }}>{message("relatorios.entregas")}</span>
            </div>
          ))}
          {topClientes.length === 0 ? <p style={{ color: 'var(--faint)', fontSize: 13 }}>{message("relatorios.nenhuma.entrega.registrada.ainda")}</p> : null}
        </div>
      </div>
    </main>
  );
}
