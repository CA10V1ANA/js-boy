import { message, useLocale } from '../i18n';
import { AppearancePreferences } from '../components/AppearancePreferences';
import {
  Bell, MoreHorizontal,
  HelpCircle,
  MessageCircle,
  BarChart3,
  Building2,
  CreditCard,
  FileClock,
  Home,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Landmark,
  Sun,
  Truck,
  User,
  UserCog,
  Users,
  X,
  ChevronDown,
  Plus,
  Package,
  MapPin,
  Inbox,
} from "lucide-react";
import { api } from "../services/api";
import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useAreaOperacional } from "../hooks/useAreaOperacional";
import { useAuth } from "../contexts/AuthContext";
import { normalizePerfil } from "../routes/roleHome";
import { PerfilAcesso } from "../types";
import { iniciais } from "../utils/display";

const navGroups = [
  ['operacao', 'navegacao.grupo.operacao'],
  ['cadastros', 'navegacao.grupo.cadastros'],
  ['financeiro', 'navegacao.grupo.financeiro'],
  ['sistema', 'navegacao.grupo.sistema'],
  ['conta', 'navegacao.grupo.conta'],
] as const;

const getItems = (): Array<{
  to: string;
  label: string;
  icon: typeof Home;
  perfis: PerfilAcesso[];
  group: typeof navGroups[number][0];
}> => ([
  {
    to: "/dashboard",
    label: message("navegacao.visao.geral"),
    icon: Home,
    perfis: ["PROPRIETARIO"],
    group: "operacao",
  },
  {
    to: "/conversas",
    label: message("navegacao.conversas"),
    icon: MessageCircle,
    perfis: ["PROPRIETARIO"],
    group: "operacao",
  },
  {
    to: "/notificacoes",
    label: message("navegacao.notificacoes"),
    icon: Bell,
    perfis: ["PROPRIETARIO"],
    group: "operacao",
  },
  { to: "/entregas", label: message("appLayout.entregas"), icon: Truck, perfis: ["PROPRIETARIO"], group: "operacao" },
  {
    to: "/entregadores",
    label: message("navegacao.entregadores"),
    icon: User,
    perfis: ["PROPRIETARIO"],
    group: "cadastros",
  },
  { to: "/clientes", label: message("navegacao.clientes"), icon: Users, perfis: ["PROPRIETARIO"], group: "cadastros" },
  { to: "/contatos", label: message("leads.titulo"), icon: Inbox, perfis: ["PROPRIETARIO"], group: "cadastros" },
  {
    to: "/pagamentos",
    label: message("pagamento.aba.esquerda"),
    icon: CreditCard,
    perfis: ["PROPRIETARIO"],
    group: "financeiro",
  },
  {
    to: "/relatorios",
    label: message("navegacao.relatorios"),
    icon: BarChart3,
    perfis: ["PROPRIETARIO"],
    group: "financeiro",
  },
  {
    to: "/auditoria",
    label: message("appLayout.auditoria"),
    icon: FileClock,
    perfis: ["PROPRIETARIO"],
    group: "sistema",
  },
  {
    to: "/usuarios",
    label: message("navegacao.usuarios"),
    icon: UserCog,
    perfis: ["PROPRIETARIO"],
    group: "sistema",
  },
  {
    to: "/configuracoes/preco",
    label: message("navegacao.precos"),
    icon: Settings,
    perfis: ["PROPRIETARIO"],
    group: "financeiro",
  },
  {
    to: "/configuracoes/empresa",
    label: message("navegacao.empresa"),
    icon: Building2,
    perfis: ["PROPRIETARIO"],
    group: "sistema",
  },
  {
    to: "/financeiro",
    label: message("navegacao.razao.financeira"),
    icon: Landmark,
    perfis: ["PROPRIETARIO"],
    group: "financeiro",
  },
  {
    to: "/privacidade",
    label: message("appLayout.privacidade"),
    icon: ShieldCheck,
    perfis: ["PROPRIETARIO"],
    group: "sistema",
  },
  {
    to: "/operacional",
    label: message("navegacao.visao.geral"),
    icon: Home,
    perfis: ["ENTREGADOR", "FUNCIONARIO"],
    group: "operacao",
  },
  {
    to: "/minhas-entregas",
    label: message("navegacao.minhas.entregas"),
    icon: Truck,
    perfis: ["ENTREGADOR", "FUNCIONARIO"],
    group: "operacao",
  },
  {
    to: "/operacional/conversas",
    label: message("navegacao.conversas"),
    icon: MessageCircle,
    perfis: ["ENTREGADOR", "FUNCIONARIO"],
    group: "operacao",
  },
  {
    to: "/meu-faturamento",
    label: message("navegacao.meu.faturamento"),
    icon: BarChart3,
    perfis: ["ENTREGADOR", "FUNCIONARIO"],
    group: "financeiro",
  },
  {
    to: "/operacional/notificacoes",
    label: message("navegacao.notificacoes"),
    icon: Bell,
    perfis: ["ENTREGADOR", "FUNCIONARIO"],
    group: "operacao",
  },
  {
    to: "/meu-perfil",
    label: message("navegacao.meu.perfil"),
    icon: User,
    perfis: ["ENTREGADOR", "FUNCIONARIO"],
    group: "conta",
  },
  { to: "/portal", label: message("navegacao.visao.geral"), icon: Home, perfis: ["CLIENTE"], group: "operacao" },
  {
    to: "/portal/entregas",
    label: message("navegacao.minhas.entregas"),
    icon: Package,
    perfis: ["CLIENTE"],
    group: "operacao",
  },
  {
    to: "/conversas",
    label: message("navegacao.conversas"),
    icon: MessageCircle,
    perfis: ["CLIENTE"],
    group: "operacao",
  },
  {
    to: "/portal/enderecos",
    label: message("navegacao.enderecos.e.contatos"),
    icon: MapPin,
    perfis: ["CLIENTE"],
    group: "conta",
  },
  {
    to: "/portal/pagamentos",
    label: message("pagamento.aba.esquerda"),
    icon: CreditCard,
    perfis: ["CLIENTE"],
    group: "financeiro",
  },
  {
    to: "/notificacoes",
    label: message("navegacao.notificacoes"),
    icon: Bell,
    perfis: ["CLIENTE"],
    group: "operacao",
  },
  {
    to: "/portal/conta",
    label: message("navegacao.minha.conta"),
    icon: User,
    perfis: ["CLIENTE"],
    group: "conta",
  },
]);

