import { Check, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { domainLabel } from '../i18n/domain';
import type { StatusEntrega } from '../types';

export function FilterChips({ label, options, value, onChange }: {
  label: string; options: [string, string][]; value: string; onChange: (next: string) => void;
}) {
  return <div className="clientChips" role="group" aria-label={label}>
    {options.map(([id, text]) => <button type="button" key={id} aria-pressed={value === id}
      onClick={() => onChange(id)}>{text}</button>)}
  </div>;
}

export function SearchInput({ label, placeholder, value, onChange }: {
  label: string; placeholder: string; value: string; onChange: (next: string) => void;
}) {
  return <label className="clientSearch"><Search size={18} aria-hidden />
    <input type="search" aria-label={label} placeholder={placeholder} value={value}
      onChange={event => onChange(event.target.value)} />
  </label>;
}

const steps: StatusEntrega[] = ['SOLICITADA', 'CONFIRMADA', 'COLETADA', 'EM_ROTA', 'ENTREGUE'];

export function StatusTimeline({ status }: { status: StatusEntrega }) {
  const position = ['AGENDADA', 'AGUARDANDO_ENTREGADOR', 'ENTREGADOR_DESIGNADO'].includes(status)
    ? 1 : steps.indexOf(status);
  if (position < 0) return null;
  return <ol className="clientSteps" aria-label={domainLabel(status)}>
    {steps.map((step, i) => <li key={step} aria-current={position === i ? 'step' : undefined}
      className={position >= i ? 'reached' : ''}>
      <i>{position >= i && <Check size={14} aria-hidden />}</i>{domainLabel(step)}
    </li>)}
  </ol>;
}

export function Counter({ value }: { value: number }) {
  const [count, setCount] = useState(value);
  useEffect(() => {
    if (value <= 1 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setCount(value);
      return;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(tick);
    function tick(time: number) {
      const progress = Math.min(1, Math.max(0, (time - start) / 270));
      setCount(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span aria-label={String(value)}>{count}</span>;
}
