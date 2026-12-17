import { FilterChips } from '../components/ClientControls';
import { clientBalances, dueDate } from '../utils/clientBalances';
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
    <main className="page">
      <section className="panelCard notificationPanel">

        <p>
          {message("cliente.pagamentos.recebimentos.confirmados.pela.js.boy.pix.e.destinado.ao.entregador.r")} </p>
        <div className="clientFilters">
          <FilterChips label={message('cliente.pagamentos.situacao')} value={situacao} onChange={setSituacao}
            options={[
              ['TODAS', message('cliente.pagamentos.todas')],
              ['PENDENTES', message('cliente.pagamentos.pendentes')],
              ['QUITADAS', message('cliente.pagamentos.quitadas')],
            ]} />
          <label>
            {message("cliente.pagamentos.solicitada.a.partir.de")} <input
              type="date"
              value={inicio}
              onChange={(e) => setInicio(e.target.value)}
            />
          </label>
          <label>
            {message("cliente.pagamentos.ate")} <input
              type="date"
              value={fim}
              onChange={(e) => setFim(e.target.value)}
            />
          </label>
        </div>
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
            <article className="paymentDetails" key={e.id}>
              <button
                type="button"
                className="paymentSummary"
                aria-expanded={aberta === e.id}
                onClick={() => setAberta(aberta === e.id ? null : e.id)}
              >
                <strong>{e.codigo}
                  <small className={saldo > 0 && e.vencimento && e.vencimento < today ? 'overdue' : ''}>
                    {e.vencimento ? message(saldo > 0 && e.vencimento < today ? 'portal.ui.late' : 'portal.ui.due') + ' · ' + dueDate(e.vencimento) : message('portal.ui.none')}
                  </small>
                </strong>
                <span>{message("cliente.pagamentos.devido")} {formatMoney(e.valorFinal)}</span>
                <span>{message("cliente.pagamentos.recebido")} {formatMoney(recebido)}</span>
                <span>{message("cliente.pagamentos.saldo")} {formatMoney(saldo)}</span>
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
