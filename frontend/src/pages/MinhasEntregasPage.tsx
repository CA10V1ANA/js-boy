import { domainLabel } from '../i18n/domain';
import { getLocale } from '../preferences';
import { message, useLocale } from '../i18n';
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { MessageCircle, Phone, Search } from "lucide-react";
import { OperacaoEntrega } from "../components/OperacaoEntrega";
import { EmptyState, ErrorState, LoadingState } from "../components/AsyncState";
import { useOperacao } from "../hooks/useOperacao";
import { entregaEncerrada } from "../utils/deliveryStatus";

export function MinhasEntregasPage() {
  useLocale();
  const { items, loading, error, load } = useOperacao();
  const [params, setParams] = useSearchParams();
  const busca = params.get("busca") || "";
  const filtro = params.get("filtro") || "ATIVAS";
  const entregaAberta = params.get("entrega");
  const visible = useMemo(() => {
    const filtradas = items.filter(
      (e) =>
        (filtro === "TODAS" ||
          (filtro === "CONCLUIDAS"
            ? e.status === "ENTREGUE"
            : !entregaEncerrada(e.status))) &&
        [
          e.codigo,
          e.clienteNome,
          e.destinatarioNome,
          e.bairroOrigem,
          e.bairroDestino,
          e.enderecoDestino,
        ]
          .join(" ")
          .toLowerCase()
          .includes(busca.toLowerCase()),
    );
    const destino = items.find((entrega) => entrega.id === entregaAberta);
    return destino && !filtradas.includes(destino) ? [destino, ...filtradas] : filtradas;
  }, [items, busca, filtro, entregaAberta]);
  function atualizar(chave: string, valor: string) {
    const p = new URLSearchParams(params);
    if (chave !== "entrega") p.delete("entrega");
    if (valor) p.set(chave, valor);
    else p.delete(chave);
    setParams(p, { replace: true });
  }
  if (loading)
    return (
      <main className="page">
        <LoadingState />
      </main>
    );
  return (
    <main className="page rolePortal courierPortal">
      <section className="panelCard">
        <div className="panelCardHeader">
          <div>
            <h2>{message("entregador.entregas.minhas.entregas")}</h2>
            <p>
              {message("entregador.entregas.execute.as.paradas.na.ordem.planejada.e.confira.o.recebimento")} </p>
          </div>
        </div>
        <div className="roleFilters">
          <label className="filterSearch">
            <Search size={18} />
            <input
              aria-label={message("entregador.entregas.buscar.entrega")}
              placeholder={message("entregador.entregas.cliente.destinatario.bairro.ou.identificador")}
              value={busca}
              onChange={(e) => atualizar("busca", e.target.value)}
            />
          </label>
          <div className="segmentedControl">
            {["ATIVAS", "TODAS", "CONCLUIDAS"].map((f) => (
              <button
                className={filtro === f ? "active" : ""}
                aria-pressed={filtro === f}
                key={f}
                onClick={() => atualizar("filtro", f)}
              >
                {f === "CONCLUIDAS"
                  ? message("entregador.entregas.concluidas")
                  : f === "ATIVAS"
                    ? message("entregador.entregas.ativas")
                    : message("entregador.entregas.todas")}
              </button>
            ))}
          </div>
        </div>
        {error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : null}
        {!visible.length ? (
          <EmptyState
            title={message("entregador.entregas.nenhuma.entrega.encontrada")}
            description={message("entregador.entregas.confira.os.filtros.escolhidos")}
          />
        ) : null}
        <div className="roleDeliveryList">
          {visible.map((e) => (
            <details
              key={e.id}
              className="deliveryAccordion"
              open={entregaAberta === e.id}
            >
              <summary
                onClick={(event) => {
                  event.preventDefault();
                  atualizar(
                    "entrega",
                    entregaAberta === e.id ? "" : e.id,
                  );
                }}
              >
                <strong>{e.codigo}</strong>
                <div>
                  <strong>{e.destinatarioNome}</strong>
                  <small>
                    {e.bairroOrigem} → {e.bairroDestino}
                  </small>
                </div>
                <span>{e.clienteNome}</span>
                <span>{e.enderecoDestino}</span>
                <strong>
                  {new Intl.NumberFormat(getLocale(), {
                    style: "currency",
                    currency: "BRL",
                  }).format(e.valorFinal)}
                </strong>
                <span className="statusBadge progress">
                  {domainLabel(e.status)}
                </span>
              </summary>
              {entregaAberta === e.id ? (
                <div className="deliveryExpanded">
                  <p>
                    {e.descricaoMercadoria}
                    {e.observacoes ? " · " + e.observacoes : ""}
                  </p>
                  <div className="quickLinks">
                    <Link
                      className="secondaryButton"
                      to={"/operacional/conversas?entrega=" + e.id}
                    >
                      <MessageCircle size={16} /> {message("entregador.entregas.conversar")} </Link>
                    {e.destinatarioTelefone ? (
                      <a
                        className="secondaryButton"
                        href={"tel:" + e.destinatarioTelefone}
                      >
                        <Phone size={16} /> {message("entregador.entregas.ligar")} </a>
                    ) : null}
                  </div>
                  <OperacaoEntrega
                    entregaId={e.id}
                    versao={e.versao}
                    status={e.status}
                    perfil="ENTREGADOR"
                    onChange={load}
                  />
                </div>
              ) : null}
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
