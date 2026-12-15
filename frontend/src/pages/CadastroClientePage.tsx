import { FormEvent, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { message, useLocale } from '../i18n';
import { api } from '../services/api';
import { apiErrorMessage } from '../services/apiError';
import { formatEmailInput, formatPhone, onlyDigits } from '../utils/inputMasks';
import { businessConfig } from '../config/business';
import { PublicHeader, SiteFooter } from './LandingPage';

export function CadastroClientePage() {
  useLocale();
  const [form, setForm] = useState({ nome: '', email: '', telefone: '', senha: '' });
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [contaCriada, setContaCriada] = useState(false);
  const [erro, setErro] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const { entrarGoogle } = useAuth();
  const credencial = (location.state as { credencial?: string } | null)?.credencial;

  async function cadastrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || contaCriada) return;
    setBusy(true);
    setErro('');
    const cliente = { nome: form.nome.trim(), telefone: onlyDigits(form.telefone) };
    try {
      if (credencial) {
        await entrarGoogle(credencial, cliente);
        navigate('/portal', { replace: true });
      } else {
        await api.post('/auth/cadastro-cliente', {
          cliente: { ...cliente, email: formatEmailInput(form.email) },
          senha: form.senha,
        });
        setForm({ nome: '', email: '', telefone: '', senha: '' });
        setContaCriada(true);
      }
    } catch (reason) {
      setErro(apiErrorMessage(reason, message('cliente.cadastro.nao.foi.possivel.concluir.o.cadastro')));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="sitePage">
      <PublicHeader whatsappHref={businessConfig.whatsapp?.href} />
      <main className="clientArea clientRegistrationArea" id="conteudo-principal" tabIndex={-1}>
        <div className="siteContainer">
          <h1>{message('cliente.cadastro.criar.conta.como.cliente')}</h1>
          <section className="clientLoginCard clientRegistrationCard">
            {!contaCriada && !credencial && <p className="authIntro">{message('cliente.cadastro.beneficio.portal')}</p>}
            {contaCriada ? (
              <>
                <p className="registrationFeedback" role="status">{message('cliente.cadastro.conta.criada')}</p>
                <p className="registrationHelp">
                  <Link to="/login">{message('cliente.cadastro.entrar.na.conta')}</Link>
                </p>
              </>
            ) : (
              <form className="clientRegistrationForm" onSubmit={cadastrar}>
                <label className="registrationWide">
                  {message('cliente.cadastro.nome')}
                  <input name="nome" autoComplete="name" required maxLength={140} disabled={busy}
                    value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} />
                </label>
                {!credencial && (
                  <label>
                    {message('cliente.cadastro.e.mail')}
                    <input name="email" type="email" autoComplete="email" required maxLength={180} disabled={busy}
                      value={form.email} onChange={e => setForm({ ...form, email: formatEmailInput(e.target.value) })} />
                  </label>
                )}
                <label className={credencial ? 'registrationWide' : undefined}>
                  {message('cliente.cadastro.telefone')}
                  <input name="telefone" type="tel" autoComplete="tel" required maxLength={30}
                    pattern="(?:\D*[0-9]){10,15}\D*" placeholder="(85) 99999-9999" disabled={busy}
                    value={form.telefone} onChange={e => setForm({ ...form, telefone: e.target.value })}
                    onBlur={() => {
                      const telefone = onlyDigits(form.telefone);
                      if (telefone.length === 10 || telefone.length === 11) {
                        setForm(atual => ({ ...atual, telefone: formatPhone(telefone) }));
                      }
                    }} />
                </label>
                <p className="registrationCity registrationWide">
                  <strong>{message('cliente.cadastro.cidade')}</strong> Fortaleza, CE
                </p>
                {!credencial && (
                  <div className="registrationPassword registrationWide">
                    <label htmlFor="cadastro-senha">{message('cliente.cadastro.senha')}</label>
                    <span className="passwordInputWrap">
                      <input id="cadastro-senha" name="senha" type={senhaVisivel ? 'text' : 'password'}
                        autoComplete="new-password" required minLength={12} maxLength={72}
                        pattern="(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9]).{12,72}" disabled={busy}
                        aria-describedby="requisitos-cadastro-senha" value={form.senha}
                        onChange={e => setForm({ ...form, senha: e.target.value })} />
                      <button className="passwordVisibilityButton" type="button"
                        aria-label={message(senhaVisivel ? 'cliente.cadastro.ocultar.senha' : 'cliente.cadastro.mostrar.senha')}
                        aria-pressed={senhaVisivel}
                        onClick={() => setSenhaVisivel(visivel => !visivel)}>
                        {senhaVisivel ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                      </button>
                    </span>
                    <small id="requisitos-cadastro-senha">{message('cliente.cadastro.requisitos.senha')}</small>
                  </div>
                )}
                {erro && <p className="registrationFeedback registrationWide" role="alert">{erro}</p>}
                <button className="primaryButton registrationWide" type="submit" disabled={busy}>
                  {busy ? message('comum.enviando') : message('cliente.cadastro.criar.conta.de.cliente')}
                </button>
              </form>
            )}
            {!contaCriada && !credencial && (
              <div className="authAlternate">
                <p>
                  {message('cliente.cadastro.ja.tem.conta')}{' '}
                  <Link to="/login">{message('cliente.cadastro.entrar.na.conta')}</Link>
                </p>
                <p><Link to="/contato">{message('site.publico.orcamento.sem.cadastro')}</Link></p>
              </div>
            )}
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
