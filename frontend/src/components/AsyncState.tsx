import { message, useLocale } from '../i18n';
import { AlertTriangle, CheckCircle2, Inbox, LoaderCircle, RotateCcw } from 'lucide-react';
import { ReactNode, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { DialogSurface } from './Modal';

export function LoadingState({ label = message("estado.carregando") }: { label?: string }) {
  useLocale();
  return (
    <div className="asyncState" role="status" aria-live="polite">
      <LoaderCircle className="spin" size={24} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; action?: ReactNode; description?: string }) {
  useLocale();
  return (
    <div className="asyncState">
      <Inbox size={26} aria-hidden="true" />
      <strong>{title}</strong>
      {description ? <span>{description}</span> : null}
      {action}
    </div>
  );
}

export function ErrorState({
  message: errorMessage,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  useLocale();
  return (
    <div className="asyncState error" role="alert">
      <AlertTriangle size={25} aria-hidden="true" />
      <strong>{message("estado.algo.deu.errado")}</strong>
      <span>{errorMessage}</span>
      {onRetry ? (
        <button className="secondaryButton" type="button" onClick={onRetry}>
          <RotateCcw size={16} aria-hidden="true" /> {message("estado.tentar.novamente")} </button>
      ) : null}
    </div>
  );
}

export function FeedbackMessage({
  tone,
  children,
}: {
  tone: 'success' | 'error';
  children: ReactNode;
}) {
  useLocale();
  return (
    <div className={`feedbackMessage ${tone}`} role={tone === 'error' ? 'alert' : 'status'} aria-live="polite">
      {tone === 'success' ? <CheckCircle2 size={18} aria-hidden="true" /> : <AlertTriangle size={18} aria-hidden="true" />}
      <span>{children}</span>
    </div>
  );
}

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  holdToConfirm?: boolean;
  busy?: boolean;
  error?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

const holdDuration = 1600;

function HoldConfirmButton({ label, disabled, onConfirm }: {
  label: string; disabled: boolean; onConfirm: () => void;
}) {
  const hintId = useId();
  const [holding, setHolding] = useState(false);
  const [keyboardReady, setKeyboardReady] = useState(false);
  const timer = useRef<number | null>(null);
  const confirm = useRef(onConfirm);
  confirm.current = onConfirm;
  const cancelHold = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  }, []);

  useLayoutEffect(() => {
    if (disabled) {
      cancelHold();
      setKeyboardReady(false);
    }
  }, [cancelHold, disabled]);

  useEffect(() => {
    const onVisibility = () => { if (document.hidden) cancelHold(); };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', cancelHold);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', cancelHold);
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, [cancelHold]);

  return <>
    <button type="button" className="dangerButton holdConfirmButton" aria-describedby={hintId}
      data-holding={holding || undefined} disabled={disabled}
      onPointerDown={event => {
        if (disabled || event.button !== 0 || !event.isPrimary || timer.current !== null) return;
        setKeyboardReady(false);
        setHolding(true);
        timer.current = window.setTimeout(() => {
          timer.current = null;
          setHolding(false);
          confirm.current();
        }, holdDuration);
      }}
      onPointerMove={event => {
        if (timer.current === null) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) cancelHold();
      }}
      onPointerUp={cancelHold} onPointerCancel={cancelHold} onPointerLeave={cancelHold}
      onBlur={() => { cancelHold(); setKeyboardReady(false); }}
      onKeyDown={event => {
        if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
      }}
      onClick={event => {
        if (event.detail !== 0) return;
        if (keyboardReady) {
          setKeyboardReady(false);
          confirm.current();
        } else {
          setKeyboardReady(true);
        }
      }}
    >{keyboardReady ? message('estado.confirmar.de.novo') : label}</button>
    <p className="holdConfirmHint" id={hintId} role="status">
      {message(keyboardReady ? 'estado.pressione.de.novo' : 'estado.segurando.confirmacao')}
    </p>
  </>;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = message("estado.confirmar"),
  danger = false,
  holdToConfirm = false,
  busy = false,
  error,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useLocale();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  return (
    <DialogSurface open={open} onClose={() => { if (!busy) onCancel(); }} labelId={titleId}
      descriptionId={descriptionId} initialFocus={cancelRef} className="confirmDialog">
      <h2 id={titleId}>{title}</h2>
      <p id={descriptionId}>{description}</p>
      {error && <FeedbackMessage tone="error">{error}</FeedbackMessage>}
      <div className="confirmActions">
        <button ref={cancelRef} className="secondaryButton" type="button" onClick={onCancel} disabled={busy}>
          {message("estado.voltar")}
        </button>
        {holdToConfirm ? (
          <HoldConfirmButton label={busy ? message('comum.processando') : confirmLabel}
            disabled={!open || busy} onConfirm={onConfirm} />
        ) : (
          <button className={danger ? 'dangerButton' : 'primaryButton'} type="button" onClick={onConfirm} disabled={busy}>
            {busy ? message('comum.processando') : confirmLabel}
          </button>
        )}
      </div>
    </DialogSurface>
  );
}
