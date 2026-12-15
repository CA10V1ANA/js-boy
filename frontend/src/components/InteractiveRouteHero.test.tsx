import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InteractiveRouteHero } from './InteractiveRouteHero';
import { message } from '../i18n';
import { setLocale } from '../preferences';

beforeEach(() => {
  localStorage.clear();
  setLocale('pt-BR');
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  act(() => {
    setLocale('pt-BR');
  });
});

describe('InteractiveRouteHero', () => {
  it('renderiza inicialmente com as 3 paradas e status operacional da coleta', () => {
    render(<InteractiveRouteHero />);

    expect(screen.getByRole('region', { name: message('site.v2.rota.aria') })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: message('site.v2.rota.svg.aria') })).toBeInTheDocument();

    const tablist = screen.getByRole('tablist', { name: message('site.v2.rota.tablist.aria') });
    expect(tablist).toBeInTheDocument();

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
    expect(tabs[2]).toHaveAttribute('aria-selected', 'false');

    expect(tabs[0]).toHaveTextContent(message('site.v2.rota.parada0.bairro'));
    expect(tabs[1]).toHaveTextContent(message('site.v2.rota.parada1.bairro'));
    expect(tabs[2]).toHaveTextContent(message('site.v2.rota.parada2.bairro'));

    const panel = screen.getByRole('tabpanel');
    expect(panel).toHaveAttribute('aria-live', 'polite');
    expect(panel).toHaveTextContent(message('site.v2.rota.parada0.titulo'));
    expect(panel).toHaveTextContent(message('site.v2.rota.parada0.v1'));
    expect(panel).toHaveTextContent(message('site.v2.rota.parada0.v2'));
  });

  it('troca de parada por clique e atualiza o status operacional', async () => {
    const user = userEvent.setup();
    render(<InteractiveRouteHero />);

    const tabs = screen.getAllByRole('tab');
    await user.click(tabs[1]);

    expect(tabs[0]).toHaveAttribute('aria-selected', 'false');
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[2]).toHaveAttribute('aria-selected', 'false');

    const panel = screen.getByRole('tabpanel');
    expect(panel).toHaveTextContent(message('site.v2.rota.parada1.titulo'));
    expect(panel).toHaveTextContent(message('site.v2.rota.parada1.tag'));
    expect(panel).toHaveTextContent(message('site.v2.rota.parada1.v1'));
    expect(panel).toHaveTextContent(message('site.v2.rota.parada1.v2'));

    await user.click(tabs[2]);
    expect(tabs[2]).toHaveAttribute('aria-selected', 'true');
    expect(panel).toHaveTextContent(message('site.v2.rota.parada2.titulo'));
    expect(panel).toHaveTextContent(message('site.v2.rota.parada2.v1'));
  });

  it('dispara e cancela a simulação completa da rota sem avançar após cancelamento', () => {
    vi.useFakeTimers();
    render(<InteractiveRouteHero />);

    const simButton = screen.getByRole('button', { name: message('site.v2.rota.btn.simular') });
    expect(simButton).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(simButton);

    expect(simButton).toHaveAttribute('aria-pressed', 'true');
    expect(simButton).toHaveTextContent(message('site.v2.rota.btn.em.percurso'));
    expect(simButton).toHaveClass('is-running');
    expect(screen.getAllByRole('tab')[1]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent(message('site.v2.rota.parada1.titulo'));

    // Cancela antes do próximo timer (1450ms)
    fireEvent.click(simButton);

    expect(simButton).toHaveAttribute('aria-pressed', 'false');
    expect(simButton).toHaveTextContent(message('site.v2.rota.btn.simular'));
    expect(simButton).not.toHaveClass('is-running');

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    // Permanece na parada 1 após cancelamento
    expect(screen.getAllByRole('tab')[1]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByRole('tab')[2]).toHaveAttribute('aria-selected', 'false');
  });

  it('percorre todas as paradas e encerra a simulação ao final do percurso', () => {
    vi.useFakeTimers();
    render(<InteractiveRouteHero />);

    const simButton = screen.getByRole('button', { name: message('site.v2.rota.btn.simular') });
    fireEvent.click(simButton);

    expect(screen.getAllByRole('tab')[1]).toHaveAttribute('aria-selected', 'true');

    act(() => {
      vi.advanceTimersByTime(1450);
    });
    expect(screen.getAllByRole('tab')[2]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent(message('site.v2.rota.parada2.titulo'));

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(simButton).toHaveAttribute('aria-pressed', 'false');
    expect(simButton).toHaveTextContent(message('site.v2.rota.btn.simular'));
  });

  it('ativa parada por teclado (Enter e Espaço) nos nós SVG da pista', () => {
    render(<InteractiveRouteHero />);

    const stop2Node = screen.getByRole('button', { name: message('site.v2.rota.parada2.aria') });
    stop2Node.focus();
    fireEvent.keyDown(stop2Node, { key: 'Enter' });

    expect(screen.getAllByRole('tab')[2]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent(message('site.v2.rota.parada2.titulo'));

    const stop1Node = screen.getByRole('button', { name: message('site.v2.rota.parada1.aria') });
    stop1Node.focus();
    fireEvent.keyDown(stop1Node, { key: ' ' });

    expect(screen.getAllByRole('tab')[1]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent(message('site.v2.rota.parada1.titulo'));
  });

  it('respeita prefers-reduced-motion e limpa animationFrame no unmount', () => {
    const originalMatchMedia = window.matchMedia;
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame');
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame');

    try {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: vi.fn().mockImplementation((query: string) => ({
          matches: query === '(prefers-reduced-motion: reduce)',
          media: query,
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        })),
      });

      const { unmount } = render(<InteractiveRouteHero />);
      fireEvent.click(screen.getAllByRole('tab')[2]);

      expect(rafSpy).not.toHaveBeenCalled();
      expect(screen.getAllByRole('tab')[2]).toHaveAttribute('aria-selected', 'true');
      unmount();

      // Agora com movimento normal, verifica agendamento e cancelamento no unmount
      (window.matchMedia as ReturnType<typeof vi.fn>).mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));
      rafSpy.mockReturnValue(42);

      const view = render(<InteractiveRouteHero />);
      fireEvent.click(screen.getAllByRole('tab')[2]);
      expect(rafSpy).toHaveBeenCalled();

      view.unmount();
      expect(cancelSpy).toHaveBeenCalledWith(42);
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: originalMatchMedia,
      });
    }
  });

  it('permite interromper e redirecionar o percurso no meio da animação sem salto', () => {
    vi.useFakeTimers();
    const { container } = render(<InteractiveRouteHero />);
    const tabs = screen.getAllByRole('tab');

    fireEvent.click(tabs[2]);
    act(() => {
      vi.advanceTimersByTime(320);
    });

    const progressLine = container.querySelector('.jsb-route-progress-line');
    const midX = Number(progressLine?.getAttribute('x2') ?? '0');
    expect(midX).toBeGreaterThan(68);
    expect(midX).toBeLessThan(472);

    // Interrompe no meio do percurso redirecionando de volta para a parada 0
    fireEvent.click(tabs[0]);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');

    act(() => {
      vi.advanceTimersByTime(2200);
    });

    expect(Number(progressLine?.getAttribute('x2') ?? '0')).toBeCloseTo(68, 0);
  });
});
