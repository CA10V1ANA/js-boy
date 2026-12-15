import { message, useLocale } from '../i18n';
import { AppearancePreferences } from '../components/AppearancePreferences';
import { InteractiveRouteHero } from '../components/InteractiveRouteHero';
import {
  ArrowRight,
  Clock3,
  Instagram,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Navigation,
  Phone,
  ShieldCheck,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigationType, useOutletContext } from 'react-router-dom';
import { ContactForm } from '../components/ContactForm';
import type { ContactDraft, ContactFormData } from '../components/ContactForm';
import { businessConfig, BusinessContact } from '../config/business';

const SERVICE_INDICES = [1, 2, 3] as const;
const FLOW_INDICES = [0, 1, 2, 3] as const;
const SPEC_INDICES = [1, 2, 3] as const;

function serviceIcon(index: 1 | 2 | 3) {
  if (index === 1) return <Truck size={20} aria-hidden="true" />;
  if (index === 2) return <Navigation size={20} aria-hidden="true" />;
  return <Wallet size={20} aria-hidden="true" />;
}

const getNavItems = () => ([
  ['/', message('site.inicio')],
  ['/servicos', message('site.v2.nav.servicos')],
  ['/como-funciona', message('site.v2.nav.fluxo')],
  ['/para-empresas', message('site.v2.nav.portal')],
  ['/contato', message('site.v2.nav.contato')],
] as const);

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

function normalizePath(pathname: string) {
  return pathname.replace(/\/+$/, '').toLowerCase() || '/';
}

function directPhoneDisplay() {
  return businessConfig.whatsapp?.value || businessConfig.phone?.value || '';
}

function directPhoneHref() {
  return businessConfig.whatsapp?.href || businessConfig.phone?.href;
}

export function BrandMotoMark({ size = 38 }: { size?: number }) {
  return (
    <span className="jsb-brand-mark" aria-hidden="true" style={{ width: size, height: size }}>
      <svg viewBox="0 0 48 48" width={size} height={size} fill="none">
        <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="#121216" stroke="url(#jsbGoldStroke)" strokeWidth="1.5" />
        <path d="M8 24H14M6 28.5H12.5M10 33H15" stroke="#E5B84B" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
        <circle cx="18.5" cy="31.5" r="4.5" stroke="#E5B84B" strokeWidth="2.1" />
        <circle cx="35.5" cy="31.5" r="4.5" stroke="#E5B84B" strokeWidth="2.1" />
        <path d="M18.5 31.5L23.5 24.5H30.5L35.5 31.5" stroke="#E5B84B" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M23.5 24.5L27 19.5H32.5L35.5 23.5" stroke="#F4D37A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="29.5" cy="15.2" r="2.6" fill="#E5B84B" />
        <defs>
          <linearGradient id="jsbGoldStroke" x1="2" y1="2" x2="46" y2="46" gradientUnits="userSpaceOnUse">
            <stop stopColor="#F4D37A" stopOpacity="0.7" />
            <stop offset="1" stopColor="#8F6A1E" stopOpacity="0.35" />
          </linearGradient>
        </defs>
      </svg>
    </span>
  );
}

export function Brand() {
  useLocale();
  return (
    <Link className="jsb-brand" to="/" aria-label={message('site.js.boy.inicio')}>
      <BrandMotoMark size={38} />
      <span className="jsb-brand-wordmark">
        <strong>JS BOY</strong>
        <small>{message('site.entregas')}</small>
      </span>
    </Link>
  );
}

