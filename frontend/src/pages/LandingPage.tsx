import { message, useLocale } from '../i18n';
import { AppearancePreferences } from '../components/AppearancePreferences';
import {
  Bike,
  Building2,
  Clock3,
  History,
  Instagram,
  LockKeyhole,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  PackageCheck,
  Phone,
  Route,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ContactForm } from '../components/ContactForm';
import { businessConfig, BusinessContact } from '../config/business';

const getNavItems = () => ([
  ['/', message("site.inicio")],
  ['/servicos', message("site.servicos")],
  ['/como-funciona', message("site.como.funciona")],
  ['/para-empresas', message("site.para.clientes")],
  ['/contato', message("site.contato")],
]);

const getBenefits = () => ([
  { icon: Route, title: message('site.publico.solicitar'), text: message('site.publico.solicitar.texto') },
  { icon: PackageCheck, title: message('site.publico.acompanhar'), text: message('site.publico.acompanhar.texto') },
  { icon: History, title: message('site.publico.pagamentos'), text: message('site.publico.pagamentos.texto') },
  { icon: LockKeyhole, title: message('site.publico.conta'), text: message('site.publico.conta.texto') },
]);

const getServices = () => ([
  { icon: Bike, title: message('site.coleta.e.entrega'), text: message('site.publico.coleta.texto') },
  { icon: Route, title: message('site.publico.paradas'), text: message('site.publico.paradas.texto') },
  { icon: Building2, title: message('site.publico.pessoas.empresas'), text: message('site.publico.pessoas.empresas.texto') },
]);

const getSteps = () => ([
  [message('site.publico.criar.conta'), message('site.publico.passo.cadastro')],
  [message('site.publico.solicitar'), message('site.publico.passo.solicitar')],
  [message('site.publico.combinar'), message('site.publico.passo.combinar')],
  [message('site.publico.acompanhar'), message('site.publico.passo.acompanhar')],
]);

function PublicNextStep() {
  return (
    <div className="publicNextStep">
      <div>
        <h2>{message('site.publico.comecar')}</h2>
        <p>{message('site.publico.cadastro.contratacao')}</p>
      </div>
      <div className="siteHeroActions">
        <Link to="/cadastro" className="siteYellowButton">{message('site.publico.criar.conta')}</Link>
        <Link to="/contato" className="siteGhostButton">{message('site.publico.falar.equipe')}</Link>
      </div>
    </div>
  );
}

function contactIcon(contact: BusinessContact) {
  if (contact.label === 'WhatsApp') return <MessageCircle size={18} aria-hidden="true" />;
  if (contact.label === 'E-mail') return <Mail size={18} aria-hidden="true" />;
  if (contact.label === 'Instagram') return <Instagram size={18} aria-hidden="true" />;
  return <Phone size={18} aria-hidden="true" />;
}

function configuredContacts() {
  return [
    businessConfig.phone,
    businessConfig.whatsapp,
    businessConfig.email,
    businessConfig.instagram,
  ].filter((contact): contact is BusinessContact => Boolean(contact));
}

export function Brand() {
  useLocale();
  return (
    <Link className="siteBrand" to="/" aria-label={message("site.js.boy.inicio")}>
      <span className="siteBrandMark">
        <img src="/assets/js-boy-logo-oficial-2026.jpg" alt="" aria-hidden="true" />
      </span>
      <span>
        <strong>JS BOY</strong>
        <small>{message("site.entregas")}</small>
      </span>
    </Link>
  );
}

