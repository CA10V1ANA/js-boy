import { Mail, MessageCircle, Phone } from 'lucide-react';
import { message, useLocale } from '../i18n';
import { useEffect, useState } from "react";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/apiError";
import { useAuth } from "../contexts/AuthContext";
import { useAreaOperacional } from "../hooks/useAreaOperacional";
import { ConfiguracaoEmpresa } from "../types";
import { whatsappHref } from '../utils/whatsapp';

export function AjudaPage() {
  useLocale();
  const { usuario } = useAuth();
  const client = usuario?.perfil === 'CLIENTE';
  const operacional = useAreaOperacional();
  const [contato, setContato] = useState<ConfiguracaoEmpresa | null>(null);
  const [error, setError] = useState("");
  const whatsapp = whatsappHref(contato?.whatsapp, undefined, false);
  useEffect(() => {
    api
      .get<ConfiguracaoEmpresa>(
        usuario?.perfil === "CLIENTE"
          ? "/cliente/contato"
          : operacional
            ? "/operacao-entregador/contato"
            : "/configuracoes/empresa",
      )
      .then((r) => setContato(r.data))
      .catch((r) =>
        setError(
          apiErrorMessage(r, message("ajuda.nao.foi.possivel.consultar.o.atendimento")),
        ),
      );
  }, [usuario?.perfil, operacional]);
  return (
    <main className="page">
      <section className="panelCard notificationPanel">
        {!client && <h2>{message("ajuda.ajuda.e.contato")}</h2>}
        <p>
          {message("ajuda.para.duvidas.sobre.uma.entrega.use.conversar.mensagens.nao.alteram.p")} </p>
        {error ? <p role="alert">{error}</p> : null}
        {contato ? (
          <>
            <h2>{contato.nomeFantasia}</h2>
            <p>{contato.horarioAtendimento}</p>
            <div className={client ? "contactOptions" : "quickLinks"}>
              {contato.telefone ? (
                <a className="secondaryButton" href={`tel:${contato.telefone}`}>
                  {client && <Phone />} {message("ajuda.ligar.para")} {contato.telefone}
                </a>
              ) : null}
              {whatsapp ? (
                <a
                  className="secondaryButton"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={whatsapp}
                >
                  {client && <MessageCircle />} {message("ajuda.whatsapp.de.atendimento")} </a>
              ) : null}
              {contato.email ? (
                <a className="secondaryButton" href={`mailto:${contato.email}`}>
                  {client && <Mail />} {contato.email}
                </a>
              ) : null}
            </div>
            {!contato.telefone && !contato.whatsapp && !contato.email ? (
              <p>{message("ajuda.canal.de.atendimento.ainda.nao.configurado.pela.empresa")}</p>
            ) : null}
          </>
        ) : null}
        {client && <section className="clientFaq">
          <h2>{message('portal.ui.faq')}</h2>
          {[
            ['portal.ui.how', 'portal.cliente.a.solicitacao.entra.como.solicitada.a.js.boy.revisa.rota.disponibili'],
            ['portal.ui.pay', 'cliente.pagamentos.recebimentos.confirmados.pela.js.boy.pix.e.destinado.ao.entregador.r'],
            ['portal.ui.help', 'conversas.abra.conversar.no.detalhe.de.uma.entrega.para.comecar'],
          ].map(([key, answer]) => <details key={key}>
            <summary>{message(key)}</summary><p>{message(answer)}</p>
          </details>)}
        </section>}
      </section>
    </main>
  );
}
