import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CircleCheck, X } from 'lucide-react';
import { message, useLocale } from '../i18n';
import { emitToast, subscribeToast, ToastType } from '../services/toastBus';

type Toast = { id: number; message: string; type: ToastType };

type ToastContextValue = {
  showToast: (message: string, type?: ToastType) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);
let nextId = 0;
const visibleMs = 5000;
const exitMs = 200;

function ToastNotice({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  useLocale();
  const remaining = useRef(visibleMs);
  const previousFocus = useRef<HTMLElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const [closing, setClosing] = useState(false);
  const paused = hovered || focused || hidden;

  useEffect(() => {
    const update = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  useEffect(() => {
    if (closing || paused) return;
    const started = performance.now();
    const timer = window.setTimeout(() => setClosing(true), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (performance.now() - started));
    };
  }, [closing, paused]);

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => onDismiss(toast.id), exitMs);
    return () => window.clearTimeout(timer);
  }, [closing, onDismiss, toast.id]);

  return <div className={`toast toast-${toast.type}`} data-closing={closing || undefined}
    aria-hidden={closing || undefined}
    onPointerEnter={event => { if (event.pointerType !== 'touch') setHovered(true); }}
    onPointerLeave={() => setHovered(false)}
    onFocus={event => {
      previousFocus.current = event.relatedTarget instanceof HTMLElement ? event.relatedTarget : null;
      setFocused(true);
    }}
    onBlur={() => setFocused(false)}>
    {toast.type === 'success' && <CircleCheck size={20} aria-hidden /> }
    <span>{toast.message}</span>
    <button type="button" className="toastDismiss" disabled={closing} aria-label={message('estado.fechar.aviso')}
      onClick={event => {
        if (event.currentTarget === document.activeElement && previousFocus.current?.isConnected) {
          previousFocus.current.focus();
        }
        setClosing(true);
      }}><X aria-hidden="true" size={17} /></button>
  </div>;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = nextId++;
    setToasts(current => current.some(toast => toast.message === message && toast.type === type)
      ? current : [...current, { id, message, type }]);
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts(current => current.filter(toast => toast.id !== id));
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToast(showToast);
    return () => {
      unsubscribe();
    };
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="toastStack" aria-live="polite">
        {toasts.map((toast) => (
          <ToastNotice key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error('useToast deve ser usado dentro de ToastProvider');
  }

  return context;
}

export { emitToast };