export function PublicHeader({ whatsappHref }: { whatsappHref?: string }) {
  const locale = useLocale();
  const { pathname, key, hash } = useLocation();
  const navigationType = useNavigationType();
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const normalizedPath = normalizePath(pathname);
  const isLoginPage = normalizedPath === '/login';

  useLayoutEffect(() => {
    if (navigationType === 'POP' || hash) return;
    document.getElementById('conteudo-principal')?.focus({ preventScroll: true });
    if (window.scrollY || window.scrollX) window.scrollTo(0, 0);
  }, [key, hash, navigationType]);

  useEffect(() => {
    setMenuOpen(false);
  }, [key]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const breakpoint = window.matchMedia('(max-width: 980px)');
    function syncMenu() {
      if (!breakpoint.matches) setMenuOpen(false);
    }
    syncMenu();
    breakpoint.addEventListener('change', syncMenu);
    return () => breakpoint.removeEventListener('change', syncMenu);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    drawerRef.current?.querySelector('a')?.focus();
    function closeOutside(event: PointerEvent) {
      if (
        event.target instanceof Node
        && !drawerRef.current?.contains(event.target)
        && !menuButton.current?.contains(event.target)
      ) {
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
    if (titles[normalizedPath]) document.title = `${message(titles[normalizedPath])} | JS Boy`;
  }, [normalizedPath, locale]);

  const navItems = getNavItems();

  return (
    <header className="jsb-header">
      <div className="jsb-container jsb-header-inner">
        <Brand />

        {!menuOpen && (
          <>
            <nav className="jsb-nav" aria-label={message('site.navegacao.do.site')}>
              {navItems.map(([to, label]) => (
                <NavLink
                  className={({ isActive }: { isActive: boolean }) => (isActive ? 'jsb-nav-link active' : 'jsb-nav-link')}
                  end={to === '/'}
                  to={to}
                  key={to}
                >
                  {label}
                </NavLink>
              ))}
            </nav>

            <div className="jsb-header-actions">
              <AppearancePreferences />
              {!isLoginPage && (
                <Link className="jsb-header-login" to="/login">{message('site.entrar')}</Link>
              )}
              <Link className="jsb-btn jsb-btn-brass jsb-btn-compact" to="/cadastro">
                {message('site.v2.nav.criar.conta')}
              </Link>
            </div>
          </>
        )}

        <div className="publicMobileControls">
          {whatsappHref && (
            <a
              className="jsb-header-whatsapp"
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              aria-label={message('site.falar.com.a.js.boy.pelo.whatsapp')}
            >
              <MessageCircle size={18} aria-hidden="true" />
            </a>
          )}
          <button
            ref={menuButton}
            className="jsb-mobile-menu-btn"
            type="button"
            aria-label={menuOpen ? message('site.fechar.menu') : message('site.abrir.menu')}
            aria-controls="site-navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}
            <span>{menuOpen ? message('site.v2.nav.fechar') : message('site.v2.nav.menu')}</span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div ref={drawerRef} className="jsb-mobile-drawer is-open" id="site-navigation">
          <nav className="jsb-mobile-drawer-links" aria-label={message('site.navegacao.do.site')}>
            {navItems.map(([to, label]) => (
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
          <div className="jsb-mobile-drawer-actions">
            <Link
              className="jsb-btn jsb-btn-brass jsb-btn-compact"
              to="/cadastro"
              onClick={() => setMenuOpen(false)}
            >
              {message('site.v2.nav.criar.conta')}
            </Link>
            {!isLoginPage && (
              <Link
                className="jsb-btn jsb-btn-outline-dark jsb-btn-compact"
                to="/login"
                onClick={() => setMenuOpen(false)}
              >
                {message('site.entrar')}
              </Link>
            )}
          </div>
          <div className="jsb-mobile-drawer-prefs">
            <AppearancePreferences />
          </div>
        </div>
      )}
    </header>
  );
}

export function SiteFooter({ topLink = false }: { topLink?: boolean }) {
  useLocale();
  const { pathname } = useLocation();
  const isHome = normalizePath(pathname) === '/';
  const contacts = configuredContacts();

  return (
    <footer className={isHome ? 'jsb-closing jsb-footer-home' : 'jsb-closing jsb-footer-compact'}>
      <div className="jsb-container">
        {!isHome && (
          <div className="jsb-footer-subrow">
            <Brand />
            {contacts.length > 0 && (
              <div className="jsb-footer-contacts">
                {contacts.map((contact) => (
                  <a
                    key={contact.label}
                    href={contact.href}
                    target={contact.href?.startsWith('https://') ? '_blank' : undefined}
                    rel="noreferrer"
                    className={contact.label === 'Telefone' || contact.label === 'WhatsApp' ? 'jsb-tabular' : undefined}
                  >
                    {contactIcon(contact)}
                    <span>{contact.value}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="jsb-footer-bottom">
          <div className="jsb-footer-note">
            <strong>JS Boy {message('site.entregas')}</strong> / {message('site.v2.rodape.nota')}
          </div>
          <nav className="jsb-footer-links" aria-label={message('site.navegacao')}>
            <Link to="/servicos">{message('site.v2.nav.servicos')}</Link>
            <Link to="/como-funciona">{message('site.v2.nav.fluxo')}</Link>
            <Link to="/para-empresas">{message('site.v2.nav.portal')}</Link>
            <Link to="/contato">{message('site.v2.nav.contato')}</Link>
            <Link to="/cadastro">{message('site.v2.nav.criar.conta')}</Link>
            <Link to="/login">{message('site.entrar.no.sistema')}</Link>
            <Link to="/politica-de-privacidade">{message('site.politica.de.privacidade')}</Link>
          </nav>
        </div>

        {topLink && (
          <a className="jsb-footer-top" href="#top">{message('site.voltar.ao.topo')}</a>
        )}
      </div>
    </footer>
  );
}

export function PublicLayout() {
  const locale = useLocale();
  const whatsapp = businessConfig.whatsapp;
  const { pathname } = useLocation();
  const contactDraft = useRef<ContactFormData | null>(null);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const path = normalizePath(pathname);
    if (path !== '/contato' && path !== '/politica-de-privacidade') contactDraft.current = null;
  }, [pathname]);

  useEffect(() => {
    const pages: Record<string, [string, string]> = {
      '/': [message('site.js.boy.entregas.empresariais'), message('site.gestao.de.entregas.empresariais.com.acompanhamento.pix.direto.e.cont')],
      '/servicos': [message('site.servicos.de.entrega.js.boy'), message('site.conheca.os.servicos.de.coleta.entrega.e.acompanhamento.operacional.d')],
      '/como-funciona': [message('site.como.funciona.js.boy'), message('site.entenda.como.contratar.e.acompanhar.entregas.com.a.js.boy')],
      '/para-empresas': [message('site.solucoes.para.clientes.js.boy'), message('site.operacao.de.entregas.para.pessoas.e.empresas.com.acesso.protegido')],
      '/contato': [message('site.contato.js.boy'), message('site.fale.com.a.js.boy.e.solicite.uma.avaliacao.da.sua.necessidade.de.ent')],
      '/politica-de-privacidade': [message('site.politica.de.privacidade.js.boy'), message('site.saiba.como.a.js.boy.trata.e.protege.dados.pessoais')],
    };
    const page = pages[normalizePath(pathname)];
    const [title, description] = page || [`${message('site.pagina.nao.encontrada')} | JS Boy`, message('site.pagina.nao.encontrada.descricao')];
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (page) {
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = `${window.location.origin}${pathname}`;
    } else {
      canonical?.remove();
    }
  }, [pathname, locale]);

  useEffect(() => {
    const update = () => setShowTop(window.scrollY > 480);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <div id="top" className="sitePage jsb-page">
      <a className="skipLink" href="#conteudo-principal">{message('site.pular.para.o.conteudo')}</a>
      <PublicHeader whatsappHref={whatsapp?.href} />
      <main id="conteudo-principal" tabIndex={-1}><Outlet context={contactDraft} /></main>
      <SiteFooter topLink />
      {whatsapp?.href && pathname !== '/contato' ? (
        <a
          className="floatingAction floatingWhatsapp"
          href={whatsapp.href}
          target="_blank"
          rel="noreferrer"
          aria-label={message('site.falar.com.a.js.boy.pelo.whatsapp')}
        >
          <MessageCircle size={22} aria-hidden="true" />
        </a>
      ) : null}
      {showTop ? (
        <button
          className="floatingAction floatingTop"
          type="button"
          aria-label={message('site.voltar.ao.topo')}
          onClick={() => {
            const reduced = typeof window.matchMedia === 'function'
              && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
          }}
        >
          ↑
        </button>
      ) : null}
    </div>
  );
}

export function NotFoundPage() {
  useLocale();
  return (
    <section className="jsb-section-paper">
      <div className="jsb-container">
        <h1 className="jsb-h2">{message('site.pagina.nao.encontrada')}</h1>
        <p className="jsb-body" style={{ marginBottom: 24 }}>{message('site.pagina.nao.encontrada.descricao')}</p>
        <Link className="jsb-btn jsb-btn-ink" to="/">{message('site.pagina.nao.encontrada.voltar')}</Link>
      </div>
    </section>
  );
}

function PortalLedgerPreview() {
  return (
    <div className="jsb-ledger-sheet" aria-label={message('site.v2.ledger.portal.aria')}>
      <div className="jsb-ledger-head">
        <span className="jsb-ledger-title">{message('site.v2.ledger.portal.titulo')}</span>
        <span className="jsb-ledger-meta">{message('site.v2.hero.cidade')}</span>
      </div>
      <div>
        <div className="jsb-ledger-row">
          <span className="jsb-ledger-code">JS-418</span>
          <div>
            <div className="jsb-ledger-route">{message('site.v2.ledger.portal.row1.rota')}</div>
            <div className="jsb-ledger-sub">{message('site.v2.ledger.portal.row1.sub')}</div>
          </div>
          <span className="jsb-ledger-status jsb-ledger-status-active">{message('site.v2.ledger.portal.row1.status')}</span>
        </div>
        <div className="jsb-ledger-row">
          <span className="jsb-ledger-code">JS-412</span>
          <div>
            <div className="jsb-ledger-route">{message('site.v2.ledger.portal.row2.rota')}</div>
            <div className="jsb-ledger-sub">{message('site.v2.ledger.portal.row2.sub')}</div>
          </div>
          <span className="jsb-ledger-status">{message('site.v2.ledger.portal.row2.status')}</span>
        </div>
        <div className="jsb-ledger-row">
          <span className="jsb-ledger-code">JS-409</span>
          <div>
            <div className="jsb-ledger-route">{message('site.v2.ledger.portal.row3.rota')}</div>
            <div className="jsb-ledger-sub">{message('site.v2.ledger.portal.row3.sub')}</div>
          </div>
          <span className="jsb-ledger-status">{message('site.v2.ledger.portal.row3.status')}</span>
        </div>
      </div>
      <div className="jsb-ledger-foot">
        <span>{message('site.v2.ledger.portal.rodape')}</span>
        <span className="jsb-mono">/login</span>
      </div>
    </div>
  );
}

export function LandingPage() {
  const locale = useLocale();
  const [activeFlowIndex, setActiveFlowIndex] = useState(0);
  const [portalMode, setPortalMode] = useState<'portal' | 'avulso'>('portal');
  const [inkBar, setInkBar] = useState({ left: 0, width: 0 });
  const portalTabRef = useRef<HTMLButtonElement>(null);
  const avulsoTabRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const syncBar = () => {
      const target = portalMode === 'portal' ? portalTabRef.current : avulsoTabRef.current;
      if (!target) return;
      setInkBar({ left: target.offsetLeft, width: target.offsetWidth });
    };
    syncBar();
    window.addEventListener('resize', syncBar);
    return () => window.removeEventListener('resize', syncBar);
  }, [portalMode, locale]);

  function handlePortalTabKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const nextMode = portalMode === 'portal' ? 'avulso' : 'portal';
    setPortalMode(nextMode);
    const nextButton = nextMode === 'portal' ? portalTabRef.current : avulsoTabRef.current;
    nextButton?.focus();
  }

  const phoneDisplay = directPhoneDisplay();
  const phoneLink = directPhoneHref();

  return (
    <>
      <section className="jsb-hero">
        <div className="jsb-container jsb-hero-grid">
          <div className="jsb-hero-copy">
            <p className="jsb-hero-badge">
              <span className="jsb-hero-badge-dot" aria-hidden="true" />
              {message('site.v2.hero.cidade')}
            </p>
            <h1 className="jsb-h1">{message('site.v2.hero.titulo')}</h1>
            <p className="jsb-lead">{message('site.v2.hero.descricao')}</p>

            <div className="jsb-btn-row">
              <Link to="/cadastro" className="jsb-btn jsb-btn-brass">
                <span>{message('site.v2.hero.cta.primario')}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link to="/contato" className="jsb-btn jsb-btn-outline-dark">
                {message('site.v2.hero.cta.secundario')}
              </Link>
            </div>

            <div className="jsb-hero-facts">
              <div className="jsb-fact-item">
                <span className="jsb-fact-label">{message('site.v2.hero.fato1.label')}</span>
                <span className="jsb-fact-val">{message('site.v2.hero.fato1.valor')}</span>
              </div>
              <div className="jsb-fact-item">
                <span className="jsb-fact-label">{message('site.v2.hero.fato2.label')}</span>
                <span className="jsb-fact-val">{message('site.v2.hero.fato2.valor')}</span>
              </div>
              <div className="jsb-fact-item">
                <span className="jsb-fact-label">{message('site.v2.hero.fato3.label')}</span>
                <span className="jsb-fact-val">{message('site.v2.hero.fato3.valor')}</span>
              </div>
            </div>
          </div>

          <InteractiveRouteHero />
        </div>
      </section>

      <div className="jsb-ticker">
        <div className="jsb-container jsb-ticker-inner">
          <div className="jsb-ticker-item">
            <span className="jsb-ticker-k">{message('site.v2.faixa1.label')}</span>
            <span className="jsb-ticker-v">{message('site.v2.faixa1.valor')}</span>
          </div>
          <div className="jsb-ticker-item">
            <span className="jsb-ticker-k">{message('site.v2.faixa2.label')}</span>
            <span className="jsb-ticker-v">{message('site.v2.faixa2.valor')}</span>
          </div>
          <div className="jsb-ticker-item">
            <span className="jsb-ticker-k">{message('site.v2.faixa3.label')}</span>
            <span className="jsb-ticker-v jsb-tabular">
              {phoneDisplay
                ? `${message('site.v2.faixa3.valor')} ${phoneDisplay}`
                : message('site.v2.faixa3.valor')}
            </span>
          </div>
        </div>
      </div>

      <section className="jsb-section-paper" id="servicos" aria-labelledby="servicos-title">
        <div className="jsb-container">
          <div className="jsb-section-head">
            <div>
              <p className="jsb-eyebrow">{message('site.v2.servicos.eyebrow')}</p>
              <h2 className="jsb-h2" id="servicos-title">{message('site.v2.servicos.titulo')}</h2>
            </div>
            <p className="jsb-body">{message('site.v2.servicos.descricao')}</p>
          </div>

          <div className="jsb-bento-grid">
            {SERVICE_INDICES.map((index) => (
              <article className={index === 1 ? 'jsb-bento-card is-featured' : 'jsb-bento-card'} key={index}>
                <div className="jsb-bento-card-top">
                  <span className="jsb-icon-chip">{serviceIcon(index)}</span>
                  <span className="jsb-row-tag">{message(`site.v2.servicos.item${index}.tag`)}</span>
                </div>
                <h3 className="jsb-h3">{message(`site.v2.servicos.item${index}.titulo`)}</h3>
                <p className="jsb-body">{message(`site.v2.servicos.item${index}.texto`)}</p>
                <div className="jsb-row-footnote">{message(`site.v2.servicos.item${index}.nota`)}</div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="jsb-section-white" id="fluxo" aria-labelledby="fluxo-title">
        <div className="jsb-container">
          <div className="jsb-flow-header">
            <div>
              <p className="jsb-eyebrow">{message('site.v2.fluxo.eyebrow')}</p>
              <h2 className="jsb-h2" id="fluxo-title">{message('site.v2.fluxo.titulo')}</h2>
            </div>
            <p className="jsb-body">{message('site.v2.fluxo.descricao')}</p>
          </div>

          <div className="jsb-flow-rail-wrap">
            <div
              className="jsb-flow-rail-indicator"
              aria-hidden="true"
              style={{ transform: `translateX(${activeFlowIndex * 100}%)` }}
            />
            <div className="jsb-flow-columns">
              {FLOW_INDICES.map((index) => (
                <button
                  key={index}
                  type="button"
                  className={activeFlowIndex === index ? 'jsb-flow-col is-focused' : 'jsb-flow-col'}
                  aria-pressed={activeFlowIndex === index}
                  onClick={() => setActiveFlowIndex(index)}
                  onMouseEnter={() => setActiveFlowIndex(index)}
                  onFocus={() => setActiveFlowIndex(index)}
                >
                  <div className="jsb-flow-step-head">
                    <span className="jsb-flow-num" aria-hidden="true">{`0${index + 1}`}</span>
                    <span className="jsb-flow-k">{message(`site.v2.fluxo.etapa${index + 1}.tag`)}</span>
                  </div>
                  <h3 className="jsb-flow-title">{message(`site.v2.fluxo.etapa${index + 1}.titulo`)}</h3>
                  <p className="jsb-flow-text">{message(`site.v2.fluxo.etapa${index + 1}.texto`)}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="jsb-section-paper" id="portal" aria-labelledby="portal-title">
        <div className="jsb-container jsb-portal-split">
          <div>
            <p className="jsb-eyebrow">{message('site.v2.portal.eyebrow')}</p>
            <h2 className="jsb-h2" id="portal-title">{message('site.v2.portal.titulo')}</h2>

            <div
              className="jsb-underline-tabs"
              role="tablist"
              aria-label={message('site.v2.portal.tablist.aria')}
            >
              <button
                ref={portalTabRef}
                id="tab-portal"
                type="button"
                className="jsb-u-tab"
                role="tab"
                aria-selected={portalMode === 'portal'}
                aria-controls="panel-portal"
                onClick={() => setPortalMode('portal')}
                onKeyDown={handlePortalTabKeyDown}
              >
                {message('site.v2.portal.aba.portal')}
              </button>
              <button
                ref={avulsoTabRef}
                id="tab-avulso"
                type="button"
                className="jsb-u-tab"
                role="tab"
                aria-selected={portalMode === 'avulso'}
                aria-controls="panel-avulso"
                onClick={() => setPortalMode('avulso')}
                onKeyDown={handlePortalTabKeyDown}
              >
                {message('site.v2.portal.aba.avulso')}
              </button>
              <span
                className="jsb-underline-ink-bar"
                aria-hidden="true"
                style={{
                  width: 1,
                  transform: `translateX(${inkBar.left}px) scaleX(${inkBar.width})`,
                }}
              />
            </div>

            <div
              id="panel-portal"
              role="tabpanel"
              aria-labelledby="tab-portal"
              hidden={portalMode !== 'portal'}
              className={portalMode === 'portal' ? 'jsb-mode-pane is-active' : 'jsb-mode-pane'}
            >
              <p className="jsb-body">{message('site.v2.portal.conta.descricao')}</p>
              <ul className="jsb-spec-list">
                {SPEC_INDICES.map((index) => (
                  <li key={index}>
                    <span className="jsb-spec-k">{message(`site.v2.portal.conta.spec${index}.k`)}</span>
                    <span className="jsb-spec-v">{message(`site.v2.portal.conta.spec${index}.v`)}</span>
                  </li>
                ))}
              </ul>
              <div className="jsb-btn-row">
                <Link to="/cadastro" className="jsb-btn jsb-btn-ink">
                  {message('site.v2.portal.conta.cta1')}
                </Link>
                <Link to="/login" className="jsb-btn jsb-btn-outline-light">
                  {message('site.v2.portal.conta.cta2')}
                </Link>
              </div>
            </div>

            <div
              id="panel-avulso"
              role="tabpanel"
              aria-labelledby="tab-avulso"
              hidden={portalMode !== 'avulso'}
              className={portalMode === 'avulso' ? 'jsb-mode-pane is-active' : 'jsb-mode-pane'}
            >
              <p className="jsb-body">{message('site.v2.portal.avulso.descricao')}</p>
              <ul className="jsb-spec-list">
                {SPEC_INDICES.map((index) => (
                  <li key={index}>
                    <span className="jsb-spec-k">{message(`site.v2.portal.avulso.spec${index}.k`)}</span>
                    <span className="jsb-spec-v">{message(`site.v2.portal.avulso.spec${index}.v`)}</span>
                  </li>
                ))}
              </ul>
              <div className="jsb-btn-row">
                <Link to="/contato" className="jsb-btn jsb-btn-ink">
                  {message('site.v2.portal.avulso.cta1')}
                </Link>
                {businessConfig.whatsapp?.href && (
                  <a
                    href={businessConfig.whatsapp.href}
                    className="jsb-btn jsb-btn-outline-light"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {message('site.v2.portal.avulso.cta2')}
                  </a>
                )}
              </div>
            </div>
          </div>

          <div>
            <div
              hidden={portalMode !== 'portal'}
              className={portalMode === 'portal' ? 'jsb-mode-pane is-active' : 'jsb-mode-pane'}
            >
              <PortalLedgerPreview />
            </div>

            <div
              hidden={portalMode !== 'avulso'}
              className={portalMode === 'avulso' ? 'jsb-mode-pane is-active' : 'jsb-mode-pane'}
            >
              <div className="jsb-ledger-sheet" aria-label={message('site.v2.ledger.avulso.aria')}>
                <div className="jsb-ledger-head">
                  <span className="jsb-ledger-title">{message('site.v2.ledger.avulso.titulo')}</span>
                  <span className="jsb-ledger-meta jsb-mono">/contato</span>
                </div>
                <div className="jsb-quote-grid">
                  <div className="jsb-quote-cell">
                    <span className="jsb-quote-k">{message('site.v2.ledger.avulso.coleta.k')}</span>
                    <span className="jsb-quote-v">{message('site.v2.ledger.avulso.coleta.v')}</span>
                  </div>
                  <div className="jsb-quote-cell">
                    <span className="jsb-quote-k">{message('site.v2.ledger.avulso.paradas.k')}</span>
                    <span className="jsb-quote-v">{message('site.v2.ledger.avulso.paradas.v')}</span>
                  </div>
                  <div className="jsb-quote-cell">
                    <span className="jsb-quote-k">{message('site.v2.ledger.avulso.acerto.k')}</span>
                    <span className="jsb-quote-v">{message('site.v2.ledger.avulso.acerto.v')}</span>
                  </div>
                  <div className="jsb-quote-cell">
                    <span className="jsb-quote-k">{message('site.v2.ledger.avulso.baixa.k')}</span>
                    <span className="jsb-quote-v">{message('site.v2.ledger.avulso.baixa.v')}</span>
                  </div>
                  <div className="jsb-quote-cell jsb-quote-cell-wide">
                    <span className="jsb-quote-k">{message('site.v2.ledger.avulso.link.k')}</span>
                    <span className="jsb-quote-v jsb-mono">jsboy.com.br/rastreio/JS-421</span>
                  </div>
                </div>
                <div className="jsb-ledger-foot">
                  <span>{message('site.v2.ledger.avulso.rodape')}</span>
                  {phoneDisplay && <span className="jsb-tabular">{phoneDisplay}</span>}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="jsb-closing jsb-closing-home" aria-labelledby="fechamento-title">
        <div className="jsb-container">
          <div className="jsb-closing-grid">
            <div>
              <div className="jsb-closing-brand-row">
                <img
                  className="jsb-seal-large"
                  src="/assets/js-boy-logo-oficial-2026.jpg"
                  alt=""
                  aria-hidden="true"
                  width={96}
                  height={96}
                />
                <div>
                  <p className="jsb-eyebrow jsb-eyebrow-dark" style={{ marginBottom: 6 }}>
                    {message('site.v2.fechamento.eyebrow')}
                  </p>
                  <h2 className="jsb-h2" id="fechamento-title">{message('site.v2.fechamento.titulo')}</h2>
                </div>
              </div>
              <p className="jsb-closing-copy">{message('site.v2.fechamento.descricao')}</p>
            </div>

            <div>
              <div className="jsb-btn-row">
                <Link to="/cadastro" className="jsb-btn jsb-btn-brass">
                  {message('site.v2.fechamento.cta.primario')}
                </Link>
                <Link to="/contato" className="jsb-btn jsb-btn-outline-dark">
                  {message('site.v2.fechamento.cta.secundario')}
                </Link>
              </div>

              <div className="jsb-contact-directory">
                {phoneDisplay && phoneLink && (
                  <div className="jsb-contact-line">
                    <span className="jsb-contact-k">{message('site.v2.contato.telefone')}</span>
                    <a
                      className="jsb-contact-v jsb-tabular"
                      href={phoneLink}
                      target={phoneLink.startsWith('https://') ? '_blank' : undefined}
                      rel="noreferrer"
                    >
                      {phoneDisplay}
                    </a>
                  </div>
                )}
                {businessConfig.email?.href && (
                  <div className="jsb-contact-line">
                    <span className="jsb-contact-k">{message('site.v2.contato.email')}</span>
                    <a className="jsb-contact-v" href={businessConfig.email.href}>
                      {businessConfig.email.value}
                    </a>
                  </div>
                )}
                {businessConfig.instagram?.href && (
                  <div className="jsb-contact-line">
                    <span className="jsb-contact-k">{message('site.v2.contato.instagram')}</span>
                    <a
                      className="jsb-contact-v"
                      href={businessConfig.instagram.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {businessConfig.instagram.value}
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function ServicesPage() {
  useLocale();
  return (
    <>
      <section className="jsb-subpage-hero">
        <div className="jsb-container">
          <p className="jsb-hero-badge">
            <span className="jsb-hero-badge-dot" aria-hidden="true" />
            {message('site.v2.servicos.eyebrow')}
          </p>
          <h1 className="jsb-h1">{message('site.servicos')}</h1>
          <p className="jsb-lead">{message('site.v2.servicos.descricao')}</p>
          <div className="jsb-btn-row">
            <Link className="jsb-btn jsb-btn-brass" to="/cadastro">
              <span>{message('site.v2.hero.cta.primario')}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link className="jsb-btn jsb-btn-outline-dark" to="/contato">{message('site.publico.orcamento')}</Link>
          </div>
        </div>
      </section>

      <section className="jsb-section-paper" aria-labelledby="servicos-lista-titulo">
        <div className="jsb-container">
          <div className="jsb-section-head">
            <div>
              <p className="jsb-eyebrow">{message('site.v2.hero.cidade')}</p>
              <h2 className="jsb-h2" id="servicos-lista-titulo">{message('site.v2.servicos.titulo')}</h2>
            </div>
            <p className="jsb-body">{message('site.publico.servicos.descricao')}</p>
          </div>

          <ul className="jsb-bento-grid" role="list">
            {SERVICE_INDICES.map((index) => (
              <li className={index === 1 ? 'jsb-bento-card is-featured' : 'jsb-bento-card'} key={index}>
                <div className="jsb-bento-card-top">
                  <span className="jsb-icon-chip">{serviceIcon(index)}</span>
                  <span className="jsb-row-tag">{message(`site.v2.servicos.item${index}.tag`)}</span>
                </div>
                <h3 className="jsb-h3">{message(`site.v2.servicos.item${index}.titulo`)}</h3>
                <p className="jsb-body">{message(`site.v2.servicos.item${index}.texto`)}</p>
                <div className="jsb-row-footnote">{message(`site.v2.servicos.item${index}.nota`)}</div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="jsb-section-white">
        <div className="jsb-container">
          <div className="jsb-cta-banner">
            <div>
              <p className="jsb-eyebrow">{message('site.v2.portal.eyebrow')}</p>
              <h2 className="jsb-h2">{message('site.v2.portal.titulo')}</h2>
              <p className="jsb-body">{message('site.v2.portal.avulso.descricao')}</p>
            </div>
            <div className="jsb-btn-row">
              <Link className="jsb-btn jsb-btn-brass" to="/como-funciona">{message('site.v2.nav.fluxo')}</Link>
              <Link className="jsb-btn jsb-btn-outline-dark" to="/para-empresas">{message('site.publico.cliente.conhecer.portal')}</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function HowItWorksPage() {
  useLocale();
  const [activeFlowIndex, setActiveFlowIndex] = useState(0);

  return (
    <>
      <section className="jsb-subpage-hero">
        <div className="jsb-container">
          <p className="jsb-hero-badge">
            <span className="jsb-hero-badge-dot" aria-hidden="true" />
            {message('site.v2.fluxo.eyebrow')}
          </p>
          <h1 className="jsb-h1">{message('site.como.funciona')}</h1>
          <p className="jsb-lead">{message('site.publico.como.descricao')}</p>
          <div className="jsb-btn-row">
            <Link className="jsb-btn jsb-btn-brass" to="/contato">
              <span>{message('site.publico.orcamento')}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link className="jsb-btn jsb-btn-outline-dark" to="/para-empresas">
              {message('site.publico.cliente.conhecer.portal')}
            </Link>
          </div>
        </div>
      </section>

      <section className="jsb-section-paper" aria-labelledby="como-funciona-etapas">
        <div className="jsb-container">
          <div className="jsb-flow-header">
            <div>
              <p className="jsb-eyebrow">{message('site.v2.hero.cidade')}</p>
              <h2 className="jsb-h2" id="como-funciona-etapas">{message('site.v2.fluxo.titulo')}</h2>
            </div>
            <p className="jsb-body">{message('site.publico.passo.acompanhar')}</p>
          </div>

          <div className="jsb-flow-rail-wrap">
            <div
              className="jsb-flow-rail-indicator"
              aria-hidden="true"
              style={{ transform: `translateX(${activeFlowIndex * 100}%)` }}
            />
            <ol className="jsb-flow-columns" role="list">
              {FLOW_INDICES.map((index) => (
                <li key={index}>
                  <button
                    type="button"
                    className={activeFlowIndex === index ? 'jsb-flow-col is-focused' : 'jsb-flow-col'}
                    aria-pressed={activeFlowIndex === index}
                    onClick={() => setActiveFlowIndex(index)}
                    onMouseEnter={() => setActiveFlowIndex(index)}
                    onFocus={() => setActiveFlowIndex(index)}
                  >
                    <div className="jsb-flow-step-head">
                      <span className="jsb-flow-num" aria-hidden="true">{`0${index + 1}`}</span>
                      <span className="jsb-flow-k">{message(`site.v2.fluxo.etapa${index + 1}.tag`)}</span>
                    </div>
                    <h3 className="jsb-flow-title">{message(`site.v2.fluxo.etapa${index + 1}.titulo`)}</h3>
                    <p className="jsb-flow-text">{message(`site.v2.fluxo.etapa${index + 1}.texto`)}</p>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          <div className="jsb-cta-banner jsb-cta-banner-spaced">
            <p className="jsb-body">{message('site.v2.portal.avulso.descricao')}</p>
            <Link className="jsb-btn jsb-btn-brass" to="/cadastro">
              <span>{message('site.v2.hero.cta.primario')}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

export function CompaniesPage() {
  useLocale();

  const portalPillars = [
    {
      tag: message('site.v2.portal.conta.spec1.k'),
      title: message('site.v2.servicos.item1.titulo'),
      text: message('site.v2.portal.conta.spec1.v'),
      icon: <MapPin size={18} aria-hidden="true" />,
    },
    {
      tag: message('site.v2.servicos.item2.tag'),
      title: message('site.v2.servicos.item2.titulo'),
      text: message('site.v2.servicos.item2.texto'),
      icon: <Navigation size={18} aria-hidden="true" />,
    },
    {
      tag: message('site.v2.portal.conta.spec2.k'),
      title: message('site.v2.servicos.item3.titulo'),
      text: message('site.v2.portal.conta.spec2.v'),
      icon: <Wallet size={18} aria-hidden="true" />,
    },
    {
      tag: message('site.v2.portal.conta.spec3.k'),
      title: message('site.v2.fluxo.etapa3.titulo'),
      text: message('site.v2.portal.conta.spec3.v'),
      icon: <ShieldCheck size={18} aria-hidden="true" />,
    },
  ];

  return (
    <>
      <section className="jsb-subpage-hero">
        <div className="jsb-container">
          <p className="jsb-hero-badge">
            <span className="jsb-hero-badge-dot" aria-hidden="true" />
            {message('site.v2.nav.portal')}
          </p>
          <h1 className="jsb-h1">{message('site.publico.cliente.titulo')}</h1>
          <p className="jsb-lead">{message('site.v2.portal.conta.descricao')}</p>
          <div className="jsb-btn-row">
            <Link to="/cadastro" className="jsb-btn jsb-btn-brass">
              <span>{message('site.publico.criar.conta')}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/login" className="jsb-btn jsb-btn-outline-dark">
              {message('site.publico.cliente.entrar.portal')}
            </Link>
          </div>
        </div>
      </section>

      <section className="jsb-section-paper" aria-labelledby="portal-pilares-titulo">
        <div className="jsb-container">
          <div className="jsb-flow-header">
            <div>
              <p className="jsb-eyebrow">{message('site.v2.portal.eyebrow')}</p>
              <h2 className="jsb-h2" id="portal-pilares-titulo">{message('site.v2.portal.titulo')}</h2>
            </div>
            <p className="jsb-body">{message('site.publico.cliente.descricao')}</p>
          </div>

          <ul className="jsb-pillar-grid" role="list">
            {portalPillars.map((pillar) => (
              <li className="jsb-pillar-item" key={pillar.tag}>
                <div className="jsb-bento-card-top">
                  <span className="jsb-icon-chip">{pillar.icon}</span>
                  <span className="jsb-row-tag">{pillar.tag}</span>
                </div>
                <h3 className="jsb-h3">{pillar.title}</h3>
                <p className="jsb-body">{pillar.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="jsb-section-white">
        <div className="jsb-container jsb-portal-split">
          <div>
            <p className="jsb-eyebrow">{message('site.v2.hero.fato2.label')}</p>
            <h2 className="jsb-h2">{message('site.v2.ledger.portal.titulo')}</h2>
            <p className="jsb-body" style={{ marginBottom: 24 }}>{message('site.v2.ledger.portal.rodape')}</p>
            <div className="jsb-btn-row">
              <Link to="/cadastro" className="jsb-btn jsb-btn-brass">
                <span>{message('site.v2.portal.conta.cta1')}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link to="/contato" className="jsb-btn jsb-btn-outline-dark">{message('site.v2.portal.avulso.cta1')}</Link>
            </div>
          </div>
          <PortalLedgerPreview />
        </div>
      </section>
    </>
  );
}

export function ContactPage() {
  useLocale();
  const contacts = configuredContacts();
  const draft = useOutletContext<ContactDraft | undefined>();

  return (
    <section className="jsb-contact-page">
      <div className="jsb-container jsb-contact-layout">
        <div className="jsb-contact-intro">
          <p className="jsb-hero-badge">
            <span className="jsb-hero-badge-dot" aria-hidden="true" />
            {message('site.v2.faixa3.label')}
          </p>
          <h1 className="jsb-h1">{message('site.publico.contato.titulo')}</h1>
          <p className="jsb-lead">{message('site.publico.contato.introducao')}</p>
        </div>

        <div className="jsb-contact-form-panel">
          <ContactForm draft={draft} />
        </div>

        <div className="jsb-contact-channels">
          {contacts.map((contact) => (
            <article className="jsb-contact-card" key={contact.label}>
              <span className="jsb-icon-chip">{contactIcon(contact)}</span>
              <div className="jsb-contact-card-body">
                <span>{contact.label.toUpperCase()}</span>
                <strong>
                  <a href={contact.href} target={contact.href?.startsWith('https://') ? '_blank' : undefined} rel="noreferrer">
                    {contact.value}
                  </a>
                </strong>
              </div>
            </article>
          ))}
          {businessConfig.city ? (
            <article className="jsb-contact-card">
              <span className="jsb-icon-chip"><MapPin size={18} aria-hidden="true" /></span>
              <div className="jsb-contact-card-body">
                <span>{message('landing.cidade')}</span>
                <strong>{businessConfig.city}</strong>
              </div>
            </article>
          ) : null}
          {businessConfig.hours ? (
            <article className="jsb-contact-card">
              <span className="jsb-icon-chip"><Clock3 size={18} aria-hidden="true" /></span>
              <div className="jsb-contact-card-body">
                <span>{message('site.horario')}</span>
                <strong>{businessConfig.hours}</strong>
              </div>
            </article>
          ) : null}
          {contacts.length === 0 && !businessConfig.city && !businessConfig.hours ? (
            <p className="jsb-contact-fallback">{message('site.o.formulario.ao.lado.e.o.canal.de.contato.disponivel')}</p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
