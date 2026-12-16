import { message, useLocale } from '../i18n';
import { AppearancePreferences } from '../components/AppearancePreferences';
import { InteractiveRouteHero } from '../components/InteractiveRouteHero';
import { InViewReveal, MagneticWrap, SwapArrow } from '../components/MotionPrimitives';
import { DirectSettlementIcon, MotoDirectIcon, MotoMultiStopIcon } from '../components/MotoIcons';
import {
  Clock3,
  Instagram,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  RotateCcw,
  X,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, RefObject } from 'react';
import { Link, Outlet, useLocation, useNavigationType, useOutletContext } from 'react-router-dom';
import { ContactForm } from '../components/ContactForm';
import type { ContactDraft, ContactFormData } from '../components/ContactForm';
import { businessConfig, BusinessContact } from '../config/business';

const SERVICE_INDICES = [1, 2, 3] as const;
const FLOW_INDICES = [0, 1, 2, 3] as const;
const SPEC_INDICES = [1, 2, 3] as const;

function serviceIcon(index: 1 | 2 | 3) {
  if (index === 1) return <MotoDirectIcon size={21} />;
  if (index === 2) return <MotoMultiStopIcon size={21} />;
  return <DirectSettlementIcon size={21} />;
}

const getNavItems = () => ([
  ['/', message('site.inicio')],
  ['/#servicos', message('site.v2.nav.servicos')],
  ['/#fluxo', message('site.v2.nav.fluxo')],
  ['/#portal', message('site.v2.nav.portal')],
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

function directPhoneDisplay() {
  return businessConfig.whatsapp?.value || businessConfig.phone?.value || '';
}

function directPhoneHref() {
  return businessConfig.whatsapp?.href || businessConfig.phone?.href;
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
  const bg = inverted ? 'rgba(17, 17, 19, 0.78)' : '#111113';
  const stroke = inverted ? 'rgba(242, 183, 5, 0.55)' : '#111113';
  const accent = '#F2B705';
  const fg = '#FFFFFF';
  return (
    <span className="jsb-brand-mark" aria-hidden="true" style={{ width: size, height: size }}>
      <svg viewBox="0 0 48 48" width={size} height={size} fill="none">
        <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill={bg} stroke={stroke} strokeWidth="1.3" />
        <path d="M8 24H14M6 28.5H12.5M10 33H15" stroke={accent} strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
        <circle cx="18.5" cy="31.5" r="4.5" stroke={fg} strokeWidth="2.1" />
        <circle cx="35.5" cy="31.5" r="4.5" stroke={fg} strokeWidth="2.1" />
        <path d="M18.5 31.5L23.5 24.5H30.5L35.5 31.5" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M23.5 24.5L27 19.5H32.5L35.5 23.5" stroke={fg} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="29.5" cy="15.2" r="2.6" fill={accent} />
      </svg>
    </span>
  );
}

export function Brand() {
  useLocale();
  return (
    <Link className="jsb-brand" to="/" aria-label={message('site.js.boy.inicio')}>
      <BrandMotoMark size={36} />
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
    if (!hash) return;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    const reduced = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView?.({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }, [pathname, hash, key]);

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

  function isNavItemActive(to: string) {
    if (normalizedPath !== '/') return false;
    if (to === '/') return !hash;
    return hash === to.slice(1);
  }

  return (
    <header className="jsb-header">
      <div className="jsb-container jsb-header-inner">
        <Brand />

        {!menuOpen && (
          <>
            <nav className="jsb-nav" aria-label={message('site.navegacao.do.site')}>
              {navItems.map(([to, label]) => (
                <Link
                  className={isNavItemActive(to) ? 'jsb-nav-link active' : 'jsb-nav-link'}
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
              <Link
                className={isNavItemActive(to) ? 'active' : ''}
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
            <AppearancePreferences showThemeToggle={false} />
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
    <footer className={isHome ? 'jsb-closing jsb-footer-home jsb-footer-dark' : 'jsb-closing jsb-footer-compact jsb-footer-dark'}>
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
            <Link to="/#servicos">{message('site.v2.nav.servicos')}</Link>
            <Link to="/#fluxo">{message('site.v2.nav.fluxo')}</Link>
            <Link to="/#portal">{message('site.v2.nav.portal')}</Link>
            <Link to="/#contato">{message('site.v2.nav.contato')}</Link>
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
    <div id="top" className="sitePage jsb-page">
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
  const draft = useOutletContext<ContactDraft | undefined>();
  const [activeFlowIndex, setActiveFlowIndex] = useState(0);
  const [portalMode, setPortalMode] = useState<'portal' | 'avulso'>('portal');
  const [inkBar, setInkBar] = useState({ left: 0, width: 0 });
  const portalTabRef = useRef<HTMLButtonElement>(null);
  const avulsoTabRef = useRef<HTMLButtonElement>(null);
  const sculptureVideoRef = useRef<HTMLVideoElement>(null);
  const [sculptureEnded, setSculptureEnded] = useState(false);

  function replaySculptureVideo() {
    const video = sculptureVideoRef.current;
    if (!video) return;
    setSculptureEnded(false);
    video.currentTime = 0;
    const playResult = video.play?.();
    if (playResult && typeof playResult.catch === 'function') {
      playResult.catch(() => undefined);
    }
  }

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
            <p className="jsb-hero-badge jsb-hero-enter">
              <span className="jsb-hero-badge-dot" aria-hidden="true" />
              {message('site.v2.hero.cidade')}
            </p>
            <h1 className="jsb-h1 jsb-hero-enter jsb-hero-enter-d1">{message('site.v2.hero.titulo')}</h1>
            <p className="jsb-lead jsb-hero-enter jsb-hero-enter-d2">{message('site.v2.hero.descricao')}</p>

            <div className="jsb-btn-row jsb-hero-enter jsb-hero-enter-d3">
              <MagneticWrap>
                <Link to="/cadastro" className="jsb-btn jsb-btn-brass jsb-btn-cta-primary jsb-btn-has-arrow">
                  <span>{message('site.v2.hero.cta.primario')}</span>
                  <span className="jsb-btn-arrow-pill" aria-hidden="true">
                    <SwapArrow size={14} />
                  </span>
                </Link>
              </MagneticWrap>
              <Link to="/#contato" className="jsb-btn jsb-btn-outline-dark jsb-btn-dotmorph">
                <span className="jsb-btn-dot" aria-hidden="true" />
                <span>{message('site.v2.hero.cta.secundario')}</span>
              </Link>
            </div>

            <div className="jsb-hero-facts jsb-hero-enter jsb-hero-enter-d4">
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

          <div className="jsb-hero-media jsb-hero-enter jsb-hero-enter-d2">
            <div className="jsb-video-frame jsb-video-frame-hero">
              <AmbientVideo
                src="/assets/media/andando.mp4"
                poster="/assets/media/initial.jpg"
                className="jsb-video-el"
              />
              <div className="jsb-video-caption">
                <span className="jsb-video-live-dot" aria-hidden="true" />
                <span>{message('site.v2.hero.cidade')}</span>
                <span className="jsb-video-sep" aria-hidden="true">•</span>
                <span>{message('site.v2.hero.fato1.valor')}</span>
              </div>
            </div>
          </div>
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

      <section className="jsb-section-stone" id="servicos" aria-labelledby="servicos-title">
        <div className="jsb-container">
          <InViewReveal>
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
          </InViewReveal>
        </div>
      </section>

      <section className="jsb-section-dark" id="fluxo" aria-labelledby="fluxo-title">
        <div className="jsb-container">
          <InViewReveal>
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

            <div className="jsb-route-showcase-grid">
              <div className="jsb-video-frame jsb-video-frame-route">
                <AmbientVideo
                  src="/assets/media/localizacao.mp4"
                  className="jsb-video-el"
                />
                <div className="jsb-video-caption">
                  <span className="jsb-video-live-dot" aria-hidden="true" />
                  <span>{message('site.v2.fluxo.etapa3.titulo')}</span>
                </div>
              </div>
              <InteractiveRouteHero />
            </div>
          </InViewReveal>
        </div>
      </section>

      <section className="jsb-section-paper" id="portal" aria-labelledby="portal-title">
        <div className="jsb-container">
          <InViewReveal className="jsb-portal-split">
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
                  <Link to="/cadastro" className="jsb-btn jsb-btn-ink jsb-btn-has-arrow">
                    <span>{message('site.v2.portal.conta.cta1')}</span>
                    <SwapArrow size={14} />
                  </Link>
                  <Link to="/login" className="jsb-btn jsb-btn-outline-light jsb-btn-dotmorph">
                    <span className="jsb-btn-dot" aria-hidden="true" />
                    <span>{message('site.v2.portal.conta.cta2')}</span>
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
                  <Link to="/#contato" className="jsb-btn jsb-btn-ink jsb-btn-has-arrow">
                    <span>{message('site.v2.portal.avulso.cta1')}</span>
                    <SwapArrow size={14} />
                  </Link>
                  {businessConfig.whatsapp?.href && (
                    <a
                      href={businessConfig.whatsapp.href}
                      className="jsb-btn jsb-btn-outline-light jsb-btn-dotmorph"
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="jsb-btn-dot" aria-hidden="true" />
                      <span>{message('site.v2.portal.avulso.cta2')}</span>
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
                    <span className="jsb-ledger-meta jsb-mono">#contato</span>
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
          </InViewReveal>
        </div>
      </section>

      <section className="jsb-closing jsb-closing-home jsb-section-stone" id="contato" aria-labelledby="fechamento-title">
        <div className="jsb-container">
          <InViewReveal className="jsb-closing-grid">
            <div>
              <div className="jsb-closing-brand-row">
                <BrandMotoMark size={56} />
                <div>
                  <p className="jsb-eyebrow" style={{ marginBottom: 6 }}>
                    {message('site.v2.fechamento.eyebrow')}
                  </p>
                  <h2 className="jsb-h2" id="fechamento-title">{message('site.v2.fechamento.titulo')}</h2>
                </div>
              </div>
              <p className="jsb-closing-copy">{message('site.v2.fechamento.descricao')}</p>

              <div className="jsb-btn-row" style={{ marginTop: 24 }}>
                <MagneticWrap>
                  <Link to="/cadastro" className="jsb-btn jsb-btn-brass jsb-btn-cta-primary jsb-btn-has-arrow">
                    <span>{message('site.v2.fechamento.cta.primario')}</span>
                    <span className="jsb-btn-arrow-pill" aria-hidden="true">
                      <SwapArrow size={14} />
                    </span>
                  </Link>
                </MagneticWrap>
                <Link to="/login" className="jsb-btn jsb-btn-outline-dark jsb-btn-dotmorph">
                  <span className="jsb-btn-dot" aria-hidden="true" />
                  <span>{message('site.v2.portal.conta.cta2')}</span>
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
                {businessConfig.city && (
                  <div className="jsb-contact-line">
                    <span className="jsb-contact-k">
                      <MapPin size={13} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 6 }} />
                      {message('landing.cidade')}
                    </span>
                    <span className="jsb-contact-v">{businessConfig.city}</span>
                  </div>
                )}
                {businessConfig.hours && (
                  <div className="jsb-contact-line">
                    <span className="jsb-contact-k">
                      <Clock3 size={13} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 6 }} />
                      {message('site.horario')}
                    </span>
                    <span className="jsb-contact-v">{businessConfig.hours}</span>
                  </div>
                )}
              </div>

              <div className="jsb-closing-sculpture">
                <AmbientVideo
                  src="/assets/media/escultura-jsboy.mp4"
                  className="jsb-video-el"
                  loop={false}
                  videoRef={sculptureVideoRef}
                  onEnded={() => setSculptureEnded(true)}
                />
                {sculptureEnded && (
                  <button
                    type="button"
                    className="jsb-video-replay"
                    onClick={replaySculptureVideo}
                    aria-label="Rever animação JS Boy"
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <div className="jsb-contact-form-panel">
              <div className="jsb-contact-form-head">
                <h3 className="jsb-h3">{message('site.publico.contato.titulo')}</h3>
                <p className="jsb-body">{message('site.publico.contato.introducao')}</p>
              </div>
              <ContactForm draft={draft} />
            </div>
          </InViewReveal>
        </div>
      </section>
    </>
  );
}

