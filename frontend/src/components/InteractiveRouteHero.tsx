import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { message, useLocale } from '../i18n';

const STOP_XS = [68, 270, 472] as const;
const STOP_INDICES = [0, 1, 2] as const;

const MOTO_Y = 114;
const MOTO_SCALE = 1.22;
const WHEEL_EFFECTIVE_RADIUS = 13.5 * MOTO_SCALE;
const SPRING_OMEGA = 5.5;
const MAX_SPEED_PX_PER_SEC = 640;

function isReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function InteractiveRouteHero() {
  const locale = useLocale();
  const baseId = useId();
  const roadClipId = `${baseId}-road-clip`;
  const panelId = `${baseId}-status-panel`;

  const [activeStop, setActiveStop] = useState<number>(0);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [isSwapping, setIsSwapping] = useState<boolean>(false);

  // Refs de física e controle (zero setState dentro de requestAnimationFrame)
  const currentXRef = useRef<number>(STOP_XS[0]);
  const targetXRef = useRef<number>(STOP_XS[0]);
  const velocityRef = useRef<number>(0);
  const facingDirRef = useRef<1 | -1>(1);
  const activeStopRef = useRef<number>(0);
  const wheelAngleRef = useRef<number>(0);
  const dashOffsetRef = useRef<number>(0);
  const lastTimeRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const isSimulatingRef = useRef<boolean>(false);
  const simTimersRef = useRef<number[]>([]);
  const swapTimerRef = useRef<number | null>(null);

  // Refs diretos de elementos SVG atualizados por frame
  const motoRigRef = useRef<SVGGElement>(null);
  const motoChassisRef = useRef<SVGGElement>(null);
  const wheelRearRef = useRef<SVGGElement>(null);
  const wheelFrontRef = useRef<SVGGElement>(null);
  const speedLinesRef = useRef<SVGGElement>(null);
  const progressLineRef = useRef<SVGLineElement>(null);
  const roadDashesRef = useRef<SVGGElement>(null);
  const svgLiveStateRef = useRef<SVGTextElement>(null);
  const nodeRefs = useRef<(SVGRectElement | null)[]>([null, null, null]);
  const labelRefs = useRef<(SVGTextElement | null)[]>([null, null, null]);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([null, null, null]);

  const updateSvgNodes = useCallback((selectedIndex: number, xPos: number) => {
    for (let i = 0; i < STOP_XS.length; i += 1) {
      const node = nodeRefs.current[i];
      const label = labelRefs.current[i];
      const reached = xPos >= STOP_XS[i] - 4;

      if (node) {
        node.setAttribute('fill', reached ? '#111113' : '#ffffff');
        node.setAttribute('stroke', reached ? '#111113' : '#a1a1aa');
      }
      if (label) {
        label.classList.toggle('is-active', i === selectedIndex);
      }
    }
  }, []);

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
      `translate(${x.toFixed(2)}, ${MOTO_Y}) scale(${sx}, ${MOTO_SCALE})`,
    );
    motoChassisRef.current?.setAttribute(
      'transform',
      `translate(0, ${bounce.toFixed(2)}) rotate(${pitch.toFixed(2)})`,
    );
    const wheelTransform = `rotate(${wheelAngleRef.current.toFixed(1)})`;
    wheelRearRef.current?.setAttribute('transform', wheelTransform);
    wheelFrontRef.current?.setAttribute('transform', wheelTransform);
    speedLinesRef.current?.setAttribute('opacity', (speedNorm * 0.85).toFixed(2));
    progressLineRef.current?.setAttribute('x2', Math.max(STOP_XS[0], x).toFixed(2));

    if (roadDashesRef.current) {
      const wrappedDash = ((dashOffsetRef.current % 80) + 80) % 80;
      roadDashesRef.current.setAttribute('transform', `translate(${(-wrappedDash).toFixed(2)}, 0)`);
    }

    if (svgLiveStateRef.current) {
      svgLiveStateRef.current.textContent =
        speed > 18
          ? message('site.v2.rota.estado.em.rota')
          : message(`site.v2.rota.parada${activeStopRef.current}.curto`);
    }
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
        updateSvgNodes(activeStopRef.current, currentXRef.current);
        return;
      }

      currentXRef.current = nextX;
      velocityRef.current = nextVelocity;

      const dx = nextX - prevX;
      wheelAngleRef.current += (Math.abs(dx) / WHEEL_EFFECTIVE_RADIUS) * (180 / Math.PI);
      dashOffsetRef.current += dx * 0.55;

      applyBikeFrame(currentXRef.current, velocityRef.current, now);
      updateSvgNodes(activeStopRef.current, currentXRef.current);

      rafIdRef.current = window.requestAnimationFrame(tickBike);
    },
    [applyBikeFrame, updateSvgNodes],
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

      if (swapTimerRef.current !== null) {
        window.clearTimeout(swapTimerRef.current);
        swapTimerRef.current = null;
      }

      if (reduced) {
        setIsSwapping(false);
        if (rafIdRef.current !== null) {
          window.cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = null;
        }
        lastTimeRef.current = null;
        currentXRef.current = STOP_XS[index];
        velocityRef.current = 0;
        facingDirRef.current = 1;
        applyBikeFrame(STOP_XS[index], 0, 0);
        updateSvgNodes(index, STOP_XS[index]);
        return;
      }

      setIsSwapping(true);
      swapTimerRef.current = window.setTimeout(() => {
        setIsSwapping(false);
        swapTimerRef.current = null;
      }, 90);

      updateSvgNodes(index, currentXRef.current);
      if (rafIdRef.current === null) {
        lastTimeRef.current = null;
        rafIdRef.current = window.requestAnimationFrame(tickBike);
      }
    },
    [applyBikeFrame, clearSimulation, tickBike, updateSvgNodes],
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

  const handleSvgStopKeyDown = useCallback(
    (index: number, event: KeyboardEvent<SVGGElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        goToStop(index, false);
      }
    },
    [goToStop],
  );

  const handleTabKeyDown = useCallback(
    (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        const nextIndex = (index + 1) % STOP_XS.length;
        goToStop(nextIndex, false);
        tabRefs.current[nextIndex]?.focus();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        const nextIndex = (index - 1 + STOP_XS.length) % STOP_XS.length;
        goToStop(nextIndex, false);
        tabRefs.current[nextIndex]?.focus();
      }
    },
    [goToStop],
  );

  // Sincroniza texto traduzido no SVG quando o idioma muda
  useEffect(() => {
    if (svgLiveStateRef.current) {
      svgLiveStateRef.current.textContent =
        rafIdRef.current !== null
          ? message('site.v2.rota.estado.em.rota')
          : message(`site.v2.rota.parada${activeStopRef.current}.curto`);
    }
  }, [locale]);

  // Limpeza completa de requestAnimationFrame e todos os timers no unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      simTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      simTimersRef.current = [];
      if (swapTimerRef.current !== null) {
        window.clearTimeout(swapTimerRef.current);
        swapTimerRef.current = null;
      }
    };
  }, []);

  return (
    <section className="jsb-route-stage" aria-label={message('site.v2.rota.aria')}>
      <div className="jsb-route-stage-head">
        <div className="jsb-route-stage-title">
          <span className="jsb-route-stage-k">{message('site.v2.rota.eyebrow')}</span>
          <span className="jsb-route-stage-sub">{message('site.v2.rota.subtitulo')}</span>
        </div>
        <button
          type="button"
          className={isSimulating ? 'jsb-btn-sim is-running' : 'jsb-btn-sim'}
          aria-pressed={isSimulating}
          onClick={handleSimulateClick}
        >
          {isSimulating ? message('site.v2.rota.btn.em.percurso') : message('site.v2.rota.btn.simular')}
        </button>
      </div>

      <div className="jsb-route-canvas-wrap">
        <svg
          className="jsb-route-svg"
          viewBox="0 0 540 168"
          role="img"
          aria-label={message('site.v2.rota.svg.aria')}
        >
          <defs>
            <clipPath id={roadClipId}>
              <rect x="20" y="108" width="500" height="22" />
            </clipPath>
          </defs>

          {/* Coordenadas discretas no topo da pista */}
          <text x="20" y="18" className="jsb-svg-canvas-meta">
            {message('site.v2.rota.codigo')}
          </text>
          <text
            ref={svgLiveStateRef}
            x="520"
            y="18"
            textAnchor="end"
            className="jsb-svg-canvas-meta jsb-svg-canvas-meta-brass"
          >
            {message('site.v2.rota.parada0.curto')}
          </text>
          <line x1="20" y1="28" x2="520" y2="28" stroke="#e4e4e7" strokeWidth="1" />

          {/* Pista e marcas de movimento */}
          <line x1="20" y1="120" x2="520" y2="120" stroke="#e4e4e7" strokeWidth="1" />
          <g ref={roadDashesRef} clipPath={`url(#${roadClipId})`} opacity="0.65">
            <line x1="30" y1="127" x2="62" y2="127" stroke="#d4d4d8" strokeWidth="1.5" />
            <line x1="110" y1="127" x2="142" y2="127" stroke="#d4d4d8" strokeWidth="1.5" />
            <line x1="190" y1="127" x2="222" y2="127" stroke="#d4d4d8" strokeWidth="1.5" />
            <line x1="270" y1="127" x2="302" y2="127" stroke="#d4d4d8" strokeWidth="1.5" />
            <line x1="350" y1="127" x2="382" y2="127" stroke="#d4d4d8" strokeWidth="1.5" />
            <line x1="430" y1="127" x2="462" y2="127" stroke="#d4d4d8" strokeWidth="1.5" />
            <line x1="510" y1="127" x2="542" y2="127" stroke="#d4d4d8" strokeWidth="1.5" />
          </g>

          {/* Trilha base da rota */}
          <line x1="68" y1="120" x2="472" y2="120" stroke="#d4d4d8" strokeWidth="2.5" strokeLinecap="square" />

          {/* Rastro escuro acendendo atrás da moto */}
          <line
            ref={progressLineRef}
            className="jsb-route-progress-line"
            x1="68"
            y1="120"
            x2="68"
            y2="120"
            stroke="#111113"
            strokeWidth="3"
            strokeLinecap="square"
          />

          {/* Estações clicáveis na pista (Centro / Aldeota / Meireles) */}
          {STOP_INDICES.map((i) => {
            const x = STOP_XS[i];
            const isInitialReached = i === 0;
            return (
              <g
                key={i}
                className="jsb-svg-stop-hit"
                tabIndex={0}
                role="button"
                aria-label={message(`site.v2.rota.parada${i}.aria`)}
                onClick={() => goToStop(i, false)}
                onKeyDown={(event) => handleSvgStopKeyDown(i, event)}
              >
                <rect x={x - 42} y="106" width="84" height="58" fill="transparent" />
                <rect
                  ref={(el) => {
                    nodeRefs.current[i] = el;
                  }}
                  className="jsb-svg-node-box"
                  x={x - 5}
                  y="115"
                  width="10"
                  height="10"
                  rx="2"
                  fill={isInitialReached ? '#111113' : '#ffffff'}
                  stroke={isInitialReached ? '#111113' : '#a1a1aa'}
                  strokeWidth={isInitialReached ? '2' : '1.5'}
                />
                <text
                  ref={(el) => {
                    labelRefs.current[i] = el;
                  }}
                  x={x}
                  y="145"
                  textAnchor="middle"
                  className={i === 0 ? 'jsb-svg-station-label is-active' : 'jsb-svg-station-label'}
                >
                  {message(`site.v2.rota.parada${i}.bairro`)}
                </text>
                <text x={x} y="160" textAnchor="middle" className="jsb-svg-station-sub">
                  {message(`site.v2.rota.parada${i}.papel`)}
                </text>
              </g>
            );
          })}

          {/* Moto estilizada JS Boy em grafite minimalista com detalhe carmesim */}
          <g ref={motoRigRef} transform={`translate(${STOP_XS[0]}, ${MOTO_Y}) scale(${MOTO_SCALE}, ${MOTO_SCALE})`}>
            {/* Linhas de velocidade dinâmicas */}
            <g ref={speedLinesRef} opacity="0">
              <line x1="-66" y1="-28" x2="-40" y2="-28" stroke="#111113" strokeWidth="2" strokeLinecap="round" />
              <line
                x1="-76"
                y1="-19"
                x2="-44"
                y2="-19"
                stroke="#52525b"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.7"
              />
              <line
                x1="-60"
                y1="-10"
                x2="-38"
                y2="-10"
                stroke="#a1a1aa"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.6"
              />
            </g>

            {/* Sombra suave de contato no piso claro */}
            <line x1="-34" y1="2" x2="34" y2="2" stroke="#111113" strokeWidth="2.4" strokeLinecap="round" opacity="0.16" />

            {/* Roda traseira */}
            <g transform="translate(-24, -13)">
              <g ref={wheelRearRef}>
                <circle cx="0" cy="0" r="13.5" fill="#ffffff" stroke="#111113" strokeWidth="3" />
                <circle cx="0" cy="0" r="5" fill="none" stroke="#52525b" strokeWidth="1.4" />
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
                <circle cx="0" cy="0" r="5" fill="none" stroke="#52525b" strokeWidth="1.4" />
                <line x1="-11" y1="0" x2="11" y2="0" stroke="#71717a" strokeWidth="1.4" />
                <line x1="0" y1="-11" x2="0" y2="11" stroke="#71717a" strokeWidth="1.4" />
                <line x1="-7.8" y1="-7.8" x2="7.8" y2="7.8" stroke="#a1a1aa" strokeWidth="1.2" />
                <line x1="-7.8" y1="7.8" x2="7.8" y2="-7.8" stroke="#a1a1aa" strokeWidth="1.2" />
                <circle cx="0" cy="0" r="2.2" fill="#111113" />
              </g>
            </g>

            {/* Chassi e piloto com amortecimento de suspensão */}
            <g ref={motoChassisRef}>
              <path d="M-24 -13 L-6 -14 L2 -22 L-16 -24 Z" fill="#3f3f46" />
              <path d="M-32 -23 L-11 -26 L4 -26 L12 -32 L26 -30 L18 -20 L-6 -13 L-20 -15 Z" fill="#c81e1e" />
              <path d="M6 -31 C14 -37 24 -36 32 -29 C27 -24 21 -22 14 -21 Z" fill="#dc2626" />
              <path d="M26 -30 L31 -29 L28 -26 L24 -27 Z" fill="#ffffff" />
              <line x1="15" y1="-32" x2="24" y2="-13" stroke="#52525b" strokeWidth="2.6" strokeLinecap="round" />
              <rect x="-33" y="-39" width="16" height="12" rx="2" fill="#111113" stroke="#111113" strokeWidth="1.6" />
              <line x1="-31" y1="-34" x2="-19" y2="-34" stroke="#ffffff" strokeWidth="1.2" opacity="0.65" />
              <path d="M-10 -27 L-2 -27 L3 -16 L-5 -15 L-9 -21 Z" fill="#27272a" />
              <path d="M-12 -30 C-10 -39 -2 -44 7 -42 L13 -34 L7 -30 L1 -35 L-5 -28 Z" fill="#18181b" />
              <path d="M5 -39 L17 -33" stroke="#52525b" strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="10" cy="-47" r="6.8" fill="#111113" />
              <path d="M12 -49 L16.5 -47.5 L15.5 -44.2 L11.5 -45.5 Z" fill="#ffffff" opacity="0.85" />
              <line x1="12.5" y1="-48.2" x2="15.8" y2="-47" stroke="#111113" strokeWidth="1.1" strokeLinecap="round" />
            </g>
          </g>
        </svg>
      </div>

      {/* Paradas clicáveis */}
      <div className="jsb-stop-selector" role="tablist" aria-label={message('site.v2.rota.tablist.aria')}>
        {STOP_INDICES.map((i) => (
          <button
            key={i}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            type="button"
            id={`${baseId}-tab-${i}`}
            className="jsb-stop-btn"
            role="tab"
            aria-selected={activeStop === i}
            aria-controls={panelId}
            onClick={() => goToStop(i, false)}
            onKeyDown={(event) => handleTabKeyDown(i, event)}
          >
            <span className="jsb-stop-btn-role">{message(`site.v2.rota.parada${i}.papel`)}</span>
            <span className="jsb-stop-btn-name">{message(`site.v2.rota.parada${i}.bairro`)}</span>
            <span className="jsb-stop-btn-street">{message(`site.v2.rota.parada${i}.rua`)}</span>
          </button>
        ))}
      </div>

      {/* Status operacional real sincronizado com a parada */}
      <div
        id={panelId}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${activeStop}`}
        className={isSwapping ? 'jsb-route-status is-swapping' : 'jsb-route-status'}
        aria-live="polite"
      >
        <div className="jsb-route-status-top">
          <span className="jsb-route-status-headline">{message(`site.v2.rota.parada${activeStop}.titulo`)}</span>
          <span className="jsb-route-status-tag">{message(`site.v2.rota.parada${activeStop}.tag`)}</span>
        </div>
        <div className="jsb-route-status-grid">
          <div>
            <span className="jsb-route-status-k">{message(`site.v2.rota.parada${activeStop}.k1`)}</span>
            <span className="jsb-route-status-v">{message(`site.v2.rota.parada${activeStop}.v1`)}</span>
          </div>
          <div>
            <span className="jsb-route-status-k">{message(`site.v2.rota.parada${activeStop}.k2`)}</span>
            <span className="jsb-route-status-v">{message(`site.v2.rota.parada${activeStop}.v2`)}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