function saudacao() {
  const hora = new Date().getHours();
  return hora < 12 ? message("navegacao.bom.dia") : hora < 18 ? message("navegacao.boa.tarde") : message("navegacao.boa.noite");
}
function profileLabel(perfil?: PerfilAcesso) {
  if (perfil === "PROPRIETARIO") return message("navegacao.proprietario");
  if (perfil === "CLIENTE") return message("navegacao.cliente");
  return message("navegacao.entregador");
}

export function AppLayout() {
  const locale = useLocale();
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const operacional = useAreaOperacional();
  const roleShell = operacional || usuario?.perfil === "CLIENTE";
  const sidebar = useRef<HTMLElement>(null);
  const contentArea = useRef<HTMLDivElement>(null);
  const drawerTrigger = useRef<HTMLButtonElement>(null);
  const drawerClose = useRef<HTMLButtonElement>(null);
  const profileMenu = useRef<HTMLDivElement>(null);
  const profileTrigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setMenuOpen(false);
    setProfileOpen(false);
    if (usuario?.perfil === "CLIENTE") document.documentElement.scrollTo?.({ top: 0, behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [location.key]);

  useEffect(() => {
    const drawer = sidebar.current;
    const breakpoint = window.matchMedia?.(usuario?.perfil === 'CLIENTE' ? '(max-width: 820px)' : '(max-width: 980px)');
    function syncDrawer() {
      if (drawer) drawer.inert = Boolean(breakpoint?.matches && !menuOpen);
      if (breakpoint && !breakpoint.matches) setMenuOpen(false);
    }
    syncDrawer();
    breakpoint?.addEventListener('change', syncDrawer);
    return () => breakpoint?.removeEventListener('change', syncDrawer);
  }, [menuOpen]);

  function closeDrawer() {
    setMenuOpen(false);
    if (contentArea.current) contentArea.current.inert = false;
    drawerTrigger.current?.focus();
  }

  useEffect(() => {
    if (!menuOpen) return;
    const content = contentArea.current;
    if (content) content.inert = true;
    if (usuario?.perfil === 'CLIENTE') sidebar.current?.querySelector('a')?.focus();
    else drawerClose.current?.focus();
    function handleDrawerKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDrawer();
      }
      if (event.key === 'Tab') {
        const controls = sidebar.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]');
        if (!controls?.length) return;
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener('keydown', handleDrawerKey);
    return () => {
      document.removeEventListener('keydown', handleDrawerKey);
      if (content) content.inert = false;
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!profileOpen) return;
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !profileMenu.current?.contains(event.target)) setProfileOpen(false);
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setProfileOpen(false);
      profileTrigger.current?.focus();
    }
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, [profileOpen]);
  const perfilMenu = operacional ? "ENTREGADOR" : usuario?.perfil;
  const visibleItems = usuario && perfilMenu
    ? getItems().filter((item) => item.perfis.map(normalizePerfil).includes(normalizePerfil(perfilMenu)))
    : [];
  const [counts, setCounts] = useState({ conversas: 0, notificacoes: 0 });
  useEffect(() => {
    let active = true;
    const base = operacional ? "/operacao-entregador" : "";
    async function refresh() {
      try {
        const [c, n] = await Promise.all([
          api.get<{ total: number }>(base + "/conversas/nao-lidas"),
          api.get<{ total: number }>(base + "/notificacoes/nao-lidas"),
        ]);
        if (active)
          setCounts({ conversas: c.data.total, notificacoes: n.data.total });
      } catch {
        if (active) setCounts({ conversas: 0, notificacoes: 0 });
      }
    }
    void refresh();
    const syncNotices = () => void refresh();
    window.addEventListener('jsboy:notices-read', syncNotices);
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 30000);
    return () => {
      active = false;
      window.removeEventListener('jsboy:notices-read', syncNotices);
      clearInterval(t);
    };
  }, [operacional, location.pathname, location.search]);
  const isDashboard = location.pathname.startsWith("/dashboard");
  const isCourierPortal = location.pathname === "/operacional";
  const isClientPortal = location.pathname.startsWith("/portal");
  const isClientOverview = location.pathname === "/portal";
  const isRoleOverview = roleShell && (isCourierPortal || isClientOverview);
  const useRoleChrome = roleShell && !isRoleOverview;
  const canRequest = usuario?.perfil === "CLIENTE";
  const accountPath = operacional
    ? "/meu-perfil"
    : usuario?.perfil === "CLIENTE"
      ? "/portal/conta"
      : "/conta";
  const noticesPath = operacional
    ? "/operacional/notificacoes"
    : "/notificacoes";
  const pathname = location.pathname.replace(/\/$/, "").toLowerCase();
  const routeLabels: Record<string, string> = {
    "/conta": "conta.seguranca.seguranca.da.conta",
    "/ajuda": "navegacao.ajuda.e.contato",
    "/operacional/ajuda": "navegacao.ajuda.e.contato",
  };
  const query = new URLSearchParams(location.search);
  const requesting = canRequest && query.get("solicitar") === "1";
  const tracking = canRequest && query.has("acompanhar");
  const currentLabel = requesting ? message("navegacao.solicitar.entrega") :
    tracking ? message('portal.web.track') : visibleItems.find((item) => pathname === item.to)?.label
    || (routeLabels[pathname] ? message(routeLabels[pathname]) : "");
  useEffect(() => {
    document.title = currentLabel ? `${currentLabel} | JS Boy` : "JS Boy";
  }, [currentLabel, locale]);
  const title =
    isDashboard || isCourierPortal
      ? message("navegacao.value.value", { value1: saudacao(), value2: (usuario?.nome || "").split(" ")[0] })
      : currentLabel || "JS BOY";
  const subtitle = isDashboard
    ? message("navegacao.visao.geral.da.operacao")
    : isCourierPortal
      ? message("navegacao.seu.trabalho.de.hoje.em.um.so.lugar")
      : isClientOverview
        ? message("navegacao.solicite.e.acompanhe.os.servicos.da.sua.empresa")
        : isClientPortal
          ? message("navegacao.solicitacoes.acompanhamento.e.conta")
          : message("navegacao.painel.de.entregas");

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  function renderNavItem(item: (typeof visibleItems)[number]) {
    return (
      <NavLink end key={item.to} to={item.to} onClick={() => setMenuOpen(false)}>
        <item.icon size={19} aria-hidden="true" />
        <span>{item.label}</span>
        {item.to.endsWith('/conversas') && counts.conversas > 0 ? (
          <b className="navBadge" key={counts.conversas}>{counts.conversas}</b>
        ) : item.to.endsWith('/notificacoes') && counts.notificacoes > 0 ? (
          <b className="navBadge" key={counts.notificacoes}>{counts.notificacoes}</b>
        ) : null}
      </NavLink>
    );
  }

  if (canRequest) {
    const descriptions: Record<string, string> = {
      '/ajuda': 'portal.web.helpSub', '/conversas': 'portal.web.chatSub',
      '/notificacoes': 'portal.web.noticeSub', '/portal/conta': 'portal.web.accountSub',
    };
    const sub = requesting ? message('portal.web.requestSub') : tracking ? message('portal.web.trackSub')
      : descriptions[pathname] ? message(descriptions[pathname]) : subtitle;
    const brand = <Link to="/portal"><img className="official-logo" width="64" height="64"
      src="/assets/js-boy-logo-oficial-2026.jpg" alt="JS BOY" /></Link>;
    const help = <NavLink className="nav-item" to="/ajuda"><HelpCircle />{message('navegacao.ajuda.e.contato')}</NavLink>;
    const nav = (item: typeof visibleItems[number]) => {
      const count = item.to === '/conversas' ? counts.conversas : item.to === '/notificacoes' ? counts.notificacoes : 0;
      return <NavLink end key={item.to} className={({ isActive }) =>
        'nav-item' + (isActive && !requesting && !tracking ? ' active' : '')} to={item.to}>
        <item.icon />{item.label}{count > 0 && <span key={count} className="nav-badge">{count}</span>}
      </NavLink>;
    };
    return <div className="jb">
      <div className="app">
        <aside className="jb-sidebar">
          <div className="jb-brand">{brand}</div>
          <nav aria-label={message('navegacao.menu.principal')}>
            {navGroups.map(([group, label]) => {
              const items = visibleItems.filter(item => item.group === group);
              return items.length > 0 && <div key={group} role="group" aria-label={message(label)}>
                <div className="nav-label">{message(label)}</div>{items.map(nav)}
              </div>;
            })}
          </nav>
          <div className="jb-sidebar-foot">{help}
            <div className="user-card">
              <Link to={accountPath} className="avatar">{iniciais(usuario.nome)}</Link>
              <div><b>{usuario.nome}</b><span>{message('navegacao.cliente')}</span></div>
              <button className="logout-btn" aria-label={message('navegacao.sair')} onClick={handleLogout}><LogOut /></button>
            </div>
          </div>
        </aside>
        <div className="main" ref={contentArea}>
          <header className="topbar">
            <div className="mobile-brand">{brand}</div>
            <div className="page-title"><h1>{title}</h1><p>{sub}</p></div>
            <div className="top-actions">
              <AppearancePreferences />
              <Link className="btn btn-primary top-cta" to="/portal?solicitar=1"><Plus />{message('navegacao.solicitar.entrega')}</Link>
              <Link className="icon-btn" to={noticesPath} aria-label={message('navegacao.notificacoes') + (counts.notificacoes ? ' ' + counts.notificacoes : '')}>
                <Bell />{counts.notificacoes > 0 && <span key={counts.notificacoes} className="bell-count">{counts.notificacoes}</span>}
              </Link>
              <Link className="top-user" to={accountPath} aria-label={message('navegacao.minha.conta')}>
                <span className="avatar">{iniciais(usuario.nome)}</span><ChevronDown />
              </Link>
            </div>
          </header>
          <div className="view active" key={pathname}><Outlet /></div>
        </div>
      </div>
      <nav className="bottom-nav" aria-label={message('portal.web.portal')}>
        <Link className={isClientOverview && !requesting && !tracking ? 'active' : ''} to="/portal"><Home />{message('site.inicio')}</Link>
        <Link className="fab" to="/portal?solicitar=1"><Plus />{message('portal.web.new')}</Link>
        <NavLink to="/portal/entregas"><Package />{message('portal.web.orders')}</NavLink>
        <button ref={drawerTrigger} onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}><MoreHorizontal />{message('portal.web.more')}</button>
      </nav>
      {menuOpen && <button className="sheet-backdrop" aria-label={message('modal.fechar')} onClick={closeDrawer} />}
      <aside className={'more-sheet' + (menuOpen ? ' on' : '')} ref={sidebar} role="dialog" aria-label={message('portal.web.more')}>
        {visibleItems.filter(item => !['/portal','/portal/entregas'].includes(item.to)).map(nav)}
        {help}
        <button ref={drawerClose} className="nav-item" onClick={handleLogout}><LogOut />{message('navegacao.sair')}</button>
      </aside>
    </div>;
  }

  return (
    <div className={isRoleOverview ? "appShell roleOverviewShell" : useRoleChrome ? "appShell roleShell" : "appShell"}>
      <button
        className={menuOpen ? "sidebarBackdrop open" : "sidebarBackdrop"}
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={closeDrawer}
      />
      <aside
        id="app-sidebar"
        ref={sidebar}
        className={menuOpen ? "sidebar open" : "sidebar"}
        role={menuOpen ? "dialog" : undefined}
        aria-modal={menuOpen ? true : undefined}
        aria-label={menuOpen ? message("navegacao.menu.principal") : undefined}
      >
        <div className="brand">
          <span className="brandMark">
            <img
              src="/assets/js-boy-motoboy-dashboard.jpg"
              alt=""
              aria-hidden="true"
            />
          </span>
          <span>
            <strong>JS BOY</strong>
            <small>{message("navegacao.despacho")}</small>
          </span>
          <button
            ref={drawerClose}
            className="sidebarClose"
            type="button"
            aria-label={message("navegacao.fechar.menu")}
            onClick={closeDrawer}
          >
            <X size={20} />
          </button>
        </div>
        <nav className="sideNav" aria-label={message("navegacao.menu.principal")}>
          {navGroups.map(([group, label]) => {
            const items = visibleItems.filter(item => item.group === group);
            return items.length > 0 ? (
              <div key={group} className="sideNavGroup" role="group" aria-labelledby={`nav-${group}`}>
                <div id={`nav-${group}`} className="sideGroupLabel">{message(label)}</div>
                {items.map(renderNavItem)}
              </div>
            ) : null;
          })}
        </nav>
        <NavLink
          className="sideHelp"
          to={operacional ? "/operacional/ajuda" : "/ajuda"}
          onClick={() => setMenuOpen(false)}
        >
          <HelpCircle size={19} /> {message("navegacao.ajuda.e.contato")} </NavLink>
        {usuario?.perfil === "PROPRIETARIO" &&
        usuario.vinculoOperacionalAtivo ? (
          <NavLink
            className="sideHelp"
            to={operacional ? "/dashboard" : "/operacional"}
            onClick={() => setMenuOpen(false)}
          >
            {operacional ? message("navegacao.voltar.ao.modo.proprietario") : message("navegacao.modo.entregador")}
          </NavLink>
        ) : null}
        <div className="sideUser">
          <Link
            className="sideUserAvatar"
            to={accountPath}
            aria-label={message(operacional ? "navegacao.meu.perfil" : "navegacao.minha.conta")}
            onClick={() => setMenuOpen(false)}
          >
            {iniciais(usuario?.nome)}
          </Link>
          <div style={{ minWidth: 0, flex: 1 }}>
            <strong>{usuario?.nome}</strong>
            <span>{profileLabel(perfilMenu)}</span>
          </div>
          <button
            className="sideLogout"
            onClick={handleLogout}
            aria-label={message("navegacao.sair")}
            title={message("navegacao.sair")}
            type="button"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>
      <div className="contentArea" ref={contentArea}>
        <header className="appHeader">
          <button
            ref={drawerTrigger}
            className="iconButton"
            aria-label={message("navegacao.abrir.menu")}
            aria-expanded={menuOpen}
            aria-controls="app-sidebar"
            type="button"
            onClick={() => { setProfileOpen(false); setMenuOpen(true); }}
          >
            <Menu size={22} />
          </button>
          <div className="appHeaderLeft">
            {isDashboard || isCourierPortal ? (
              <span className="appHeaderSun">
                <Sun size={20} aria-hidden="true" />
              </span>
            ) : null}
            <div style={{ minWidth: 0 }}>
              <h1>{title}</h1>
              <span>{subtitle}</span>
            </div>
          </div>
          <div className="appHeaderPreferences"><AppearancePreferences /></div>
          {roleShell ? (
            <div className="roleHeaderActions">
              <Link
                className="headerNotification"
                to={noticesPath}
                aria-label={
                  message("navegacao.notificacoes") +
                  (counts.notificacoes
                    ? ": " + counts.notificacoes + (" " + message("navegacao.nao.lidas"))
                    : "")
                }
              >
                <Bell size={24} />
                {counts.notificacoes > 0 ? (
                  <b>{counts.notificacoes}</b>
                ) : null}
              </Link>
              <div className={profileOpen ? "roleProfileMenu open" : "roleProfileMenu"} ref={profileMenu}>
                <button
                  ref={profileTrigger}
                  className="roleProfileTrigger"
                  type="button"
                  aria-label={message("navegacao.menu.da.conta")}
                  aria-expanded={profileOpen}
                  aria-controls="role-profile-panel"
                  onClick={() => setProfileOpen(open => !open)}
                >
                  <span className="roleHeaderAvatar">
                    {iniciais(usuario?.nome)}
                  </span>
                  <ChevronDown size={18} />
                </button>
                <div className="roleProfilePanel" id="role-profile-panel" aria-hidden={!profileOpen}>
                  <Link to={accountPath} tabIndex={profileOpen ? undefined : -1}>
                    {operacional ? message("navegacao.meu.perfil") : message("navegacao.minha.conta")}
                  </Link>
                  <button type="button" tabIndex={profileOpen ? undefined : -1} onClick={handleLogout}>
                    <LogOut size={17} />
                    {message("navegacao.sair")} </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="headerAvatarPill">
              <Link className="headerAvatar" to={accountPath} aria-label={message("navegacao.minha.conta")}>
                {iniciais(usuario?.nome)}
              </Link>
              <button
                aria-label={message("navegacao.sair")}
                className="headerLogoutButton"
                type="button"
                onClick={handleLogout}
              >
                <LogOut size={16} />
                <span>{message("navegacao.sair")}</span>
              </button>
            </div>
          )}
        </header>
        <Outlet />
      </div>
    </div>
  );
}
