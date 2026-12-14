import { message, useLocale } from '../i18n';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import type { MutableRefObject } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { api } from '../services/api';
import { formatEmailInput, formatPhone, onlyDigits } from '../utils/inputMasks';

const getContactSchema = () => (z.object({
  nome: z.string().trim().min(2, message("contato.formulario.informe.seu.nome")).max(120, message("contato.formulario.use.no.maximo.120.caracteres")),
  empresa: z.string().trim().max(120, message("contato.formulario.use.no.maximo.120.caracteres")).optional(),
  email: z.string().trim().email(message("contato.formulario.informe.um.e.mail.valido")).max(180),
  telefone: z.string().trim().refine(value => /^\d{10,15}$/.test(onlyDigits(value)), message("contato.formulario.informe.um.telefone.valido")),
  mensagem: z.string().trim().min(10, message("contato.formulario.conte.um.pouco.mais.sobre.a.necessidade")).max(2000, message("contato.formulario.use.no.maximo.2.000.caracteres")),
  website: z.string().max(0),
}));

export type ContactFormData = z.infer<ReturnType<typeof getContactSchema>>;
export type ContactDraft = MutableRefObject<ContactFormData | null>;

type ContactResponse = {
  id?: string;
  protocolo?: string;
};

const emptyForm: ContactFormData = {
  nome: '',
  empresa: '',
  email: '',
  telefone: '',
  mensagem: '',
  website: '',
};

export function ContactForm({ draft }: { draft?: ContactDraft }) {
  useLocale();
  const [confirmation, setConfirmation] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [hasCompanyDraft] = useState(() => Boolean(draft?.current?.empresa));
  const {
    register,
    handleSubmit,
    reset,
    subscribe,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormData>({
    resolver: zodResolver(getContactSchema()),
    defaultValues: draft?.current ?? emptyForm,
  });

  useEffect(() => {
    if (!draft) return;
    return subscribe({
      formState: { values: true },
      callback: ({ values }) => { draft.current = values; },
    });
  }, [draft, subscribe]);

  const email = watch('email');
  const telefone = watch('telefone');

  async function onSubmit(data: ContactFormData) {
    setSubmitError('');
    setConfirmation('');

    try {
      const response = await api.post<ContactResponse>('/public/contatos', { ...data, email: formatEmailInput(data.email), telefone: onlyDigits(data.telefone) });
      const reference = response.data.protocolo || response.data.id;
      setConfirmation(reference
        ? message("contato.formulario.solicitacao.recebida.protocolo.value", { value1: reference })
        : message("contato.formulario.solicitacao.recebida.a.js.boy.retornara.pelos.dados.informados"));
      reset(emptyForm);
      if (draft) draft.current = null;
    } catch {
      setSubmitError(message("contato.formulario.nao.foi.possivel.enviar.agora.revise.os.dados.e.tente.novamente"));
    }
  }

  return (
    <form id="contact-form" className="quoteForm" aria-label={message('site.publico.orcamento')} onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="quoteDetails">
        <label htmlFor="quote-delivery-details">{message('site.publico.contato.detalhes')}</label>
        <p id="quote-delivery-help">{message('site.publico.contato.detalhes.ajuda')}</p>
        <textarea id="quote-delivery-details" rows={3} aria-required="true" aria-invalid={Boolean(errors.mensagem)}
          aria-describedby={errors.mensagem ? 'quote-delivery-help quote-delivery-error' : 'quote-delivery-help'}
          {...register('mensagem')} />
        {errors.mensagem && <span className="fieldError" id="quote-delivery-error">{errors.mensagem.message}</span>}
      </div>

      <label>
        {message("contato.formulario.nome")} <input autoComplete="name" aria-required="true" aria-invalid={Boolean(errors.nome)} {...register('nome')} />
        {errors.nome ? <span className="fieldError">{errors.nome.message}</span> : null}
      </label>
      <div className="formRow">
        <label>
          {message("contato.formulario.e.mail")} <input {...register('email')} type="email" inputMode="email" autoComplete="email" placeholder={message("comum.email.exemplo")} value={email} aria-required="true" aria-invalid={Boolean(errors.email)} onChange={(event) => setValue('email', formatEmailInput(event.target.value), { shouldDirty: true, shouldValidate: true })} />
          {errors.email ? <span className="fieldError">{errors.email.message}</span> : null}
        </label>
        <label>
          {message("contato.formulario.telefone")} <input {...register('telefone')} type="tel" inputMode="tel" autoComplete="tel" maxLength={15} placeholder="(00) 00000-0000" value={telefone} aria-required="true" aria-invalid={Boolean(errors.telefone)} onChange={(event) => setValue('telefone', formatPhone(event.target.value), { shouldDirty: true, shouldValidate: true })} />
          {errors.telefone ? <span className="fieldError">{errors.telefone.message}</span> : null}
        </label>
      </div>
      <details className="quoteCompany" open={hasCompanyDraft}>
        <summary>{message('site.publico.contato.adicionar.empresa')} <span className="optionalLabel">{message('contato.formulario.opcional')}</span></summary>
        <label>
          {message('contato.formulario.empresa')}
          <input autoComplete="organization" maxLength={120} aria-invalid={Boolean(errors.empresa)} {...register('empresa')} />
          {errors.empresa ? <span className="fieldError">{errors.empresa.message}</span> : null}
        </label>
      </details>

      <div className="honeypotField" aria-hidden="true">
        <label>
          {message("contato.formulario.site")} <input tabIndex={-1} autoComplete="off" {...register('website')} />
        </label>
      </div>

      {submitError ? <p className="errorMessage" role="alert">{submitError}</p> : null}
      {confirmation ? <p className="successMessage" role="status">{confirmation}</p> : null}
      <p className="contactPrivacy">{message('site.publico.contato.privacidade')} <Link to="/politica-de-privacidade">{message('site.politica.de.privacidade')}</Link></p>
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? message('comum.enviando') : message('site.publico.contato.enviar.orcamento')}
      </button>
    </form>
  );
}
