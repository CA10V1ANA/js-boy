import { FormEvent, useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ArrowRight, Eye, EyeOff, MapPin } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { GoogleLoginButton } from '../components/GoogleLoginButton';
import { businessConfig } from '../config/business';
import { useAuth } from '../contexts/AuthContext';
import { message, useLocale } from '../i18n';
import { LoginFormData, loginSchema } from '../schemas/loginSchema';
import { api } from '../services/api';
import { apiErrorMessage, extractApiError } from '../services/apiError';
import { formatEmailInput, formatPhone, onlyDigits } from '../utils/inputMasks';
import { BrandMotoMark, PublicHeader, SiteFooter } from './LandingPage';

export type AuthMode = 'login' | 'cadastro';

function normalizePath(pathname: string) {
  return pathname.replace(/\/+$/, '').toLowerCase() || '/';
}

function evaluatePasswordStrength(password: string): 0 | 1 | 2 | 3 {
  if (!password) return 0;
  const hasLen = password.length >= 12;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  if (hasLen && hasUpper && hasLower && hasDigit) return 3;
  const checks = [password.length >= 8, hasUpper && hasLower, hasDigit].filter(Boolean).length;
  return checks >= 2 ? 2 : 1;
}

function LoginIllustration() {
  return (
    <svg className="jsb-auth-artwork-svg" viewBox="0 0 420 260" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="jsbAuthGlowLogin" cx="52%" cy="48%" r="52%">
          <stop offset="0%" stopColor="#E5B84B" stopOpacity="0.28" />
          <stop offset="60%" stopColor="#E5B84B" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="jsbRouteTrail" x1="28" y1="210" x2="390" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E5B84B" stopOpacity="0.1" />
          <stop offset="48%" stopColor="#F5D67B" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#E5B84B" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id="jsbMotoBody" x1="150" y1="78" x2="275" y2="175" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F7DC88" />
          <stop offset="55%" stopColor="#E5B84B" />
          <stop offset="100%" stopColor="#9A6E1C" />
        </linearGradient>
      </defs>

      <rect width="420" height="260" fill="url(#jsbAuthGlowLogin)" />

      {/* Architectural city grid */}
      <g stroke="#FFFFFF" strokeOpacity="0.07" strokeWidth="1">
        <path d="M24 62L396 34M16 112L404 82M14 166L406 138M28 218L394 192" />
        <path d="M74 22L48 242M146 18L116 244M224 16L198 246M302 18L278 244M368 24L352 240" />
      </g>

      {/* Luminous Fortaleza route path */}
      <path
        d="M34 212C88 188 112 138 168 144C214 148 238 198 292 188C334 180 356 136 392 114"
        stroke="url(#jsbRouteTrail)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M34 212C88 188 112 138 168 144C214 148 238 198 292 188C334 180 356 136 392 114"
        stroke="#F7DC88"
        strokeOpacity="0.24"
        strokeWidth="12"
        strokeLinecap="round"
      />

      {/* Route pins */}
      <circle cx="96" cy="176" r="5" fill="#09090B" stroke="#E5B84B" strokeWidth="2.5" />
      <circle cx="350" cy="148" r="5.5" fill="#E5B84B" />
      <circle cx="350" cy="148" r="12" stroke="#E5B84B" strokeOpacity="0.32" strokeWidth="1.5" />

      {/* Speed streaks */}
      <g stroke="#E5B84B" strokeLinecap="round" opacity="0.65">
        <path d="M84 114H136" strokeWidth="2" />
        <path d="M68 128H126" strokeWidth="1.6" opacity="0.7" />
        <path d="M96 142H134" strokeWidth="1.4" opacity="0.5" />
      </g>

      {/* Stylized delivery motorcyclist */}
      <g transform="translate(132 56)">
        {/* Headlight beam */}
        <path d="M138 74L198 56L194 96L138 84Z" fill="#F5D67B" fillOpacity="0.14" />
        {/* Wheels */}
        <circle cx="38" cy="108" r="21" fill="#0D0D11" stroke="url(#jsbMotoBody)" strokeWidth="4.5" />
        <circle cx="38" cy="108" r="7" fill="#E5B84B" fillOpacity="0.4" />
        <circle cx="128" cy="108" r="21" fill="#0D0D11" stroke="url(#jsbMotoBody)" strokeWidth="4.5" />
        <circle cx="128" cy="108" r="7" fill="#E5B84B" fillOpacity="0.4" />
        {/* Delivery thermal box */}
        <rect x="8" y="42" width="38" height="34" rx="7" fill="#17171D" stroke="#E5B84B" strokeWidth="2.4" />
        <path d="M16 54H38M16 62H31" stroke="#E5B84B" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
        {/* Chassis & fairing */}
        <path
          d="M36 106L62 72H106L128 106M54 88H100L122 66L138 74L126 92"
          stroke="url(#jsbMotoBody)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Rider torso & helmet */}
        <path
          d="M64 70L80 42L108 54L120 66"
          stroke="#F7DC88"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="94" cy="28" r="12.5" fill="url(#jsbMotoBody)" />
        <path d="M97 24H105.5C105.5 28.5 103 31 98 31Z" fill="#09090B" />
      </g>
    </svg>
  );
}

