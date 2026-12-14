import { getLocale } from '../preferences';
import { formatMoney as portalMoney, message, useLocale } from '../i18n';
import {
  CheckCircle2,
  MapPin,
  Package,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { EntregaCliente, StatusEntrega } from "../types";
import type { Parada } from "../types/p2";
import { useId, useMemo } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useApiResource } from "../hooks/useApiResource";
import { apiErrorMessage } from "../services/apiError";

export { portalMoney };
export const portalDate = (value: string) =>
  new Date(value).toLocaleString(getLocale(), {
    timeZone: "America/Fortaleza",
    dateStyle: "short",
    timeStyle: "short",
  });
export function operationalDay(value: string | Date) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "America/Fortaleza",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));
  return ["year", "month", "day"]
    .map((key) => parts.find((p) => p.type === key)?.value)
    .join("-");
}
const getStatusNames = (): Record<StatusEntrega, string> => ({
  SOLICITADA: message("portal.resumo.aguardando.orcamento"),
  CONFIRMADA: message("portal.resumo.confirmada"),
  AGENDADA: message("portal.resumo.agendada"),
  AGUARDANDO_ENTREGADOR: message("portal.resumo.aguardando.entregador"),
  ENTREGADOR_DESIGNADO: message("portal.resumo.aguardando.coleta"),
  COLETADA: message("portal.resumo.coleta.realizada"),
  EM_ROTA: message("portal.resumo.em.rota"),
  TENTATIVA_FALHOU: message("portal.resumo.tentativa.falhou"),
  EM_DEVOLUCAO: message("portal.resumo.em.devolucao"),
  ENTREGUE: message("portal.resumo.entregue"),
  DEVOLVIDA: message("portal.resumo.devolvida"),
  FALHA_OPERACIONAL: message("portal.resumo.falha.operacional"),
  CANCELADA: message("portal.resumo.cancelada"),
});
export function PortalStatus({ status }: { status: StatusEntrega }) {
  useLocale();
  const tone =
    status === "ENTREGUE"
      ? "green"
      : ["EM_ROTA", "COLETADA"].includes(status)
        ? "teal"
        : ["CANCELADA", "FALHA_OPERACIONAL"].includes(status)
          ? "red"
          : "amber";
  return <span className={`portalStatus ${tone}`}>{getStatusNames()[status]}</span>;
}
export function PortalMetric({
  icon: Icon,
  tone,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  tone: "yellow" | "green" | "blue" | "navy";
  label: string;
  value: string | number;
  hint: string;
}) {
  return (
    <article className="metricCard overviewMetric">
      <div className={`metricIcon tone-${tone}`}><Icon size={19} aria-hidden="true" /></div>
      <span>{label}</span>
      <strong className={typeof value === 'string' ? 'smaller' : undefined}>{value}</strong>
      <div className="metricDelta">{hint}</div>
    </article>
  );
}

export function PortalPriority({
  icon: Icon, tone, title, description, actions,
}: {
  icon: LucideIcon;
  tone?: 'active' | 'done';
  title: string;
  description: ReactNode;
  actions?: ReactNode;
}) {
  const titleId = useId();
  return (
    <section className={`dashboardPriority ${tone ?? ''}`} aria-labelledby={titleId}>
      <span className="dashboardPriorityIcon"><Icon size={22} aria-hidden="true" /></span>
      <div>
        <h2 id={titleId}>{title}</h2>
        <div className="dashboardPriorityDescription">{description}</div>
      </div>
      {actions && <div className="dashboardPriorityActions">{actions}</div>}
    </section>
  );
}

