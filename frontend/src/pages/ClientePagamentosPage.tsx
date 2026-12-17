import { FilterChips } from '../components/ClientControls';
import { paidInMonth } from '../components/ClientOverview';
import { Wallet } from 'lucide-react';
import { clientBalances, dueDate, firstDue } from '../utils/clientBalances';
import { Link } from 'react-router-dom';
import { getLocale } from '../preferences';
import { formatMoney, message, useLocale } from '../i18n';
import { domainLabel } from '../i18n/domain';
import { operationalDay } from '../components/PortalOverview';
import { useEffect, useState } from "react";
import { OperacaoEntrega } from "../components/OperacaoEntrega";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/apiError";
import { EntregaCliente, Pagamento } from "../types";
import { EmptyState, LoadingState } from "../components/AsyncState";

export function ClientePagamentosPage() {
  useLocale();
  const [entregas, setEntregas] = useState<EntregaCliente[]>([]);
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [situacao, setSituacao] = useState("TODAS");
  const [aberta, setAberta] = useState<string | null>(null);
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");
  useEffect(() => {
    let active = true;
    Promise.all([
      api.get<EntregaCliente[]>("/cliente/entregas"),
      api.get<Pagamento[]>("/cliente/pagamentos"),
    ])
      .then(([e, p]) => {
        if (active) {
          setEntregas(e.data);
          setPagamentos(p.data);
        }
      })
      .catch((r) => {
        if (active)
          setError(apiErrorMessage(r, message("cliente.pagamentos.nao.foi.possivel.carregar.pagamentos")));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const balances = clientBalances(entregas, pagamentos);
  const next = firstDue(balances);
  const pending = balances.filter(item => item.saldo > 0);
  const today = operationalDay(new Date());
  const items = balances.filter(
      ({ e, saldo }) =>
        !(
          (situacao === "PENDENTES" && saldo === 0) ||
          (situacao === "QUITADAS" && saldo > 0)
        ) &&
        (!inicio || operationalDay(e.criadoEm) >= inicio) &&
        (!fim || operationalDay(e.criadoEm) <= fim),
    );
  return (
    <main>
      {!loading && !error && <div className="pay-hero stagger">
        <div className="card pay-card due">
          <span>{message(next && next.date < today ? 'portal.ui.late' : next ? 'portal.web.pending' : 'portal.cliente.pagamentos.pendentes')}</span>
          <b>{formatMoney(next?.amount ?? pending.reduce((sum,item)=>sum+item.saldo,0))}</b>
          <small>{next ? message('portal.ui.due') + ' · ' + dueDate(next.date) : message('portal.ui.none')}</small>
          {!!pending.length && <div><button className="btn btn-primary btn-sm" onClick={()=>{
            const id = pending.find(item=>item.e.vencimento === next?.date)?.e.id ?? pending[0].e.id;
            setInicio(''); setFim(''); setSituacao('PENDENTES'); setAberta(id);
            requestAnimationFrame(()=>document.getElementById('pay-'+id)?.scrollIntoView({block:'start'}));
          }}>{message('portal.web.viewPayment')}</button></div>}
        </div>
        <div className="card pay-card"><span>{message('portal.web.paid')}</span><b>{formatMoney(paidInMonth(pagamentos))}</b>
          <small>{message('portal.web.settled')} · {balances.filter(item => !item.saldo && item.recebido > 0).length}</small></div>
        <div className="card pay-card"><span>{message('portal.web.paymentMethods')}</span><b>Pix · {domainLabel('DINHEIRO')}</b>
          <small>{message('portal.web.pixNote')}</small></div>
      </div>}
      <div className="section-title"><h2>{message('portal.web.payHistory')}</h2></div>
      <div className="toolbar">
          <FilterChips label={message('cliente.pagamentos.situacao')} value={situacao} onChange={setSituacao}
            options={[
              ['TODAS', message('cliente.pagamentos.todas')],
              ['PENDENTES', message('cliente.pagamentos.pendentes')],
              ['QUITADAS', message('cliente.pagamentos.quitadas')],
            ]} />
          <label className="field">
            {message("cliente.pagamentos.solicitada.a.partir.de")} <input
              type="date"
              value={inicio}
              onChange={(e) => setInicio(e.target.value)}
            />
          </label>
          <label className="field">
            {message("cliente.pagamentos.ate")} <input
              type="date"
              value={fim}
              onChange={(e) => setFim(e.target.value)}
            />
          </label>
        </div>
      <section className="card list">
        {loading ? (
          <LoadingState />
        ) : error ? (
          <p role="alert">{error}</p>
        ) : !items.length ? (
          <EmptyState title={message("cliente.pagamentos.nenhuma.entrega.neste.filtro")}
            action={balances.length ? <button className="secondaryButton" onClick={() => {
              setSituacao('TODAS'); setInicio(''); setFim('');
            }}>{message('portal.ui.clear')}</button> :
              <Link className="portalTextLink" to="/portal/entregas">{message('navegacao.minhas.entregas')} →</Link>} />
        ) : (
          items.map(({ e, registros, recebido, saldo }) => (
            <article className="pay-entry" id={"pay-"+e.id} key={e.id}>
              <button
                type="button"
                className="row payment-row"
                aria-expanded={aberta === e.id}
                onClick={() => setAberta(aberta === e.id ? null : e.id)}
              >
                <div className="ic"><Wallet/></div>
                <strong>{e.codigo}
                  <small className={saldo > 0 && e.vencimento && e.vencimento < today ? 'overdue' : ''}>
                    {e.vencimento ? message(saldo > 0 && e.vencimento < today ? 'portal.ui.late' : 'portal.ui.due') + ' · ' + dueDate(e.vencimento) : message('portal.ui.none')}
                  </small>
                </strong>
                <span>{message("cliente.pagamentos.devido")} {formatMoney(e.valorFinal)}</span>
                <span>{message("cliente.pagamentos.recebido")} {formatMoney(recebido)}</span>
                <div className="end"><span className={saldo ? 'badge b-pendente':'badge b-pago'}>{message('cliente.pagamentos.saldo')}</span>
                  <b>{formatMoney(saldo)}</b></div>
              </button>
              {aberta === e.id ? (
                <>
                  <OperacaoEntrega entregaId={e.id} />
                  <ul>
                    {registros.map((p) => (
                      <li key={p.id}>
                        {p.tipo === "ESTORNO" ? (message("cliente.pagamentos.estorno") + " ") : ""}
                        {domainLabel(p.formaPagamento)} · {formatMoney(p.valor)} ·{" "}
                        {new Date(p.pagoEm).toLocaleString(getLocale())}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </article>
          ))
        )}
      </section>
    </main>
  );
}
