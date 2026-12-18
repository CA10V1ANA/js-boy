import { message, useLocale } from '../i18n';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Check } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import axios from 'axios';
import { api } from '../services/api';
import { formatEmailInput } from '../utils/inputMasks';
import { PublicHeader, SiteFooter } from './LandingPage';

const getSchema = () => (z.object({ email: z.string().email(message("senha.recuperar.informe.um.e.mail.valido")) }));
type FormData = z.infer<ReturnType<typeof getSchema>>;

export function EsqueciSenhaPage() {
  useLocale();
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState('');

  const {
    register, handleSubmit, watch, setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(getSchema()),
    defaultValues: { email: '' },
  });

  const email = watch('email');

  async function onSubmit(data: FormData) {
    setErro('');
    try {
      await api.post('/auth/password/request', { email: formatEmailInput(data.email) });
    } catch (reason) {
      if (axios.isAxiosError(reason) && reason.response?.status === 429) {
        setErro(message("senha.recuperar.muitas.tentativas.aguarde.alguns.minutos"));
        return;
      }
      setErro(message('senha.recuperar.falha.ao.registrar'));
      return;
    }
    setEnviado(true);
  }

  return <RecuperacaoLayout>
    {enviado ? (
      <div className="passwordRecoverySuccess" role="status">
        <span className="passwordRecoverySuccessIcon" aria-hidden="true"><Check size={25} /></span>
        <div className="passwordRecoverySuccessCopy">
          <h2>{message('senha.recuperar.pedido.recebido')}</h2>
          <p>{message('senha.recuperar.equipe.analisa.pedido')}</p>
          <p>{message('recuperacao.orientacao')}</p>
        </div>
        <Link to="/redefinir-senha">{message('recuperacao.tenho.codigo')}</Link>
        <VoltarLogin />
      </div>
    ) : (
      <form className="clientLoginForm passwordRecoveryForm" onSubmit={handleSubmit(onSubmit)} noValidate>
        <p className="passwordRecoveryIntro">{message('senha.recuperar.instrucao')}</p>
        <label>
          {message('senha.recuperar.e.mail')}
          <input {...register('email')} type="email" inputMode="email" autoComplete="username"
            placeholder={message('comum.email.exemplo')} aria-invalid={Boolean(errors.email)}
            value={email} onChange={event => setValue('email', formatEmailInput(event.target.value), {
              shouldDirty: true, shouldValidate: true,
            })} />
          {errors.email && <span className="fieldError">{errors.email.message}</span>}
        </label>
        {erro && <p className="errorMessage" role="alert">{erro}</p>}
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? message('comum.enviando') : message('senha.recuperar.solicitar.ajuda')}
        </button>
        <Link to="/redefinir-senha">{message('recuperacao.tenho.codigo')}</Link>
        <VoltarLogin />
      </form>
    )}
  </RecuperacaoLayout>;
}

function VoltarLogin() {
  return <Link to="/login" className="authBackLink">
    <ArrowLeft size={16} aria-hidden="true" /> {message('senha.recuperar.voltar.ao.login')}
  </Link>;
}

export function RedefinirSenhaPage() {
  useLocale();
  const [salvando, setSalvando] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const [erro, setErro] = useState('');

  async function concluir(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (salvando) return;
    const dados = new FormData(event.currentTarget);
    const token = String(dados.get('token')).trim();
    const novaSenha = String(dados.get('senha'));
    if (novaSenha !== dados.get('confirmacao')) return setErro(message('recuperacao.diferentes'));
    if (new TextEncoder().encode(novaSenha).length > 72) return setErro(message('solicitacoes.acesso.senha.limite'));
    setSalvando(true);
    setErro('');
    try {
      await api.post('/auth/password/reset', { token, novaSenha });
      setConcluido(true);
    } catch (error) {
      const status = axios.isAxiosError(error) && error.response?.status;
      setErro(message(status === 429 ? 'senha.recuperar.muitas.tentativas.aguarde.alguns.minutos'
        : status === 400 ? 'recuperacao.invalido' : 'recuperacao.falha'));
    } finally {
      setSalvando(false);
    }
  }

  return <RecuperacaoLayout>
    {concluido ? (
      <div className="passwordRecoverySuccess" role="status">
        <p>{message('recuperacao.sucesso')}</p>
        <VoltarLogin />
      </div>
    ) : (
      <form className="clientLoginForm passwordRecoveryForm" onSubmit={concluir}>
        <p className="passwordRecoveryIntro">{message('recuperacao.instrucao')}</p>
        <label>{message('recuperacao.codigo')}
          <input name="token" autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} maxLength={128} required />
        </label>
        <label>{message('conta.seguranca.nova.senha')}
          <input type="password" name="senha" autoComplete="new-password" minLength={12} maxLength={72}
            pattern="(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9]).{12,72}" aria-describedby="requisitos" required />
        </label>
        <p id="requisitos" className="passwordRecoveryIntro">{message('cliente.cadastro.requisitos.senha')}</p>
        <label>{message('recuperacao.confirmar')}
          <input type="password" name="confirmacao" autoComplete="new-password" maxLength={72} required />
        </label>
        {erro && <p className="errorMessage" role="alert">{erro}</p>}
        <button type="submit" disabled={salvando}>{message(salvando ? 'comum.salvando' : 'recuperacao.salvar')}</button>
        <Link to="/esqueci-senha">{message('recuperacao.novo')}</Link>
        <VoltarLogin />
      </form>
    )}
  </RecuperacaoLayout>;
}

function RecuperacaoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="sitePage jsb-page jsb-auth-page jsb-recovery-page">
      <PublicHeader />
      <main className="clientArea jsb-auth-main" id="conteudo-principal" tabIndex={-1}>
        <div className="siteContainer">
          <h1>{message("senha.recuperar.recuperar.senha")}</h1>
          <section className="clientLoginCard passwordRecoveryCard">
            {children}
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
