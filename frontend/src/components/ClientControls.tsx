import { message } from '../i18n';
import { Check, Search } from 'lucide-react';
import { Fragment, useEffect, useState } from 'react';
import { domainLabel } from '../i18n/domain';
import type { StatusEntrega } from '../types';

export function FilterChips({ label, options, value, onChange }: {
  label: string; options: [string, string][]; value: string; onChange: (next: string) => void;
}) {
  return <div className="chips" role="group" aria-label={label}>
    {options.map(([id, text]) => <button type="button" key={id} className={value === id ? "chip on" : "chip"} aria-pressed={value === id}
      onClick={() => onChange(id)}>{text}</button>)}
  </div>;
}

export function SearchInput({ label, placeholder, value, onChange }: {
  label: string; placeholder: string; value: string; onChange: (next: string) => void;
}) {
  return <label className="search"><Search size={18} aria-hidden />
    <input type="search" aria-label={label} placeholder={placeholder} value={value}
      onChange={event => onChange(event.target.value)} />
  </label>;
}

const steps: StatusEntrega[] = ['SOLICITADA', 'CONFIRMADA', 'COLETADA', 'EM_ROTA', 'ENTREGUE'];

export function StatusTimeline({ status, mini = false }: { status: StatusEntrega; mini?: boolean }) {
  const position = ['AGENDADA', 'AGUARDANDO_ENTREGADOR', 'ENTREGADOR_DESIGNADO'].includes(status)
    ? 1 : steps.indexOf(status);
  if (mini) return <div className="mini-tl" aria-hidden>
    {steps.map((step, i) => <Fragment key={step}>
      <i className={i < position ? 'done' : i === position ? 'now' : ''} />
      {i < 4 && <b className={i < position ? 'done' : ''} />}
    </Fragment>)}
  </div>;
  if (position < 0) return <p>{domainLabel(status)}</p>;
  return <div className="timeline" key={status} aria-label={domainLabel(status)} role="list">
    <div className="tl-fill" style={{ width: position * 20 + '%' }} />
    {steps.map((step, i) => <div key={step} role="listitem" aria-current={position === i ? 'step' : undefined}
      className={'tl-step' + (i < position ? ' done' : i === position ? ' now' : '')}>
      <div className="tl-dot">{i < position ? <Check /> : <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="currentColor"/></svg>}</div>
      <span>{step === 'COLETADA' ? message('portal.resumo.coleta') : domainLabel(step)}</span>
    </div>)}
  </div>;
}

export function RouteIllustration({ from, to, moving }: { from?: string; to?: string; moving: boolean }) {
  const path = 'M40 118 C 180 40, 300 132, 430 74 S 620 30, 680 44';
  return <svg className="route-svg" viewBox="0 0 720 150" aria-hidden="true">
    <path d={path} fill="none" stroke="var(--line)" strokeWidth="10" strokeLinecap="round"/>
    <path className="route-draw" d={path} fill="none" stroke="var(--accent2)" strokeWidth="4" strokeLinecap="round"/>
    <path className="route-path" d={path} fill="none" stroke="var(--accent2)" strokeWidth="2.5" opacity=".65"/>
    <circle cx="40" cy="118" r="11" fill="var(--surface)" stroke="var(--ink)" strokeWidth="5"/>
    <rect x="668" y="32" width="24" height="24" rx="7" fill="var(--accent)" stroke="var(--accent2)" strokeWidth="3"/>
    {moving && <circle className="moving-dot" r="13" fill="#171310" stroke="var(--accent)" strokeWidth="3.5">
      <animateMotion dur="7s" repeatCount="1" fill="freeze" path={path} />
    </circle>}
    <g fontSize="13" fontWeight="700" fill="var(--muted)">
      <text x="20" y="146">{from}</text><text x="700" y="80" textAnchor="end">{to}</text>
    </g>
  </svg>;
}

export function DeliveryBadge({ status }: { status: StatusEntrega }) {
  const color = status === 'ENTREGUE' ? 'entregue' : ['CANCELADA','FALHA_OPERACIONAL','DEVOLVIDA'].includes(status)
    ? 'cancelada' : ['EM_ROTA','COLETADA'].includes(status) ? 'rota' : status === 'SOLICITADA' ? 'aguardando' : 'confirmada';
  return <span className={'badge b-' + color}>{status === 'SOLICITADA' ? message('portal.resumo.aguardando.orcamento') : domainLabel(status)}</span>;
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
      const progress = Math.min(1, Math.max(0, (time - start) / 1100));
      setCount(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{count}</>;
}
