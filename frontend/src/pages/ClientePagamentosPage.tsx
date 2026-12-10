import { getLocale } from '../preferences';
import { formatMoney, message, useLocale } from '../i18n';
import { domainLabel } from '../i18n/domain';
import { operationalDay } from '../components/PortalOverview';
import { useEffect, useState } from "react";
import { OperacaoEntrega } from "../components/OperacaoEntrega";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/apiError";
import { EntregaCliente, Pagamento } from "../types";
import { LoadingState } from "../components/AsyncState";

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
  const items = entregas
    .filter((e) => e.status !== "CANCELADA" && e.status !== "SOLICITADA")
    .map((e) => {
      const registros = pagamentos.filter((p) => p.entregaId === e.id);
      const recebido = registros.reduce(
        (s, p) => s + (p.tipo === "ESTORNO" ? -p.valor : p.valor),
        0,
      );
      return {
        e,
        registros,
        recebido,
        saldo: Math.max(0, e.valorFinal - recebido),
      };
    })
    .filter(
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
        <h2>{message("cliente.pagamentos.pagamentos")}</h2>
        <p>
          {message("cliente.pagamentos.recebimentos.confirmados.pela.js.boy.pix.e.destinado.ao.entregador.r")} </p>
        <div className="deliveryFilters">
          <label>
            {message("cliente.pagamentos.situacao")} <select
              value={situacao}
              onChange={(e) => setSituacao(e.target.value)}
            >
              <option value="TODAS">{message("cliente.pagamentos.todas")}</option>
              <option value="PENDENTES">{message("cliente.pagamentos.pendentes")}</option>
              <option value="QUITADAS">{message("cliente.pagamentos.quitadas")}</option>
            </select>
          </label>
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
          <p>{message("cliente.pagamentos.nenhuma.entrega.neste.filtro")}</p>
        ) : (
          items.map(({ e, registros, recebido, saldo }) => (
            <article className="paymentDetails" key={e.id}>
              <button
                type="button"
                className="paymentSummary"
                aria-expanded={aberta === e.id}
                onClick={() => setAberta(aberta === e.id ? null : e.id)}
              >
                <strong>{e.codigo}</strong>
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