export function PortalQuickActions({ items }: {
  items: { to: string; label: string; icon: LucideIcon; tone: 'yellow' | 'green' | 'slate' | 'navy' }[];
}) {
  useLocale();
  const titleId = useId();
  return (
    <section className="panelCard dashboardQuickActions" aria-labelledby={titleId}>
      <h2 id={titleId}>{message('painel.acoes.rapidas')}</h2>
      <div className="quickGrid">
        {items.map(({ to, label, icon: Icon, tone }) => (
          <Link key={to} className="quickTile" to={to}>
            <span className={`metricIcon tone-${tone}`}><Icon size={18} aria-hidden="true" /></span>
            <strong>{label}</strong>
          </Link>
        ))}
      </div>
    </section>
  );
}
export function useOverviewRoute(id?: string, operacional = false) {
  const consulta = useApiResource<Parada[]>(id ? (
    operacional ? `/operacao-entregador/entregas/${id}/paradas` : `/rotas/entregas/${id}`
  ) : null);
  const paradas = useMemo(
    () => consulta.data ? [...consulta.data].sort((a, b) => a.ordem - b.ordem) : null,
    [consulta.data],
  );
  const error = consulta.status === 'error'
    ? apiErrorMessage(consulta.error, message('portal.resumo.nao.foi.possivel.carregar.a.rota'))
    : '';
  return { paradas, error, reload: consulta.reload };
}
export function PortalRoute({
  paradas,
  bairros,
  compact = false,
}: {
  paradas: Parada[];
  bairros: { origem: string; destino: string };
  compact?: boolean;
}) {
  useLocale();
  return (
    <ol className={compact ? "portalRoute compact" : "portalRoute"}>
      {paradas.map((p, index) => (
        <li key={p.id}>
          <span
            className={`routeNode ${p.status === "CONCLUIDA" ? "done" : index === 0 ? "pickup" : "destination"}`}
          >
            {compact ? <MapPin size={18} /> : p.ordem}
          </span>
          <div>
            <strong>
              {p.tipo === "COLETA"
                ? message("portal.resumo.coleta")
                : p.tipo === "ENTREGA"
                  ? message("portal.resumo.entrega")
                  : message("portal.resumo.parada.intermediaria")}
            </strong>
            <p>{p.endereco}</p>
            <small>
              {index === 0
                ? bairros.origem
                : index === paradas.length - 1
                  ? bairros.destino
                  : p.contatoNome}
            </small>
          </div>
        </li>
      ))}
    </ol>
  );
}
export function AcompanhamentoResumo({
  entrega,
}: {
  entrega: EntregaCliente;
}) {
  useLocale();
  const { paradas, error } = useOverviewRoute(entrega.id);
  const coleta = [...entrega.historico]
    .reverse()
    .find((h) => h.novoStatus === "COLETADA");
  const coletada = entrega.status === 'COLETADA' ||
    !!coleta ||
    !!paradas?.some((p) => p.tipo === "COLETA" && p.status === "CONCLUIDA");
  const emRota = ["EM_ROTA", "EM_DEVOLUCAO", "TENTATIVA_FALHOU"].includes(
    entrega.status,
  );
  return (
    <section className="portalPanel trackingPanel">
      <div className="portalPanelHeading">
        <h2>{message("portal.resumo.rota.da.entrega")}</h2>
      </div>
      <div className="trackingColumns">
        <div>
          <div className="trackingCode">
            <h3>{entrega.codigo}</h3>
            <PortalStatus status={entrega.status} />
          </div>
          <p className="portalMuted">
            {message("portal.resumo.solicitada.em")} {portalDate(entrega.criadoEm)}
          </p>
          <ol className="portalTrackingTimeline">
            <li className={coletada ? "done" : "current"}>
              <span>{coletada ? <CheckCircle2 size={21} /> : null}</span>
              <div>
                <strong>{coletada ? message("portal.resumo.coleta.realizada") : message("portal.resumo.coleta")}</strong>
                <p>
                  {coleta
                    ? portalDate(coleta.alteradoEm)
                    : coletada
                      ? message("portal.resumo.coleta.concluida")
                      : message("portal.resumo.aguardando.coleta.2")}
                </p>
              </div>
            </li>
            <li className={emRota || entrega.status === 'COLETADA' ? "current" : "pending"}>
              <span />
              <div>
                <strong>
                  {emRota ? getStatusNames()[entrega.status] : message("portal.resumo.em.rota")}
                </strong>
                <p>
                  {emRota
                    ? entrega.status !== "EM_ROTA"
                      ? message("portal.resumo.consulte.o.historico.para.acompanhar.a.retomada")
                      : message("portal.resumo.sua.entrega.esta.em.transito")
                    : message("portal.resumo.aguardando.inicio.da.rota")}
                </p>
              </div>
            </li>
            <li className="pending">
              <span />
              <div>
                <strong>{message("portal.resumo.entregue")}</strong>
                <p>{message("portal.resumo.aguardando.conclusao")}</p>
              </div>
            </li>
          </ol>
        </div>
        <div className="trackingRoute">
          {error ? (
            <p role="alert" className="errorMessage">
              {error}
            </p>
          ) : paradas === null ? (
            <p role="status">{message("portal.resumo.carregando.rota")}</p>
          ) : paradas.length ? (
            <PortalRoute
              compact
              paradas={paradas}
              bairros={{
                origem: entrega.bairroOrigem,
                destino: entrega.bairroDestino,
              }}
            />
          ) : (
            <p className="portalEmpty">{message("portal.resumo.rota.ainda.nao.cadastrada")}</p>
          )}
          <div className="trackingValue">
            <span className="portalIcon amber">
              <Package size={25} />
            </span>
            <div>
              <span>{message("portal.resumo.valor.da.entrega")}</span>
              <strong>
                {entrega.status === "SOLICITADA" && !entrega.valorFinal
                  ? message("portal.resumo.a.confirmar")
                  : portalMoney(entrega.valorFinal)}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
