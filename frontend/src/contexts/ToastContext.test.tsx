import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { emitToast, ToastProvider } from './ToastContext';

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it('preserva o tempo restante do aviso enquanto recebe foco ou a aba fica oculta', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  const visibility = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  render(<ToastProvider><button>Recarregar</button></ToastProvider>);
  const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
  const changeVisibility = (hidden: boolean) => {
    visibility.mockReturnValue(hidden);
    fireEvent(document, new Event('visibilitychange'));
  };

  act(() => {
    emitToast('Consulta concluída', 'success');
    emitToast('Consulta concluída', 'success');
  });
  expect(screen.getAllByText('Consulta concluída')).toHaveLength(1);
  advance(3000);
  act(() => screen.getByRole('button', { name: 'Fechar aviso' }).focus());
  advance(6000);
  expect(screen.getByText('Consulta concluída')).toBeInTheDocument();
  changeVisibility(true);
  act(() => screen.getByRole('button', { name: 'Recarregar' }).focus());
  advance(6000);
  expect(screen.getByText('Consulta concluída')).toBeInTheDocument();
  changeVisibility(false);
  advance(2000);
  expect(screen.queryByRole('button', { name: 'Fechar aviso' })).not.toBeInTheDocument();
  expect(screen.getByText('Consulta concluída')).toBeInTheDocument();
  advance(200);
  expect(screen.queryByText('Consulta concluída')).not.toBeInTheDocument();
});
