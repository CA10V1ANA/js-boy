import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const request = vi.fn();
  const rejected = vi.fn();
  const instance = Object.assign(vi.fn().mockResolvedValue({ data: 'retried' }), {
    defaults: { baseURL: 'http://localhost:8080' },
    interceptors: { request: { use: request }, response: { use: rejected } },
  });
  return { request, rejected, instance, post: vi.fn(), token: vi.fn(), user: vi.fn(), update: vi.fn(), clear: vi.fn() };
});
vi.mock('axios', () => ({ default: { create: () => mocks.instance, post: mocks.post } }));
vi.mock('./authStorage', () => ({
  getStoredToken: mocks.token, getStoredUser: mocks.user,
  getAuthSessionRevision: () => 1,
  updateStoredTokens: mocks.update, clearStoredAuth: mocks.clear,
}));
vi.mock('./toastBus', () => ({ emitToast: vi.fn() }));
import { emitToast } from './toastBus';
import './api';
import { emitToast } from './toastBus';

const onRequest = mocks.request.mock.calls[0][0];
const onFailure = mocks.rejected.mock.calls[0][1];
const failure = (url: string, status: number) => ({
  response: { status }, config: onRequest({ url, headers: {} }),
});
describe('renovação da sessão', () => {
  beforeEach(() => {
    mocks.post.mockReset(); mocks.instance.mockClear(); mocks.update.mockClear(); mocks.clear.mockClear();
    vi.mocked(emitToast).mockClear();
    mocks.token.mockReturnValue('current'); mocks.user.mockReturnValue({ id: 'owner' });
  });
  it('envia o acesso atual para consultar a sessão, sem enviar para login', () => {
    expect(onRequest({ url: '/auth/me', headers: {} }).headers.Authorization).toBe('Bearer current');
    expect(onRequest({ url: '/auth/login', headers: {} }).headers.Authorization).toBeUndefined();
    expect(onRequest({ url: '/auth/logout', headers: {} }).headers.Authorization).toBeUndefined();
    expect(onRequest({ url: '/public/rastreamento/id', headers: {} }).headers.Authorization).toBeUndefined();
    expect(onRequest({ url: '/auth/me', headers: {} }).headers['X-Correlation-ID']).toBeTruthy();
  });
  it('renova uma única vez consultas simultâneas de sessão após recarregar', async () => {
    mocks.token.mockReturnValue(null);
    mocks.post.mockResolvedValue({ data: { token: 'renewed' } });
    const error = () => failure('/auth/me', 401);
    await Promise.all([onFailure(error()), onFailure(error())]);
    expect(mocks.post).toHaveBeenCalledTimes(1);
    expect(mocks.post.mock.calls[0][0]).toMatch(/\/auth\/refresh$/);
    expect(mocks.update).toHaveBeenCalledWith('renewed');
    expect(mocks.instance).toHaveBeenCalledTimes(2);
    expect(mocks.instance.mock.calls[0][0].headers.Authorization).toBe('Bearer renewed');
    expect(mocks.clear).not.toHaveBeenCalled();
  });
  it('não tenta renovar credenciais recusadas no login', async () => {
    const error = failure('/auth/login', 401);
    await expect(onFailure(error)).rejects.toBe(error);
    expect(mocks.post).not.toHaveBeenCalled();
    expect(emitToast).not.toHaveBeenCalled();
  });
  it('encerra a sessão expirada sem sair do rastreamento público', async () => {
    window.history.replaceState({}, '', '/rastrear/link-publico');
    mocks.token.mockReturnValue(null);
    mocks.post.mockRejectedValue(new Error('Sessão expirada'));
    const error = failure('/auth/me', 401);

    await expect(onFailure(error)).rejects.toBe(error);
    expect(mocks.clear).toHaveBeenCalledOnce();
    expect(window.location.pathname).toBe('/rastrear/link-publico');
    expect(emitToast).not.toHaveBeenCalled();
  });
  it('mantém a sessão em erros de uma rota pública ou de uma senha atual inválida', async () => {
    await expect(onFailure(failure('/public/rastreamento/inexistente', 401))).rejects.toBeDefined();
    await expect(onFailure(failure('/conta/senha', 400))).rejects.toBeDefined();
    expect(mocks.clear).not.toHaveBeenCalled();
    expect(mocks.post).not.toHaveBeenCalled();
    expect(emitToast).not.toHaveBeenCalled();
  });

  it('reserva falhas tratadas na tela e cancelamentos para o estado do próprio bloco', async () => {
    const inlineError = { config: { suppressErrorToast: true }, response: { status: 503 } };
    const canceled = { code: 'ERR_CANCELED' };
    await expect(onFailure(inlineError)).rejects.toBe(inlineError);
    await expect(onFailure(canceled)).rejects.toBe(canceled);
    expect(emitToast).not.toHaveBeenCalled();
  });
});
