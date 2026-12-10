import { PerfilAcesso } from '../types';

export const USER_KEY = 'jsboy.usuario';

export type UsuarioAutenticado = {
  id: string; nome: string; email: string; perfil: PerfilAcesso; vinculoOperacionalAtivo?: boolean;
};

const perfis: PerfilAcesso[] = ['PROPRIETARIO', 'ENTREGADOR', 'CLIENTE', 'FUNCIONARIO'];

let accessTokenMemory: string | null = null;
let sessionRevision = 0;
const sessionSubscribers = new Set<() => void>();

export function subscribeAuthSession(subscriber: () => void) {
  sessionSubscribers.add(subscriber);
  return () => { sessionSubscribers.delete(subscriber); };
}

function notifyAuthSession() {
  sessionSubscribers.forEach(subscriber => subscriber());
}

function isStoredUser(value: unknown): value is UsuarioAutenticado {
  if (!value || typeof value !== 'object') return false;
  const user = value as Partial<UsuarioAutenticado>;
  return typeof user.id === 'string' && typeof user.nome === 'string'
    && typeof user.email === 'string' && typeof user.perfil === 'string'
    && perfis.includes(user.perfil as PerfilAcesso);
}

export const getStoredToken = () => accessTokenMemory;
export const getAuthSessionRevision = () => sessionRevision;

export function getStoredUser(): UsuarioAutenticado | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isStoredUser(parsed)) { localStorage.removeItem(USER_KEY); return null; }
    return parsed;
  } catch { localStorage.removeItem(USER_KEY); return null; }
}

export function storeAuth(token: string, usuario: UsuarioAutenticado) {
  sessionRevision += 1;
  accessTokenMemory = token;
  storeUser(usuario);
}

export function updateStoredTokens(token: string) {
  accessTokenMemory = token;
  notifyAuthSession();
}

export function storeUser(usuario: UsuarioAutenticado) {
  localStorage.setItem(USER_KEY, JSON.stringify(usuario));
  notifyAuthSession();
}

export function clearStoredAuth() {
  sessionRevision += 1;
  accessTokenMemory = null;
  localStorage.removeItem(USER_KEY);
  notifyAuthSession();
}
