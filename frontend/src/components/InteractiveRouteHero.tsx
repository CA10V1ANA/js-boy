import { RotateCcw, Square } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { message, useLocale } from '../i18n';

const STOP_XS = [68, 270, 472] as const;
const STOP_INDICES = [0, 1, 2] as const;

// A linha e a moto usam a mesma projeção, inclusive ao inverter o percurso.
function roadY(x: number) {
  const t = (x - STOP_XS[0]) / (STOP_XS[2] - STOP_XS[0]);
  return 238 - 126 * t + 15 * Math.sin(4 * Math.PI * t);
}

const TRACK = Array.from({ length: (STOP_XS[2] - STOP_XS[0]) / 2 + 1 }, (_, i) => {
  const x = STOP_XS[0] + 2 * i;
  return (i ? 'L' : 'M') + x + ' ' + roadY(x).toFixed(2);
}).join(' ');
const MOTO_SCALE = 0.87;
const WHEEL_EFFECTIVE_RADIUS = 13.5 * MOTO_SCALE;
const SPRING_OMEGA = 7.5;
const MAX_SPEED_PX_PER_SEC = 640;

function isReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function InteractiveRouteHero() {
  useLocale();
  const baseId = useId();
  const roadClipId = `${baseId}-road-clip`;
  const panelId = `${baseId}-status-panel`;

  const [played, setPlayed] = useState(false);
  const [activeStop, setActiveStop] = useState<number>(0);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  // Refs de física e controle (zero setState dentro de requestAnimationFrame)
  const currentXRef = useRef<number>(STOP_XS[0]);
  const targetXRef = useRef<number>(STOP_XS[0]);
  const velocityRef = useRef<number>(0);
  const facingDirRef = useRef<1 | -1>(1);
  const activeStopRef = useRef<number>(0);
  const wheelAngleRef = useRef<number>(0);
  const lastTimeRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const isSimulatingRef = useRef<boolean>(false);
  const simTimersRef = useRef<number[]>([]);

  // Refs diretos de elementos SVG atualizados por frame
  const motoRigRef = useRef<SVGGElement>(null);
  const motoChassisRef = useRef<SVGGElement>(null);
  const wheelRearRef = useRef<SVGGElement>(null);
  const wheelFrontRef = useRef<SVGGElement>(null);
  const speedLinesRef = useRef<SVGGElement>(null);
  const progressLineRef = useRef<SVGRectElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([null, null, null]);

  const applyBikeFrame = useCallback((x: number, velocityPxPerSec: number, timeMs: number) => {
    const speed = Math.abs(velocityPxPerSec);
    if (velocityPxPerSec < -12) {
      facingDirRef.current = -1;
    } else if (velocityPxPerSec > 12) {
      facingDirRef.current = 1;
    } else if (speed < 1) {
      facingDirRef.current = 1;
    }

    const speedNorm = Math.min(1, speed / 520);
    const bounce = speed > 16 ? Math.sin(timeMs * 0.032) * 1.4 * speedNorm : 0;
    const pitch = speed > 16 ? -2.2 * speedNorm : 0;
    const sx = (facingDirRef.current * MOTO_SCALE).toFixed(2);

    motoRigRef.current?.setAttribute(
      'transform',
      `translate(${x.toFixed(2)}, ${roadY(x)}) scale(${sx}, ${MOTO_SCALE})`,
    );
    motoChassisRef.current?.setAttribute(
      'transform',
      `translate(0, ${bounce.toFixed(2)}) rotate(${pitch.toFixed(2)})`,
    );
    const wheelTransform = `rotate(${wheelAngleRef.current.toFixed(1)})`;
    wheelRearRef.current?.setAttribute('transform', wheelTransform);
    wheelFrontRef.current?.setAttribute('transform', wheelTransform);
    speedLinesRef.current?.setAttribute('opacity', (speedNorm * 0.85).toFixed(2));
    progressLineRef.current?.setAttribute('width', x.toFixed(2));
  }, []);

  const tickBike = useCallback(
    (now: number) => {
      const prevTime = lastTimeRef.current;
      lastTimeRef.current = now;
      const dt = prevTime === null ? 1 / 60 : Math.min(Math.max((now - prevTime) / 1000, 0.001), 0.05);

      const diff = targetXRef.current - currentXRef.current;

      // Mola criticamente amortecida (damping ratio = 1.0): redireciona suavemente preservando velocidade
      const accel = SPRING_OMEGA * SPRING_OMEGA * diff - 2 * SPRING_OMEGA * velocityRef.current;
      let nextVelocity = velocityRef.current + accel * dt;
      if (Math.abs(nextVelocity) > MAX_SPEED_PX_PER_SEC) {
        nextVelocity = Math.sign(nextVelocity) * MAX_SPEED_PX_PER_SEC;
      }

      const prevX = currentXRef.current;
      const nextX = prevX + nextVelocity * dt;
      const remaining = targetXRef.current - nextX;

      if (Math.abs(remaining) < 0.45 && Math.abs(nextVelocity) < 8) {
        currentXRef.current = targetXRef.current;
        velocityRef.current = 0;
        lastTimeRef.current = null;
        rafIdRef.current = null;
        applyBikeFrame(currentXRef.current, 0, now);
        return;
      }

      currentXRef.current = nextX;
      velocityRef.current = nextVelocity;

      const dx = nextX - prevX;
      wheelAngleRef.current += (Math.abs(dx) / WHEEL_EFFECTIVE_RADIUS) * (180 / Math.PI);

      applyBikeFrame(currentXRef.current, velocityRef.current, now);

      rafIdRef.current = window.requestAnimationFrame(tickBike);
    },
    [applyBikeFrame],
  );

  const clearSimulation = useCallback(() => {
    simTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    simTimersRef.current = [];
    isSimulatingRef.current = false;
    setIsSimulating(false);
  }, []);

  const goToStop = useCallback(
    (index: number, fromSimulation = false) => {
      if (index < 0 || index >= STOP_XS.length) return;
      if (!fromSimulation) {
        clearSimulation();
      }

      const reduced = isReducedMotion();
      activeStopRef.current = index;
      targetXRef.current = STOP_XS[index];
      setActiveStop(index);

      if (reduced) {
        if (rafIdRef.current !== null) {
          window.cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = null;
        }
        lastTimeRef.current = null;
        currentXRef.current = STOP_XS[index];
        velocityRef.current = 0;
        facingDirRef.current = 1;
        applyBikeFrame(STOP_XS[index], 0, 0);
        return;
      }

      if (rafIdRef.current === null) {
        lastTimeRef.current = null;
        rafIdRef.current = window.requestAnimationFrame(tickBike);
      }
    },
    [applyBikeFrame, clearSimulation, tickBike],
  );

  const handleSimulateClick = useCallback(() => {
    if (isSimulatingRef.current) {
      clearSimulation();
      return;
    }

    clearSimulation();
    isSimulatingRef.current = true;
    setIsSimulating(true);

    if (activeStopRef.current !== 0) {
      goToStop(0, true);
      simTimersRef.current.push(window.setTimeout(() => goToStop(1, true), 1150));
      simTimersRef.current.push(window.setTimeout(() => goToStop(2, true), 2550));
      simTimersRef.current.push(window.setTimeout(() => clearSimulation(), 3950));
    } else {
      goToStop(1, true);
      simTimersRef.current.push(window.setTimeout(() => goToStop(2, true), 1450));
      simTimersRef.current.push(window.setTimeout(() => clearSimulation(), 2850));
    }
  }, [clearSimulation, goToStop]);

  const handleTabKeyDown = useCallback(
    (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        const nextIndex = (index + 1) % STOP_XS.length;
        goToStop(nextIndex, false);
        tabRefs.current[nextIndex]?.focus();
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        const nextIndex = (index - 1 + STOP_XS.length) % STOP_XS.length;
        goToStop(nextIndex, false);
        tabRefs.current[nextIndex]?.focus();
      }
    },
    [goToStop],
  );

  // Limpeza completa de requestAnimationFrame e todos os timers no unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      simTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      simTimersRef.current = [];
    };
  }, []);

  return (
    <section className="delivery-demo" id="fluxo" aria-label={message('site.v2.rota.aria')}>
      <div className="demo-heading">
        <h2>{message('site.home.route')}</h2>
        <p>{message('site.home.example')}</p>
      </div>
      <div className="demo-map">
        <img src="/assets/media/fortaleza.webp" width="1536" height="1024" loading="lazy" alt="" />
        <svg viewBox="0 0 540 330" preserveAspectRatio="none" role="img" aria-label={message('site.v2.rota.svg.aria')}>
          <defs>
            <clipPath id={roadClipId}>
              <rect ref={progressLineRef} className="demo-progress" width={STOP_XS[0]} height="330" />
            </clipPath>
          </defs>
          <path className="demo-track" d={TRACK} strokeDasharray="1 7" />
          <g clipPath={`url(#${roadClipId})`}>
            <path className="demo-track" d={TRACK} />
          </g>
          {STOP_XS.map((x) => <ellipse key={x} cx={x} cy={roadY(x)} rx="9" ry="5" fill="#ffbd00" stroke="white" strokeWidth="2" />)}
          <g ref={motoRigRef} transform={`translate(${STOP_XS[0]}, ${roadY(STOP_XS[0])}) scale(${MOTO_SCALE}, ${MOTO_SCALE})`}>
            {/* Linhas de velocidade dinâmicas */}
            <g ref={speedLinesRef} opacity="0">
              <line x1="-66" y1="-28" x2="-40" y2="-28" stroke="#e5a910" strokeWidth="2" strokeLinecap="round" />
              <line
                x1="-76"
                y1="-19"
                x2="-44"
                y2="-19"
                stroke="#111113"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.55"
              />
              <line
                x1="-60"
                y1="-10"
                x2="-38"
                y2="-10"
                stroke="#e5a910"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.65"
              />
            </g>

            {/* Sombra suave de contato no piso branco */}
            <line x1="-34" y1="2" x2="34" y2="2" stroke="#111113" strokeWidth="2.4" strokeLinecap="round" opacity="0.16" />

            {/* Roda traseira */}
            <g transform="translate(-24, -13)">
              <g ref={wheelRearRef}>
                <circle cx="0" cy="0" r="13.5" fill="#ffffff" stroke="#111113" strokeWidth="3" />
                <circle cx="0" cy="0" r="5" fill="none" stroke="#d99b00" strokeWidth="1.4" />
                <line x1="-11" y1="0" x2="11" y2="0" stroke="#71717a" strokeWidth="1.4" />
                <line x1="0" y1="-11" x2="0" y2="11" stroke="#71717a" strokeWidth="1.4" />
                <line x1="-7.8" y1="-7.8" x2="7.8" y2="7.8" stroke="#a1a1aa" strokeWidth="1.2" />
                <line x1="-7.8" y1="7.8" x2="7.8" y2="-7.8" stroke="#a1a1aa" strokeWidth="1.2" />
                <circle cx="0" cy="0" r="2.2" fill="#111113" />
              </g>
            </g>

            {/* Roda dianteira */}
            <g transform="translate(24, -13)">
              <g ref={wheelFrontRef}>
                <circle cx="0" cy="0" r="13.5" fill="#ffffff" stroke="#111113" strokeWidth="3" />
                <circle cx="0" cy="0" r="5" fill="none" stroke="#d99b00" strokeWidth="1.4" />
                <line x1="-11" y1="0" x2="11" y2="0" stroke="#71717a" strokeWidth="1.4" />
                <line x1="0" y1="-11" x2="0" y2="11" stroke="#71717a" strokeWidth="1.4" />
                <line x1="-7.8" y1="-7.8" x2="7.8" y2="7.8" stroke="#a1a1aa" strokeWidth="1.2" />
                <line x1="-7.8" y1="7.8" x2="7.8" y2="-7.8" stroke="#a1a1aa" strokeWidth="1.2" />
                <circle cx="0" cy="0" r="2.2" fill="#111113" />
              </g>
            </g>

            {/* Chassi e piloto com amortecimento de suspensão */}
            <g ref={motoChassisRef}>
              <path d="M-24 -13 L-6 -14 L2 -22 L-16 -24 Z" fill="#27272a" />
              <path d="M-32 -23 L-11 -26 L4 -26 L12 -32 L26 -30 L18 -20 L-6 -13 L-20 -15 Z" fill="#f2b705" />
              <path d="M6 -31 C14 -37 24 -36 32 -29 C27 -24 21 -22 14 -21 Z" fill="#e5a910" />
              <path d="M26 -30 L31 -29 L28 -26 L24 -27 Z" fill="#ffffff" />
              <line x1="15" y1="-32" x2="24" y2="-13" stroke="#111113" strokeWidth="2.6" strokeLinecap="round" />
              <rect x="-33" y="-39" width="16" height="12" rx="2" fill="#111113" stroke="#f2b705" strokeWidth="1.6" />
              <line x1="-31" y1="-34" x2="-19" y2="-34" stroke="#f2b705" strokeWidth="1.2" />
              <path d="M-10 -27 L-2 -27 L3 -16 L-5 -15 L-9 -21 Z" fill="#27272a" />
              <path d="M-12 -30 C-10 -39 -2 -44 7 -42 L13 -34 L7 -30 L1 -35 L-5 -28 Z" fill="#ffc400" stroke="#151515" />
              <path d="M5 -39 L17 -33" stroke="#f2b705" strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="10" cy="-47" r="6.8" fill="#ffbc00" stroke="#111113" />
              <path d="M12 -49 L16.5 -47.5 L15.5 -44.2 L11.5 -45.5 Z" fill="#111113" />
              <line x1="12.5" y1="-48.2" x2="15.8" y2="-47" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" />
            </g>
          </g>
        </svg>
        {STOP_INDICES.map(i => (
          <button type="button" key={i} className="demo-pin"
            style={{ left: STOP_XS[i] / 5.4 + '%', top: roadY(STOP_XS[i]) / 3.3 + '%' }}
            aria-label={message(`site.v2.rota.parada${i}.aria`)}
            onClick={() => goToStop(i)}>
            {message(`site.v2.rota.parada${i}.bairro`)}
          </button>
        ))}
        <span>{message('site.home.demo')}</span>
      </div>
      <div className="demo-controls">
        <div role="tablist" aria-label={message('site.v2.rota.tablist.aria')}>
          {STOP_INDICES.map(i => (
            <button type="button" role="tab" key={i} id={`${baseId}-stop-${i}`} aria-controls={panelId}
              aria-selected={activeStop === i} tabIndex={activeStop === i ? 0 : -1}
              ref={node => { tabRefs.current[i] = node; }}
              onKeyDown={event => handleTabKeyDown(i, event)} onClick={() => goToStop(i)}>
              {message(`site.v2.rota.parada${i}.bairro`)}
              <small>{message(`site.v2.rota.parada${i}.papel`)}</small>
            </button>
          ))}
        </div>
        <div className="demo-status" role="tabpanel" id={panelId} aria-labelledby={`${baseId}-stop-${activeStop}`} aria-live="polite">
          {message(`site.v2.rota.parada${activeStop}.titulo`)}
        </div>
        <button type="button" className="demo-play" aria-pressed={isSimulating}
          onClick={() => { setPlayed(true); handleSimulateClick(); }}>
          {isSimulating ? <Square size={18} /> : <RotateCcw size={21} />}
          {message(isSimulating ? 'site.home.stop' : played ? 'site.home.again' : 'site.v2.rota.btn.simular')}
        </button>
      </div>
    </section>
  );
}
