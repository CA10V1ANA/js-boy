import { Link } from 'react-router-dom';
import { formatPhone } from '../utils/inputMasks';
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
  if (client) return <main>
    <p className="intro">{message('ajuda.para.duvidas.sobre.uma.entrega.use.conversar.mensagens.nao.alteram.p')}</p>
    {error && <p role="alert">{error}</p>}
    {contato && <div className="addr-grid stagger">
      {whatsapp && <article className="card help-card"><div className="ic"><MessageCircle/></div>
        <h3>{message('ajuda.whatsapp.de.atendimento')}</h3>
        <p>{[contato.horarioAtendimento,contato.cidade,contato.estado].filter(Boolean).join(' · ')}<br/>{formatPhone(contato.whatsapp || '')}</p>
        <a className="btn btn-whats btn-sm" href={whatsapp} target="_blank" rel="noopener noreferrer">{message('portal.web.whats')}</a>
      </article>}
      {contato.telefone && <article className="card help-card"><div className="ic"><Phone/></div>
        <h3>{message('portal.web.call')}</h3><p>{message('portal.web.callText')}</p>
        <a className="btn btn-dark btn-sm" href={'tel:'+contato.telefone}>{message('ajuda.ligar.para')} {formatPhone(contato.telefone)}</a>
      </article>}
      {contato.email && <article className="card help-card"><div className="ic"><Mail/></div>
        <h3>{message('portal.web.email')}</h3><p>{message('portal.web.emailText')}</p>
        <a className="btn btn-ghost btn-sm" href={'mailto:'+contato.email}>{contato.email}</a>
      </article>}
      {!whatsapp && !contato.telefone && !contato.email && <p>{message('ajuda.canal.de.atendimento.ainda.nao.configurado.pela.empresa')}</p>}
    </div>}
    <div className="section-title"><h2>{message('portal.ui.faq')}</h2></div>
    <div className="how stagger">
      {[
        ['portal.web.faqPrice','portal.web.p4'],['portal.web.faqCancel','portal.web.cancelText'],['portal.web.faqWho','portal.web.publicText'],
      ].map(([question,answer]) => <article key={question} className="card">
        <div className="num">?</div><h3>{message(question)}</h3><p>{message(answer)}</p>
      </article>)}
    </div>
    <div className="section-title"><h2>{message('portal.web.talkHere')}</h2></div>
    <div className="card contact"><div><h3>{message('portal.web.inbox')}</h3><p>{message('portal.web.inboxText')}</p></div>
      <Link className="btn btn-primary" to="/conversas">{message('portal.web.openChat')}</Link></div>
  </main>;
  return (
    <main className="page">
      <section className="panelCard notificationPanel">
        <h2>{message("ajuda.ajuda.e.contato")}</h2>
        <p>
          {message("ajuda.para.duvidas.sobre.uma.entrega.use.conversar.mensagens.nao.alteram.p")} </p>
        {error ? <p role="alert">{error}</p> : null}
        {contato ? (
          <>
            <h2>{contato.nomeFantasia}</h2>
            <p>{contato.horarioAtendimento}</p>
            <div className="quickLinks">
              {contato.telefone ? (
                <a className="secondaryButton" href={`tel:${contato.telefone}`}>
                  {message("ajuda.ligar.para")} {contato.telefone}
                </a>
              ) : null}
              {whatsapp ? (
                <a
                  className="secondaryButton"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={whatsapp}
                >
                  {message("ajuda.whatsapp.de.atendimento")} </a>
              ) : null}
              {contato.email ? (
                <a className="secondaryButton" href={`mailto:${contato.email}`}>
                  {contato.email}
                </a>
              ) : null}
            </div>
            {!contato.telefone && !contato.whatsapp && !contato.email ? (
              <p>{message("ajuda.canal.de.atendimento.ainda.nao.configurado.pela.empresa")}</p>
            ) : null}
          </>
        ) : null}

      </section>
    </main>
  );
}