function RegisterIllustration() {
  return (
    <svg className="jsb-auth-artwork-svg" viewBox="0 0 420 260" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="jsbAuthGlowReg" cx="46%" cy="44%" r="52%">
          <stop offset="0%" stopColor="#E5B84B" stopOpacity="0.26" />
          <stop offset="65%" stopColor="#E5B84B" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="jsbRadarSweep" x1="154" y1="36" x2="218" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5D67B" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#E5B84B" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      <rect width="420" height="260" fill="url(#jsbAuthGlowReg)" />

      {/* Subtle architectural map grid */}
      <g stroke="#FFFFFF" strokeOpacity="0.07" strokeWidth="1">
        <path d="M24 52L396 74M18 116L402 140M20 184L400 206" />
        <path d="M68 20L96 244M154 16L182 246M246 18L272 244M334 22L356 242" />
      </g>

      {/* Route radar rings */}
      <g transform="translate(152 104)">
        <circle r="76" stroke="#E5B84B" strokeOpacity="0.16" strokeWidth="1.2" />
        <circle r="54" stroke="#E5B84B" strokeOpacity="0.24" strokeWidth="1.2" />
        <circle r="32" stroke="#E5B84B" strokeOpacity="0.34" strokeWidth="1.2" />
        <path d="M0 0L52 -54A75 75 0 0 1 75 0Z" fill="url(#jsbRadarSweep)" />
        <line x1="0" y1="0" x2="52" y2="-54" stroke="#F7DC88" strokeWidth="2" strokeLinecap="round" />
        <circle r="6" fill="#E5B84B" />
        <circle r="13" stroke="#E5B84B" strokeOpacity="0.45" strokeWidth="1.5" />
      </g>

      {/* Glowing curved delivery path to parcel pin */}
      <path
        d="M52 214C108 192 148 192 186 154C218 122 252 104 282 126C306 144 300 174 328 182"
        stroke="#E5B84B"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M52 214C108 192 148 192 186 154C218 122 252 104 282 126C306 144 300 174 328 182"
        stroke="#F7DC88"
        strokeOpacity="0.22"
        strokeWidth="12"
        strokeLinecap="round"
      />

      {/* Golden Parcel Pin */}
      <g transform="translate(304 128)">
        <path
          d="M28 0C43.5 0 56 12.2 56 27.5C56 46 28 70 28 70C28 70 0 46 0 27.5C0 12.2 12.5 0 28 0Z"
          fill="#15151B"
          stroke="#E5B84B"
          strokeWidth="2.5"
        />
        {/* Isometric parcel cube */}
        <path d="M28 15L41 22V36L28 43L15 36V22L28 15Z" fill="#E5B84B" fillOpacity="0.2" stroke="#F7DC88" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M15 22L28 29L41 22M28 29V43" stroke="#F7DC88" strokeWidth="1.8" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function AuthSplitPage({ defaultMode }: { defaultMode?: AuthMode }) {
  const locale = useLocale();
  const { autenticado, entrarGoogle, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const normalizedPath = normalizePath(location.pathname);
  const credencial = (location.state as { credencial?: string } | null)?.credencial;
  const redirectTo = (location.state as { from?: string } | null)?.from || '/app';

  const routeMode: AuthMode | null =
    normalizedPath === '/cadastro' ? 'cadastro'
    : normalizedPath === '/login' ? 'login'
    : null;

  const [localMode, setLocalMode] = useState<AuthMode>(routeMode ?? defaultMode ?? 'login');

  useEffect(() => {
    if (routeMode) setLocalMode(routeMode);
  }, [routeMode]);

  const mode: AuthMode = credencial ? 'cadastro' : localMode;
  const isRegister = mode === 'cadastro';

  // Login form state
  const [loginErro, setLoginErro] = useState('');
  const [loginSenhaVisivel, setLoginSenhaVisivel] = useState(false);

  const {
    register: registerLogin,
    handleSubmit: handleLoginSubmit,
    watch: watchLogin,
    setValue: setLoginValue,
    formState: { errors: loginErrors, isSubmitting: isLoginSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', senha: '' },
  });

  const loginEmail = watchLogin('email');

  // Cadastro form state
  const [regForm, setRegForm] = useState({ nome: '', email: '', telefone: '', senha: '' });
  const [regSenhaVisivel, setRegSenhaVisivel] = useState(false);
  const [regBusy, setRegBusy] = useState(false);
  const [contaCriada, setContaCriada] = useState(false);
  const [regErro, setRegErro] = useState('');

  useEffect(() => {
    const titleKey = isRegister ? 'cliente.cadastro.criar.conta.como.cliente' : 'login.acesso.a.js.boy';
    document.title = `${message(titleKey)} | JS Boy`;
  }, [isRegister, locale]);

  if (autenticado && !isRegister) {
    return <Navigate to={redirectTo} replace />;
  }

  function switchMode(next: AuthMode) {
    if (credencial && next === 'login') return;
    setLocalMode(next);
    setLoginErro('');
    setRegErro('');
    if (next === 'login') setContaCriada(false);
    const targetPath = next === 'cadastro' ? '/cadastro' : '/login';
    if (normalizedPath !== targetPath) {
      navigate(targetPath, { state: next === 'login' ? { from: redirectTo } : undefined });
    }
  }

  async function onLoginSubmit(data: LoginFormData) {
    setLoginErro('');
    try {
      await login(formatEmailInput(data.email), data.senha);
      navigate(redirectTo, { replace: true });
    } catch (reason) {
      const error = extractApiError(reason, message('login.falha.de.conexao'));
      setLoginErro(error.status === 401 ? message('login.e.mail.ou.senha.invalidos') : error.message);
    }
  }

  async function onCadastroSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (regBusy || contaCriada) return;
    setRegBusy(true);
    setRegErro('');
    const cliente = { nome: regForm.nome.trim(), telefone: onlyDigits(regForm.telefone) };
    try {
      if (credencial) {
        await entrarGoogle(credencial, cliente);
        navigate('/portal', { replace: true });
      } else {
        await api.post('/auth/cadastro-cliente', {
          cliente: { ...cliente, email: formatEmailInput(regForm.email) },
          senha: regForm.senha,
        });
        setRegForm({ nome: '', email: '', telefone: '', senha: '' });
        setContaCriada(true);
      }
    } catch (reason) {
      setRegErro(apiErrorMessage(reason, message('cliente.cadastro.nao.foi.possivel.concluir.o.cadastro')));
    } finally {
      setRegBusy(false);
    }
  }

  const strength = evaluatePasswordStrength(regForm.senha);
  const strengthLabel =
    strength === 3 ? message('auth.split.senha.forca.forte')
    : strength === 2 ? message('auth.split.senha.forca.media')
    : strength === 1 ? message('auth.split.senha.forca.fraca')
    : '';

  return (
    <div className="sitePage jsb-page jsb-auth-page">
      <PublicHeader whatsappHref={businessConfig.whatsapp?.href} />

      <main className="jsb-auth-main" id="conteudo-principal" tabIndex={-1}>
        <div className="jsb-container jsb-auth-shell">
          <div className="jsb-auth-top-bar">
            <Link className="jsb-auth-home-link" to="/">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>{message('auth.split.voltar.site')}</span>
            </Link>
          </div>

          <section className={isRegister ? 'jsb-auth-stage is-register' : 'jsb-auth-stage'}>
            {/* Sliding Brand Showcase Panel (Left on Login -> glides to Right on Cadastro) */}
            <aside className="jsb-auth-showcase" aria-hidden="false">
              <div className="jsb-auth-showcase-brand">
                <BrandMotoMark size={36} />
                <span className="jsb-brand-wordmark">
                  <strong>JS BOY</strong>
                  <small>{message('site.entregas')}</small>
                </span>
              </div>

              <div className="jsb-auth-artwork-stage">
                <div className={isRegister ? 'jsb-auth-artwork-layer is-inactive' : 'jsb-auth-artwork-layer is-active'}>
                  <LoginIllustration />
                </div>
                <div className={isRegister ? 'jsb-auth-artwork-layer is-active' : 'jsb-auth-artwork-layer is-inactive'}>
                  <RegisterIllustration />
                </div>
              </div>

              <div className="jsb-auth-showcase-copy">
                {!isRegister ? (
                  <div className="jsb-auth-copy-pane" key="copy-login">
                    <h2>{message('auth.split.painel.novo.titulo')}</h2>
                    <p>{message('auth.split.painel.novo.descricao')}</p>
                    <button
                      type="button"
                      className="jsb-auth-switch-cta"
                      onClick={() => switchMode('cadastro')}
                    >
                      <span>{message('auth.split.painel.novo.cta')}</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <div className="jsb-auth-copy-pane" key="copy-register">
                    <h2>{message('auth.split.painel.existente.titulo')}</h2>
                    <p>{message('auth.split.painel.existente.descricao')}</p>
                    {!credencial && (
                      <button
                        type="button"
                        className="jsb-auth-switch-cta"
                        onClick={() => switchMode('login')}
                      >
                        <ArrowLeft size={16} aria-hidden="true" />
                        <span>{message('auth.split.painel.existente.cta')}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </aside>

            {/* Left slot: Cadastro form (visible when mode === 'cadastro') */}
            <div className={isRegister ? 'jsb-auth-slot jsb-auth-slot-left is-active' : 'jsb-auth-slot jsb-auth-slot-left'}>
              {isRegister && (
                <div className="jsb-auth-panel-inner">
                  {!credencial && (
                    <div
                      className="jsb-auth-segmented"
                      role="tablist"
                      aria-label={message('auth.split.tabs.aria')}
                    >
                      <span
                        className="jsb-auth-segmented-thumb"
                        aria-hidden="true"
                        style={{ transform: 'translateX(100%)' }}
                      />
                      <button
                        type="button"
                        role="tab"
                        aria-selected={false}
                        className="jsb-auth-segmented-tab"
                        onClick={() => switchMode('login')}
                      >
                        {message('auth.split.tab.login')}
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={true}
                        className="jsb-auth-segmented-tab is-active"
                        onClick={() => switchMode('cadastro')}
                      >
                        {message('auth.split.tab.cadastro')}
                      </button>
                    </div>
                  )}

                  <header className="jsb-auth-form-head">
                    <h1>{message('cliente.cadastro.criar.conta.como.cliente')}</h1>
                    <p className="jsb-auth-city-pill">
                      <MapPin size={13} aria-hidden="true" />
                      <span><strong>{message('cliente.cadastro.cidade')}</strong> Fortaleza, CE</span>
                    </p>
                  </header>

                  {!contaCriada && !credencial && (
                    <p className="authIntro jsb-auth-intro">{message('cliente.cadastro.beneficio.portal')}</p>
                  )}

                  {contaCriada ? (
                    <div className="jsb-auth-success">
                      <p className="registrationFeedback" role="status">{message('cliente.cadastro.conta.criada')}</p>
                      <p className="registrationHelp">
                        <Link to="/login" onClick={() => setLocalMode('login')}>
                          {message('cliente.cadastro.entrar.na.conta')}
                        </Link>
                      </p>
                    </div>
                  ) : (
                    <form className="clientRegistrationForm jsb-auth-form" onSubmit={onCadastroSubmit}>
                      <label className="registrationWide">
                        <span>{message('cliente.cadastro.nome')}</span>
                        <input
                          name="nome"
                          autoComplete="name"
                          required
                          maxLength={140}
                          disabled={regBusy}
                          value={regForm.nome}
                          onChange={(e) => setRegForm({ ...regForm, nome: e.target.value })}
                        />
                      </label>

                      {!credencial && (
                        <label>
                          <span>{message('cliente.cadastro.e.mail')}</span>
                          <input
                            name="email"
                            type="email"
                            autoComplete="email"
                            placeholder={message('comum.email.exemplo')}
                            required
                            maxLength={180}
                            disabled={regBusy}
                            value={regForm.email}
                            onChange={(e) => setRegForm({ ...regForm, email: formatEmailInput(e.target.value) })}
                          />
                        </label>
                      )}

                      <label className={credencial ? 'registrationWide' : undefined}>
                        <span>{message('cliente.cadastro.telefone')}</span>
                        <input
                          name="telefone"
                          type="tel"
                          autoComplete="tel"
                          required
                          maxLength={30}
                          pattern="(?:\D*[0-9]){10,15}\D*"
                          placeholder="(85) 99999-9999"
                          disabled={regBusy}
                          value={regForm.telefone}
                          onChange={(e) => setRegForm({ ...regForm, telefone: e.target.value })}
                          onBlur={() => {
                            const telefone = onlyDigits(regForm.telefone);
                            if (telefone.length === 10 || telefone.length === 11) {
                              setRegForm((atual) => ({ ...atual, telefone: formatPhone(telefone) }));
                            }
                          }}
                        />
                      </label>

                      {!credencial && (
                        <div className="registrationPassword registrationWide">
                          <label htmlFor="cadastro-senha">{message('cliente.cadastro.senha')}</label>
                          <span className="passwordInputWrap">
                            <input
                              id="cadastro-senha"
                              name="senha"
                              type={regSenhaVisivel ? 'text' : 'password'}
                              autoComplete="new-password"
                              required
                              minLength={12}
                              maxLength={72}
                              pattern="(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9]).{12,72}"
                              disabled={regBusy}
                              aria-describedby="requisitos-cadastro-senha"
                              value={regForm.senha}
                              onChange={(e) => setRegForm({ ...regForm, senha: e.target.value })}
                            />
                            <button
                              className="passwordVisibilityButton"
                              type="button"
                              aria-label={message(regSenhaVisivel ? 'cliente.cadastro.ocultar.senha' : 'cliente.cadastro.mostrar.senha')}
                              aria-pressed={regSenhaVisivel}
                              onClick={() => setRegSenhaVisivel((visivel) => !visivel)}
                            >
                              {regSenhaVisivel ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                            </button>
                          </span>
                          <div className="jsb-strength-meter" aria-hidden="true">
                            <span className={strength >= 1 ? `is-on level-${strength}` : ''} />
                            <span className={strength >= 2 ? `is-on level-${strength}` : ''} />
                            <span className={strength >= 3 ? `is-on level-${strength}` : ''} />
                            {strengthLabel && <em className={`level-${strength}`}>{strengthLabel}</em>}
                          </div>
                          <small id="requisitos-cadastro-senha">{message('cliente.cadastro.requisitos.senha')}</small>
                        </div>
                      )}

                      {regErro && <p className="registrationFeedback registrationWide" role="alert">{regErro}</p>}

                      <button className="jsb-auth-submit registrationWide" type="submit" disabled={regBusy}>
                        {regBusy ? message('comum.enviando') : message('cliente.cadastro.criar.conta.de.cliente')}
                      </button>
                    </form>
                  )}

                  {!contaCriada && !credencial && (
                    <div className="authAlternate jsb-auth-alternate">
                      <p>
                        {message('cliente.cadastro.ja.tem.conta')}{' '}
                        <Link to="/login" onClick={() => setLocalMode('login')}>
                          {message('cliente.cadastro.entrar.na.conta')}
                        </Link>
                      </p>
                      <p>
                        <Link to="/#contato">{message('site.publico.orcamento.sem.cadastro')}</Link>
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right slot: Login form (visible when mode === 'login') */}
            <div className={!isRegister ? 'jsb-auth-slot jsb-auth-slot-right is-active' : 'jsb-auth-slot jsb-auth-slot-right'}>
              {!isRegister && (
                <div className="jsb-auth-panel-inner">
                  <div
                    className="jsb-auth-segmented"
                    role="tablist"
                    aria-label={message('auth.split.tabs.aria')}
                  >
                    <span
                      className="jsb-auth-segmented-thumb"
                      aria-hidden="true"
                      style={{ transform: 'translateX(0%)' }}
                    />
                    <button
                      type="button"
                      role="tab"
                      aria-selected={true}
                      className="jsb-auth-segmented-tab is-active"
                      onClick={() => switchMode('login')}
                    >
                      {message('auth.split.tab.login')}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={false}
                      className="jsb-auth-segmented-tab"
                      onClick={() => switchMode('cadastro')}
                    >
                      {message('auth.split.tab.cadastro')}
                    </button>
                  </div>

                  <header className="jsb-auth-form-head">
                    <h1>{message('login.acesso.a.js.boy')}</h1>
                    <p className="jsb-auth-intro">{message('auth.split.login.subtitulo')}</p>
                  </header>

                  <form className="clientLoginForm jsb-auth-form" onSubmit={handleLoginSubmit(onLoginSubmit)} noValidate>
                    <label>
                      <span>{message('login.e.mail')}</span>
                      <input
                        {...registerLogin('email')}
                        type="email"
                        inputMode="email"
                        autoComplete="username"
                        placeholder={message('comum.email.exemplo')}
                        value={loginEmail}
                        aria-invalid={Boolean(loginErrors.email)}
                        onChange={(event) =>
                          setLoginValue('email', formatEmailInput(event.target.value), {
                            shouldDirty: true,
                            shouldValidate: true,
                          })
                        }
                      />
                      {loginErrors.email ? <span className="fieldError">{message(loginErrors.email.message || '')}</span> : null}
                    </label>

                    <div className="clientLoginField">
                      <label htmlFor="login-password">{message('login.senha')}</label>
                      <span className="passwordInputWrap">
                        <input
                          id="login-password"
                          type={loginSenhaVisivel ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder={message('login.digite.sua.senha')}
                          aria-invalid={Boolean(loginErrors.senha)}
                          {...registerLogin('senha')}
                        />
                        <button
                          className="passwordVisibilityButton"
                          type="button"
                          aria-label={loginSenhaVisivel ? message('login.ocultar.senha') : message('login.mostrar.senha')}
                          title={loginSenhaVisivel ? message('login.ocultar.senha') : message('login.mostrar.senha')}
                          aria-pressed={loginSenhaVisivel}
                          onClick={() => setLoginSenhaVisivel((visivel) => !visivel)}
                        >
                          {loginSenhaVisivel ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                        </button>
                      </span>
                      {loginErrors.senha ? <span className="fieldError">{message(loginErrors.senha.message || '')}</span> : null}
                      <Link className="forgotPasswordLink" to="/esqueci-senha">{message('login.esqueci.minha.senha')}</Link>
                    </div>

                    {loginErro ? <p className="errorMessage" role="alert">{loginErro}</p> : null}

                    <button className="jsb-auth-submit" type="submit" disabled={isLoginSubmitting}>
                      {isLoginSubmitting ? message('comum.entrando') : message('login.entrar')}
                    </button>
                  </form>

                  {import.meta.env.VITE_GOOGLE_CLIENT_ID && (
                    <div className="loginAlternatives">
                      <div className="loginDivider" aria-hidden="true"><span>{message('login.ou')}</span></div>
                      <div className="googleLoginSlot">
                        <GoogleLoginButton
                          onCredential={(cred) => {
                            void entrarGoogle(cred)
                              .then(() => navigate(redirectTo, { replace: true }))
                              .catch((r) => {
                                if (r?.response?.data?.code === 'GOOGLE_CADASTRO_NECESSARIO') {
                                  navigate('/cadastro', { state: { credencial: cred } });
                                } else {
                                  setLoginErro(apiErrorMessage(r, message('login.nao.foi.possivel.entrar.com.google')));
                                }
                              });
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="authAlternate jsb-auth-alternate">
                    <p>
                      {message('login.primeiro.acesso')}{' '}
                      <Link to="/cadastro" onClick={() => setLocalMode('cadastro')}>
                        {message('cliente.cadastro.criar.conta.como.cliente')}
                      </Link>
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
