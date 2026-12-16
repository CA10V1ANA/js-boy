import { message, useLocale } from '../i18n';
import { AppearancePreferences } from '../components/AppearancePreferences';
import { InteractiveRouteHero } from '../components/InteractiveRouteHero';
import { SwapArrow } from '../components/MotionPrimitives';
import { MotoDirectIcon } from '../components/MotoIcons';
import {
  ArrowUp,
  Clock3,
  Instagram,
  Mail,
  ArrowUpRight, ArrowRight, ArrowDown, Plus, Package,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { Link, Outlet, useLocation, useNavigationType, useOutletContext } from 'react-router-dom';
import { ContactForm } from '../components/ContactForm';
import type { ContactDraft, ContactFormData } from '../components/ContactForm';
import { businessConfig, BusinessContact } from '../config/business';

const getNavItems = () => ([
  ['/', message('site.inicio')],
  ['/#fluxo', message('site.como.funciona')],
  ['/#servicos', message('site.v2.nav.servicos')],
  ['/#portal', message('site.v2.nav.portal')],
  ['/#duvidas', message('site.home.faq')],
  ['/#contato', message('site.v2.nav.contato')],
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

export function AmbientVideo({
  src,
  poster,
  className,
  loop = true,
  videoRef: externalRef,
  onEnded,
}: {
  src: string;
  poster?: string;
  className?: string;
  loop?: boolean;
  videoRef?: RefObject<HTMLVideoElement>;
  onEnded?: () => void;
}) {
  const internalRef = useRef<HTMLVideoElement>(null);
  const videoRef = externalRef ?? internalRef;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      if (mq.matches) {
        video.pause?.();
      } else {
        const playResult = video.play?.();
        if (playResult && typeof playResult.catch === 'function') {
          playResult.catch(() => undefined);
        }
      }
    };
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, [src, videoRef]);

  return (
    <video
      ref={videoRef}
      className={className}
      src={src}
      poster={poster}
      autoPlay
      muted
      loop={loop}
      playsInline
      preload={loop ? 'metadata' : 'auto'}
      onEnded={onEnded}
      aria-hidden="true"
    />
  );
}

export function BrandMotoMark({ size = 38, inverted = false }: { size?: number; inverted?: boolean }) {
  return (
    <span
      className={inverted ? 'jsb-brand-mark jsb-brand-mark-logo is-inverted' : 'jsb-brand-mark jsb-brand-mark-logo'}
      aria-hidden="true"
      style={{ width: size, height: size }}
    >
      <img
        src="/assets/js-boy-logo-oficial-2026.jpg"
        alt=""
        width={size}
        height={size}
        className="jsb-brand-logo-img"
      />
    </span>
  );
}

export function Brand() {
  useLocale();
  return (
    <Link className="jsb-brand" to="/" aria-label={message('site.js.boy.inicio')}>
      <BrandMotoMark size={40} />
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
  const [currentSection, setCurrentSection] = useState('/');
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
    if (!hash) return;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    if (normalizedPath === '/') {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
    const reduced = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView?.({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }, [normalizedPath, hash, key]);

  useEffect(() => {
    if (normalizedPath !== '/') return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>('.home-js > section[id]')).reverse();
    let frame = 0;
    function syncSection() {
      frame = 0;
      const marker = Math.min(window.innerHeight * 0.35, 280);
      const current = sections.find(section => section.getBoundingClientRect().top <= marker);
      setCurrentSection(current ? '/#' + current.id : '/');
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(syncSection);
    }
    syncSection();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [normalizedPath, locale]);

  useEffect(() => {
    setMenuOpen(false);
  }, [key, hash]);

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
    if (drawerRef.current) drawerRef.current.scrollTop = 0;
    drawerRef.current?.querySelector('a')?.focus({ preventScroll: true });
    function closeOutside(event: Event) {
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
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', closeWithEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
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

  function isNavItemActive(to: string) {
    return normalizedPath === '/' && currentSection === to;
  }

  return (
    <header className="jsb-header">
      <div className="jsb-container jsb-header-inner">
        <Brand />

        {!menuOpen && (
          <>
            <nav className="jsb-nav" aria-label={message('site.navegacao.do.site')}>
              {navItems.filter(([to]) => to !== '/' && to !== '/#duvidas').map(([to, label]) => (
                <Link
                  className="jsb-nav-link"
                  aria-current={isNavItemActive(to) ? 'location' : undefined}
                  to={to}
                  key={to}
                >
                  {label}
                </Link>
              ))}
            </nav>

            <div className="jsb-header-actions">
              <AppearancePreferences showThemeToggle={false} />
              {!isLoginPage && (
                <Link className="jsb-header-login" to="/login">{message('site.entrar')}</Link>
              )}
              <Link className="jsb-btn jsb-btn-brass jsb-btn-compact jsb-btn-has-arrow" to="/cadastro">
                <span>{message('site.v2.nav.criar.conta')}</span>
                <SwapArrow size={13} />
              </Link>
            </div>
          </>
        )}

        <div className="publicMobileControls">
          {!isLoginPage && <Link className="jsb-mobile-login" to="/login">{message('site.entrar')}</Link>}
          <button
            ref={menuButton}
            className="jsb-mobile-menu-btn"
            type="button"
            aria-label={menuOpen ? message('site.fechar.menu') : message('site.abrir.menu')}
            aria-controls="site-navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg className="menu-lines" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"
              fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round">
              <path className="menu-upper" d="M5 9H27" />
              <path className="menu-lower" d="M5 23H27" />
              <g className="menu-route" stroke="var(--jsb-yellow)">
                <path d="M5 16H24C32 16 31 28 23 28H16Q10 28 10 35" strokeDasharray="17 80" />
                <path d="M5 16H24C32 16 31 28 23 28H16Q10 28 10 35" strokeWidth="4" strokeDasharray=".1 80" strokeDashoffset="-21" />
              </g>
            </svg>
          </button>
        </div>
      </div>

      <div
        ref={drawerRef}
        className={menuOpen ? 'jsb-mobile-drawer is-open' : 'jsb-mobile-drawer'}
        id="site-navigation"
        aria-hidden={!menuOpen}
        {...(!menuOpen ? { inert: '' } : {})}
      >
        <nav className="jsb-mobile-drawer-links" aria-label={message('site.navegacao.do.site')}>
          {navItems.map(([to, label]) => (
            <Link
              aria-current={isNavItemActive(to) ? 'location' : undefined}
              to={to}
              key={to}
              onClick={() => setMenuOpen(false)}
            >
              {label}
            </Link>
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
        </div>
        <div className="jsb-mobile-drawer-prefs">
          {whatsappHref && (
            <a href={whatsappHref} target="_blank" rel="noreferrer"
              aria-label={message('site.falar.com.a.js.boy.pelo.whatsapp')}
              onClick={() => setMenuOpen(false)}>
              <MessageCircle size={18} aria-hidden="true" /> WhatsApp
            </a>
          )}
          <AppearancePreferences showThemeToggle={false} />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ topLink = false }: { topLink?: boolean }) {
  useLocale();
  const { pathname } = useLocation();
  const isHome = normalizePath(pathname) === '/';
  const contacts = configuredContacts();

  return (
    <footer className={isHome ? 'jsb-footer-dark jsb-footer-home' : 'jsb-footer-dark jsb-footer-compact'}>
      <div className="jsb-container">
        <div className="jsb-footer-grid">
          <div className="jsb-footer-brand-col">
            <Brand />
            <p className="jsb-footer-tagline">{isHome ? (businessConfig.city || 'Fortaleza, CE') : message('site.v2.rodape.nota')}</p>
            {businessConfig.hours && (
              <p className="jsb-footer-schedule">
                <Clock3 size={13} aria-hidden="true" />
                <span>{businessConfig.hours}</span>
              </p>
            )}
          </div>

          <nav className="jsb-footer-col" aria-label={message('site.navegacao')}>
            <span className="jsb-footer-col-title">{message('site.navegacao')}</span>
            <div className="jsb-footer-col-links">
              <Link to="/#servicos">{message('site.v2.nav.servicos')}</Link>
              <Link to="/#fluxo">{message('site.como.funciona')}</Link>
              <Link to="/#portal">{message('site.v2.nav.portal')}</Link>
              <Link to="/#duvidas">{message('site.home.faq')}</Link>
              <Link to="/#contato">{message('site.v2.nav.contato')}</Link>
            </div>
          </nav>

          <div className="jsb-footer-col">
            <span className="jsb-footer-col-title">{message('site.v2.nav.portal')}</span>
            <div className="jsb-footer-col-links">
              <Link to="/cadastro">{message('site.v2.nav.criar.conta')}</Link>
              <Link to="/login">{message('site.entrar.no.sistema')}</Link>
              <Link to="/politica-de-privacidade">{message('site.politica.de.privacidade')}</Link>
            </div>
          </div>

          {contacts.length > 0 && (
            <div className="jsb-footer-col">
              <span className="jsb-footer-col-title">{message('site.v2.nav.contato')}</span>
              <div className="jsb-footer-contacts">
                {contacts
                  .filter((contact, idx, list) => list.findIndex((item) => item.value === contact.value) === idx)
                  .map((contact) => (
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
            </div>
          )}
        </div>

        <div className="jsb-footer-bottom">
          <div className="jsb-footer-note">
            <strong>JS Boy {message('site.entregas')}</strong> · Fortaleza, CE
            {businessConfig.hours ? ` · ${businessConfig.hours}` : ''}
          </div>
          {topLink && (
            <a className="jsb-footer-top" href="#top">
              <span>{message('site.voltar.ao.topo')}</span>
              <ArrowUp size={13} aria-hidden="true" />
            </a>
          )}
        </div>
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
    if (path !== '/' && path !== '/politica-de-privacidade') contactDraft.current = null;
  }, [pathname]);

  useEffect(() => {
    const pages: Record<string, [string, string]> = {
      '/': [message('site.js.boy.entregas.empresariais'), message('site.gestao.de.entregas.empresariais.com.acompanhamento.pix.direto.e.cont')],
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
    <div id="top" className={pathname === '/' ? 'sitePage jsb-page jsb-home' : 'sitePage jsb-page'}>
      <a className="skipLink" href="#conteudo-principal">{message('site.pular.para.o.conteudo')}</a>
      <PublicHeader whatsappHref={whatsapp?.href} />
      <main id="conteudo-principal" tabIndex={-1}><Outlet context={contactDraft} /></main>
      <SiteFooter topLink />
      {whatsapp?.href ? (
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

function Signup() {
  return (
    <Link className="home-signup" to="/cadastro">
      {message('site.publico.criar.conta')} <ArrowUpRight aria-hidden="true" />
    </Link>
  );
}

function Services() {
  return (
    <section className="home-services" id="servicos" aria-labelledby="servicos-title">
      <h2 id="servicos-title">{message('site.home.services')} <span className="home-brush">{message('site.home.same')}</span></h2>
      <div className="home-pair">
        {['direct', 'multi'].map((kind) => (
          <article key={kind}>
            <div className="home-art" aria-hidden="true">
              <img src="/assets/media/servicos.webp" loading="lazy" alt="" width="1586" height="992" />
            </div>
            <h3>{message(`site.home.${kind}`)}</h3>
            <p>{message(`site.home.${kind}Copy`)}</p>
          </article>
        ))}
      </div>
      <Link className="home-link" to="/#fluxo">{message('site.home.view')} <ArrowUpRight aria-hidden="true" /></Link>
    </section>
  );
}

function PortalPreview() {
  return (
    <section id="portal" className="home-section home-portal" aria-labelledby="portal-title">
      <div>
        <h2 id="portal-title">{message('site.home.portal')}</h2>
        <p>{message('site.home.benefit')}</p>
      </div>
      <div className="home-orders">
        <h3>{message('site.home.preview')}</h3>
        <div><MotoDirectIcon size={32} /> Centro → Meireles <span>{message('site.v2.ledger.portal.row1.status')}</span></div>
        <div><Package aria-hidden="true" /> Papicu → Cocó <span>{message('site.home.delivered')}</span></div>
      </div>
      <div className="home-account">
        <Signup />
        <Link to="/login">{message('site.v2.portal.conta.cta2')}</Link>
      </div>
      <div className="home-guest">
        {message('site.home.guest')} <Link className="home-link" to="/#orcamento">{message('site.publico.orcamento')} <ArrowUpRight aria-hidden="true" /></Link>
      </div>
    </section>
  );
}

function Questions() {
  const whatsapp = businessConfig.whatsapp;
  return (
    <section id="duvidas" className="home-section home-faq" aria-labelledby="duvidas-title">
      <div>
        <h2 id="duvidas-title">{message('site.home.faq')}</h2>
        {whatsapp && <a className="home-link" href={whatsapp.href} target="_blank" rel="noreferrer">{message('site.v2.portal.avulso.cta2')} <ArrowUpRight aria-hidden="true" /></a>}
      </div>
      <div>
        {[1, 2, 3, 4, 5].map((id) => (
          <details key={id} open={id === 1}>
            <summary>{message(`site.home.q${id}`)} <Plus aria-hidden="true" /></summary>
            <p>{message(`site.home.a${id}`)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function LandingPage() {
  useLocale();
  const draft = useOutletContext<ContactDraft | undefined>();
  return (
    <div className="home-js">
      <section className="home-hero">
        <div>
          <h1>{message('site.home.hero')} <span className="home-brush">Fortaleza</span>{message('site.home.end')}</h1>
          <p>{message('site.home.intro')}<br />{message('site.home.link')}</p>
          <div className="home-actions">
            <Link className="home-signup" to="/cadastro">{message('site.publico.criar.conta')} <ArrowRight aria-hidden="true" /></Link>
            <Link className="home-link" to="/#fluxo">{message('site.home.how')} <ArrowDown aria-hidden="true" /></Link>
          </div>
        </div>
        <img src="/assets/media/hero-jsboy.jpg" alt="" />
      </section>
      <InteractiveRouteHero />
      <Services />
      <PortalPreview />
      <Questions />
      <section className="home-section home-contact" id="contato" aria-labelledby="fechamento-title">
        <div>
          <h2 id="fechamento-title">{message('site.home.ready')}</h2>
          <p>{message('site.home.create')}</p>
          <div className="home-account">
            <Signup />
            <Link to="/login">{message('site.v2.portal.conta.cta2')}</Link>
          </div>
        </div>
        <div className="jsb-contact-form-panel" id="orcamento" tabIndex={-1}>
          <h3>{message('site.home.quote')}</h3>
          <ContactForm draft={draft} />
        </div>
      </section>
    </div>
  );
}