export function PublicHeader() {
  const locale = useLocale();
  const { pathname, key } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const siteNav = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { setMenuOpen(false); }, [key]);
  useEffect(() => {
    const navigation = siteNav.current;
    const breakpoint = window.matchMedia?.('(max-width: 980px)');
    function syncMenu() {
      if (navigation) navigation.inert = Boolean(breakpoint?.matches && !menuOpen);
      if (breakpoint && !breakpoint.matches) setMenuOpen(false);
    }
    syncMenu();
    breakpoint?.addEventListener('change', syncMenu);
    return () => breakpoint?.removeEventListener('change', syncMenu);
  }, [menuOpen]);
  useEffect(() => {
    if (!menuOpen) return;
    siteNav.current?.querySelector('a')?.focus();
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !siteNav.current?.contains(event.target) && !menuButton.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    }
    function closeWithEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButton.current?.focus();
    }
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeWithEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeWithEscape);
    };
  }, [menuOpen]);
  useEffect(() => {
    const titles: Record<string, string> = {
      '/login': 'login.acesso.a.js.boy',
      '/cadastro': 'cliente.cadastro.criar.conta.como.cliente',
      '/esqueci-senha': 'senha.recuperar.recuperar.senha',
    };
    if (titles[pathname]) document.title = `${message(titles[pathname])} | JS Boy`;
  }, [pathname, locale]);

  return (
    <header className="siteHeader">
      <div className="siteContainer siteHeaderInner">
        <Brand />
        <nav ref={siteNav} className={menuOpen ? 'siteNav mobileOpen' : 'siteNav'} id="site-navigation" aria-label={message("site.navegacao.do.site")}>
          {getNavItems().map(([to, label]) => (
            <NavLink
              className={({ isActive }: { isActive: boolean }) => (isActive ? 'active' : '')}
              end={to === '/'}
              to={to}
              key={to}
              onClick={() => setMenuOpen(false)}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="siteActions">
          <AppearancePreferences />
          <Link className="siteGhostButton" to="/contato">{message("site.solicitar.contato")}</Link>
          <Link className="siteYellowButton small" to="/login">{message("site.entrar")}</Link>
        </div>
        <button
          ref={menuButton}
          className="siteMenuButton"
          type="button"
          aria-label={menuOpen ? message("site.fechar.menu") : message("site.abrir.menu")}
          aria-controls="site-navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  );
}

export function SiteFooter() {
  useLocale();
  const contacts = configuredContacts();

  return (
    <footer className="siteFooter">
      <div className="siteContainer footerGrid">
        <div>
          <Brand />
          <p>{message("site.operacao.de.entregas.da.js.boy")}</p>
        </div>
        <div>
          <h3>{message("site.navegacao")}</h3>
          {getNavItems().map(([to, label]) => (
            <Link key={to} to={to}>{label}</Link>
          ))}
        </div>
        <div>
          <h3>{message("site.acesso")}</h3>
          <Link to="/login">{message("site.entrar.no.sistema")}</Link>
          <Link to="/contato">{message("site.solicitar.contato")}</Link>
          <Link to="/politica-de-privacidade">{message("site.politica.de.privacidade")}</Link>
        </div>
        <div>
          <h3>{message("site.contato")}</h3>
          {contacts.length === 0 ? (
            <Link to="/contato">{message("site.formulario.de.contato")}</Link>
          ) : contacts.map((contact) => (
            <a key={contact.label} href={contact.href} target={contact.href?.startsWith('https://') ? '_blank' : undefined} rel="noreferrer">
              {contactIcon(contact)} {contact.value}
            </a>
          ))}
        </div>
      </div>
      <div className="siteCopyright">© {new Date().getFullYear()} JS Boy. <img src="/assets/js-boy-logo-oficial-2026.jpg" alt="" aria-hidden="true" /></div>
    </footer>
  );
}

export function PublicLayout() {
  const locale = useLocale();
  const whatsapp = businessConfig.whatsapp;
  const { pathname } = useLocation();
  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    const pages: Record<string, [string, string]> = {
      '/': [message("site.js.boy.entregas.empresariais"), message("site.gestao.de.entregas.empresariais.com.acompanhamento.pix.direto.e.cont")],
      '/servicos': [message("site.servicos.de.entrega.js.boy"), message("site.conheca.os.servicos.de.coleta.entrega.e.acompanhamento.operacional.d")],
      '/como-funciona': [message("site.como.funciona.js.boy"), message("site.entenda.como.contratar.e.acompanhar.entregas.com.a.js.boy")],
      '/para-empresas': [message("site.solucoes.para.clientes.js.boy"), message("site.operacao.de.entregas.para.pessoas.e.empresas.com.acesso.protegido")],
      '/contato': [message("site.contato.js.boy"), message("site.fale.com.a.js.boy.e.solicite.uma.avaliacao.da.sua.necessidade.de.ent")],
      '/politica-de-privacidade': [message("site.politica.de.privacidade.js.boy"), message("site.saiba.como.a.js.boy.trata.e.protege.dados.pessoais")],
    };
    const page = pages[pathname.replace(/\/+$/, '') || '/'];
    const [title, description] = page || [`${message('site.pagina.nao.encontrada')} | JS Boy`, message('site.pagina.nao.encontrada.descricao')];
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (page) {
      if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
      canonical.href = `${window.location.origin}${pathname}`;
    } else {
      canonical?.remove();
    }
  }, [pathname, locale]);
  useEffect(() => {
    const update = () => setShowTop(window.scrollY > 480);
    update(); window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return (
    <div className="sitePage">
      <a className="skipLink" href="#conteudo-principal">{message("site.pular.para.o.conteudo")}</a>
      <PublicHeader />
      <main id="conteudo-principal"><Outlet /></main>
      <SiteFooter />
      {whatsapp?.href && pathname !== '/contato' ? <a className="floatingAction floatingWhatsapp" href={whatsapp.href} target="_blank" rel="noreferrer" aria-label={message("site.falar.com.a.js.boy.pelo.whatsapp")}><MessageCircle size={22} aria-hidden="true" /></a> : null}
      {showTop ? <button className="floatingAction floatingTop" type="button" aria-label={message("site.voltar.ao.topo")} onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>↑</button> : null}
    </div>
  );
}

export function NotFoundPage() {
  useLocale();
  return (
    <section className="siteSection">
      <div className="siteContainer">
        <h1>{message('site.pagina.nao.encontrada')}</h1>
        <p>{message('site.pagina.nao.encontrada.descricao')}</p>
        <Link className="siteYellowButton" to="/">{message('site.pagina.nao.encontrada.voltar')}</Link>
      </div>
    </section>
  );
}

export function LandingPage() {
  useLocale();
  const whatsapp = businessConfig.whatsapp;

  return (
    <>
      <section className="siteHero">
        <div className="siteContainer siteHeroInner">
          <div className="siteHeroText">
            <span className="sitePill"><Bike size={14} /> JS BOY</span>
            <h1>{message("landing.entregas")} <mark>{message("landing.organizadas")}</mark>{message("site.com.responsabilidade")}</h1>
            <p>
              {message('site.publico.inicio.descricao')} </p>
            <div className="siteHeroActions">
              <Link className="siteYellowButton" to="/contato">{message("site.solicitar.contato")} <span>→</span></Link>
              {whatsapp ? (
                <a className="siteOutlineButton" href={whatsapp.href} target="_blank" rel="noreferrer">
                  <MessageCircle size={17} /> {message("site.whatsapp")} </a>
              ) : null}
            </div>
          </div>
          <div className="siteHeroVisual">
            {whatsapp ? (
              <a className="siteBikeBadge officialLogoLink" href={whatsapp.href} target="_blank" rel="noreferrer" aria-label={message("site.conversar.com.a.js.boy.pelo.whatsapp")}>
                <img src="/assets/js-boy-logo-oficial-2026.jpg" alt={message("site.logo.oficial.da.js.boy.entregas")} />
              </a>
            ) : (
              <div className="siteBikeBadge">
                <img src="/assets/js-boy-logo-oficial-2026.jpg" alt={message("site.logo.oficial.da.js.boy.entregas")} />
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="siteSection compact">
        <div className="siteContainer">
          <div className="siteSectionTitle centered">
            <h2>{message('site.publico.beneficios')}</h2>
            <p>{message('site.publico.beneficios.descricao')}</p>
          </div>
          <div className="benefitGrid">
            {getBenefits().map((benefit, index) => (
              <article className={index === 0 ? 'benefitCard featured' : 'benefitCard'} key={benefit.title}>
                <benefit.icon size={37} />
                <h3>{benefit.title}</h3>
                <p>{benefit.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <SiteCta />
    </>
  );
}

export function ServicesPage() {
  useLocale();
  return (
    <section className="siteSection publicStandalone">
      <div className="siteContainer">
        <div className="siteSectionTitle">
          <h1>{message("site.servicos")}</h1>
          <p>{message("site.o.escopo.de.cada.entrega.e.confirmado.diretamente.pela.js.boy")}</p>
        </div>
        <div className="servicesGrid">
          {getServices().map((service) => (
            <article className="serviceTile" key={service.title}>
              <span><service.icon size={23} /></span>
              <h3>{service.title}</h3>
              <p>{service.text}</p>
            </article>
          ))}
        </div>
        <PublicNextStep />
      </div>
    </section>
  );
}

export function HowItWorksPage() {
  useLocale();
  return (
    <section className="siteSection publicStandalone">
      <div className="siteContainer">
        <div className="siteSectionTitle">
          <h1>{message("site.como.funciona")}</h1>
          <p>{message('site.publico.como.descricao')}</p>
        </div>
        <div className="stepsGrid">
          {getSteps().map(([title, text], index) => (
            <article className="stepCard" key={title}>
              <span>{index + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
        <PublicNextStep />
      </div>
    </section>
  );
}

export function CompaniesPage() {
  useLocale();
  return (
    <section className="siteSection publicStandalone customerPublicPage">
      <div className="siteContainer">
        <div className="siteSectionTitle">
          <span className="publicEyebrow">{message('site.para.clientes')}</span>
          <h1>{message('site.publico.cliente.titulo')}</h1>
          <p>{message('site.publico.cliente.descricao')}</p>
        </div>
        <div className="siteHeroActions customerPublicActions">
          <Link to="/cadastro" className="siteYellowButton">{message('site.publico.criar.conta')}</Link>
          <Link to="/login" className="siteGhostButton">{message('site.publico.ja.cliente')}</Link>
        </div>
        <div className="servicesGrid customerTaskGrid">
          {getBenefits().slice(0, 3).map(item => (
            <article className="serviceTile" key={item.title}>
              <span><item.icon size={23} aria-hidden="true" /></span>
              <h2>{item.title}</h2>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
        <div className="customerPublicHelp">
          <div>
            <h2>{message('site.publico.primeiro.acesso')}</h2>
            <p>{message('site.publico.passo.cadastro')}</p>
            <p>{message('site.publico.cadastro.contratacao')}</p>
          </div>
          <div>
            <h2>{message('site.publico.conta')}</h2>
            <p>{message('site.publico.conta.texto')}</p>
            <Link to="/contato">{message('site.publico.falar.equipe')}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ContactPage() {
  useLocale();
  const contacts = configuredContacts();

  return (
    <section className="siteSection contactSection publicStandalone">
      <div className="siteContainer contactGrid">
        <div className="contactIntro">
          <div className="siteSectionTitle">
            <h1>{message("site.fale.com.a.js.boy")}</h1>
            <p>{message("site.envie.uma.solicitacao.para.a.equipe.avaliar.sua.necessidade")}</p>
          </div>
        </div>
        <ContactForm />
        <div className="contactList">
            {contacts.map((contact) => (
              <article key={contact.label}>
                {contactIcon(contact)}
                <span>{contact.label.toUpperCase()}</span>
                <strong>
                  <a href={contact.href} target={contact.href?.startsWith('https://') ? '_blank' : undefined} rel="noreferrer">
                    {contact.value}
                  </a>
                </strong>
              </article>
            ))}
            {businessConfig.city ? (
              <article><MapPin size={23} /><span>{message("landing.cidade")}</span><strong>{businessConfig.city}</strong></article>
            ) : null}
            {businessConfig.hours ? (
              <article><Clock3 size={23} /><span>{message("site.horario")}</span><strong>{businessConfig.hours}</strong></article>
            ) : null}
            {contacts.length === 0 && !businessConfig.city && !businessConfig.hours ? (
              <p className="contactFallback">{message("site.o.formulario.ao.lado.e.o.canal.de.contato.disponivel")}</p>
            ) : null}
        </div>
      </div>
    </section>
  );
}

function SiteCta() {
  useLocale();
  return (
    <section className="siteCta">
      <div className="siteContainer">
        <h2>{message("site.precisa.conversar.sobre.uma.entrega")}</h2>
        <p>{message("site.envie.as.informacoes.para.a.js.boy.analisar")}</p>
        <div className="siteCtaActions">
          <Link to="/contato">{message("site.solicitar.contato")}</Link>
          <Link to="/login">{message("site.ja.tenho.acesso")}</Link>
        </div>
      </div>
    </section>
  );
}
