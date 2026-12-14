import { message, useLocale } from '../i18n';
import {
  BarChart3,
  CheckCircle2,
  ChevronRight,
  DollarSign,
  Map,
  MessageCircle,
  Package,
  Truck,
  User,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ErrorState, LoadingState } from "../components/AsyncState";
import { AvisosResumo } from "../components/AvisosResumo";
import {
  PortalMetric,
  PortalPriority,
  PortalQuickActions,
  PortalRoute,
  PortalStatus,
  operationalDay,
  portalMoney,
  useOverviewRoute,
} from "../components/PortalOverview";
import { useOperacao } from "../hooks/useOperacao";
import { entregaEncerrada } from "../utils/deliveryStatus";

export function EntregadorOverviewPage() {
  useLocale();
  const { items, summary, loading, error, load } = useOperacao();
  const proxima = items.find((e) => !entregaEncerrada(e.status));
  const { paradas, error: routeError, reload: recarregarRota } = useOverviewRoute(proxima?.id, true);
  const hoje = operationalDay(new Date());
  const doDia = items.filter(
    (e) =>
      operationalDay(e.criadoEm) === hoje ||
      (e.concluidaEm && operationalDay(e.concluidaEm) === hoje) ||
      e.historico.some(
        (h) =>
          h.novoStatus === "ENTREGADOR_DESIGNADO" &&
          operationalDay(h.alteradoEm) === hoje,
      ),
  );
  const proximaParada = paradas?.find((p) => p.status !== "CONCLUIDA");
  const coletaInicial = paradas?.[0];
  const aguardaColeta = coletaInicial?.tipo === "COLETA" && coletaInicial.status !== "CONCLUIDA";
  let proximaAcao = message("entregador.resumo.confira.as.paradas.no.detalhe");
  let textoAcao = message("entregador.resumo.abrir.entrega");
  let endereco: string | undefined;
  switch (proxima?.status) {
    case "ENTREGADOR_DESIGNADO":
      proximaAcao = message("entregador.resumo.abra.a.entrega.e.confirme.a.coleta.quando.chegar.ao.endereco");
      textoAcao = message(aguardaColeta || !coletaInicial ? "entregador.resumo.ir.para.coleta" : "entregador.entregas.confirmar.etapa.de.coleta");
      if (aguardaColeta) endereco = coletaInicial.endereco;
      break;
    case "COLETADA":
      proximaAcao = message(aguardaColeta
        ? "entregador.resumo.abra.a.entrega.e.confirme.a.coleta.quando.chegar.ao.endereco"
        : "entregador.resumo.abra.a.entrega.e.inicie.a.rota.para.seguir.ao.destino");
      textoAcao = message(aguardaColeta ? "entregador.resumo.ir.para.coleta" : "entregador.resumo.iniciar.rota");
      if (aguardaColeta) endereco = coletaInicial.endereco;
      break;
    case "TENTATIVA_FALHOU":
      proximaAcao = message("entregador.resumo.abra.a.entrega.e.retome.a.rota.quando.puder.continuar");
      textoAcao = message("entregador.entregas.retomar.rota");
      break;
    case "EM_DEVOLUCAO":
      proximaAcao = message("entregador.resumo.confirme.devolucao");
      textoAcao = message("entregador.entregas.confirmar.devolucao");
      break;
    case "EM_ROTA":
      if (proximaParada) {
        endereco = proximaParada.endereco;
        proximaAcao = message("entregador.resumo.siga.para.value.e.conclua.esta.parada", { value1: endereco });
      } else if (paradas?.length) {
        proximaAcao = message("entregador.resumo.a.rota.terminou.confirme.o.recebimento.e.finalize.a.entrega");
        textoAcao = message("entregador.resumo.receber.e.finalizar");
      }
      break;
  }
  if (loading)
    return (
      <main className="page">
        <LoadingState />
      </main>
    );
  if (error || !summary)
    return (
      <main className="page">
        <ErrorState message={error} onRetry={() => void load()} />
      </main>
    );
  return (
    <main className="page portalOverview dashboardOverview">
      <PortalPriority
        icon={proxima ? Truck : CheckCircle2}
        tone={proxima ? 'active' : 'done'}
        title={message(proxima ? "entregador.resumo.proxima.acao" : "entregador.resumo.trabalho.em.dia")}
        description={proxima ? (
          <>
            <p>{proximaAcao}</p>
            <PortalStatus status={proxima.status} />
          </>
        ) : <p>{message("entregador.resumo.nao.ha.nenhuma.entrega.pendente")}</p>}
        actions={proxima ? (
          <>
            <Link className="portalPrimaryButton" to={"/minhas-entregas?entrega=" + proxima.id}>
              <Truck size={18} aria-hidden="true" />
              {textoAcao}
            </Link>
            {endereco && (
              <a
                className="portalOutlineButton"
                target="_blank"
                rel="noopener noreferrer"
                href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(endereco)}
              >
                <Map size={18} aria-hidden="true" />
                {message("entregador.resumo.abrir.endereco")}
              </a>
            )}
          </>
        ) : (
          <Link className="portalOutlineButton" to="/minhas-entregas">
            {message("entregador.resumo.ver.historico")} <ChevronRight size={18} aria-hidden="true" />
          </Link>
        )}
      />
      <PortalQuickActions items={[
        { to: '/minhas-entregas', icon: Package, tone: 'yellow', label: message('navegacao.minhas.entregas') },
        { to: '/meu-faturamento', icon: BarChart3, tone: 'green', label: message('navegacao.meu.faturamento') },
        { to: '/operacional/conversas', icon: MessageCircle, tone: 'navy', label: message('navegacao.conversas') },
        { to: '/meu-perfil', icon: User, tone: 'slate', label: message('navegacao.meu.perfil') },
      ]} />
      <section aria-labelledby="courier-overview-metrics">
        <h2 className="sectionTitle" id="courier-overview-metrics">{message("entregador.resumo.resumo.das.entregas")}</h2>
        <div className="metricGrid">
          <PortalMetric
            icon={Package}
            tone="yellow"
            label={message("entregador.resumo.entregas.hoje")}
            value={doDia.length}
            hint={message("entregador.resumo.atribuidas.ou.concluidas.hoje")}
          />
          <PortalMetric
            icon={Truck}
            tone="green"
            label={message("entregador.resumo.em.andamento")}
            value={summary.emRota}
            hint={message("entregador.resumo.em.deslocamento.agora")}
          />
          <PortalMetric
            icon={CheckCircle2}
            tone="blue"
            label={message("entregador.resumo.concluidas")}
            value={summary.concluidasHoje}
            hint={message("entregador.resumo.finalizadas.hoje")}
          />
          <PortalMetric
            icon={DollarSign}
            tone="navy"
            label={
              summary.valorRecebidoHoje === undefined
                ? message("entregador.resumo.valor.movimentado.hoje")
                : message("entregador.resumo.recebido.hoje")
            }
            value={portalMoney(
              summary.valorRecebidoHoje ?? summary.valorMovimentadoHoje,
            )}
            hint={
              summary.valorRecebidoHoje === undefined
                ? message("entregador.resumo.valor.dos.servicos.nao.e.comissao")
                : message("entregador.resumo.recebimentos.liquidos.do.dia")
            }
          />
        </div>
      </section>
      <div className="portalOverviewColumns">
        <div className="portalOverviewMain">
          {proxima && (
            <section className="portalPanel">
              <div className="portalPanelHeading">
                <h2>{message('portal.resumo.rota.da.entrega')}</h2>
                <strong>{proxima.codigo}</strong>
              </div>
              <div className="nextDeliveryColumns">
                <div>
                  {routeError ? (
                    <div>
                      <p role="alert" className="errorMessage">{routeError}</p>
                      <button className="portalOutlineButton" type="button" onClick={recarregarRota}>{message('estado.tentar.novamente')}</button>
                    </div>
                  ) : paradas === null ? (
                    <p role="status">{message("entregador.resumo.carregando.rota")}</p>
                  ) : paradas.length ? (
                    <PortalRoute
                      compact
                      paradas={paradas}
                      bairros={{ origem: proxima.bairroOrigem, destino: proxima.bairroDestino }}
                    />
                  ) : (
                    <p className="portalEmpty">{message("entregador.resumo.rota.ainda.nao.cadastrada")}</p>
                  )}
                </div>
                <div className="nextDeliveryMeta">
                  <span>{message("entregador.resumo.cliente")}</span>
                  <strong>{proxima.clienteNome}</strong>
                  <span>{message("entregador.resumo.valor.da.entrega")}</span>
                  <strong>{portalMoney(proxima.valorFinal)}</strong>
                </div>
              </div>
            </section>
          )}
          <section className="portalPanel">
            <div className="portalPanelHeading">
              <div>
                <h2>{message("entregador.resumo.entregas.de.hoje")}</h2>
                <p>{message("entregador.resumo.acompanhe.o.andamento.das.suas.entregas")}</p>
              </div>
              <Link className="portalTextLink" to="/minhas-entregas">
                {message("entregador.resumo.ver.todas")} <ChevronRight size={18} />
              </Link>
            </div>
            <div className="portalDeliveryRows">
              {doDia.length ? (
                doDia.slice(0, 3).map((e, i) => (
                  <Link
                    className="portalDeliveryRow"
                    key={e.id}
                    to={"/minhas-entregas?entrega=" + e.id}
                  >
                    <span className="deliveryRowNumber">{i + 1}</span>
                    <div className="portalRowRoute">
                      <strong>{e.enderecoOrigem}</strong>
                      <small>
                        {e.bairroOrigem} → {e.bairroDestino}
                      </small>
                    </div>
                    <span className="portalRowClient">{e.clienteNome}</span>
                    <strong className="portalRowMoney">
                      {portalMoney(e.valorFinal)}
                    </strong>
                    <PortalStatus status={e.status} />
                    <ChevronRight size={18} />
                  </Link>
                ))
              ) : (
                <p className="portalEmpty">
                  {message("entregador.resumo.nenhuma.entrega.atribuida.ou.concluida.hoje")} </p>
              )}
            </div>
          </section>
        </div>
        <aside className="portalOverviewAside">
          <AvisosResumo />
        </aside>
      </div>
    </main>
  );
}
