import { message } from '../i18n';
import { serverMessage } from '../i18n/server';
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import {
  clearStoredAuth, getAuthSessionRevision, getStoredToken, getStoredUser, updateStoredTokens,
} from './authStorage';
import { emitToast } from './toastBus';

const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

function apiBaseUrl() {
  const configured = import.meta.env.VITE_API_URL?.trim();
  const value = configured || (import.meta.env.DEV ? 'http://localhost:8080' : '');
  if (!value) throw new Error('VITE_API_URL deve ser configurada no build de produção.');
  const sameOriginPath = value.startsWith('/') && !value.startsWith('//');
  const url = sameOriginPath ? new URL(value, window.location.origin) : new URL(value);
  if (sameOriginPath && url.origin !== window.location.origin) {
    throw new Error('VITE_API_URL relativa deve usar a mesma origem da aplicação.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('VITE_API_URL deve usar HTTP ou HTTPS.');
  const insecureRemoteProduction = import.meta.env.PROD
    && url.protocol !== 'https:'
    && !loopbackHosts.has(url.hostname);
  if (insecureRemoteProduction) throw new Error('VITE_API_URL deve usar HTTPS fora do ambiente local.');
  return url.toString().replace(/\/$/, '');
}

export const api = axios.create({
  baseURL: apiBaseUrl(),
  withCredentials: true,
});

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean; _sessionRevision?: number; suppressErrorToast?: boolean };
let refresh: { revision: number; promise: Promise<string> } | null = null;

function requestPath(url?: string) {
  if (!url || !api.defaults.baseURL) return '';
  const base = new URL(api.defaults.baseURL);
  const target = new URL(url, base);
  const prefix = base.pathname.replace(/\/$/, '');
  return target.origin === base.origin && prefix && target.pathname.startsWith(`${prefix}/`)
    ? target.pathname.slice(prefix.length)
    : target.pathname;
}

function publicEndpoint(path: string) {
  return path.startsWith('/public/') || (path.startsWith('/auth/') && path !== '/auth/me');
}

async function refreshAccessToken(revision: number) {
  const response = await axios.post<{ token: string }>(
    `${api.defaults.baseURL}/auth/refresh`,
    {},
    {
      withCredentials: true,
      headers: { 'X-Correlation-ID': crypto.randomUUID() },
    }
  );
  if (revision !== getAuthSessionRevision()) {
    throw new Error(message("api.sessao.sem.renovacao"));
  }
  updateStoredTokens(response.data.token);
  return response.data.token;
}

api.interceptors.request.use((config: RetryConfig) => {
  config._sessionRevision = getAuthSessionRevision();
  config.headers['X-Correlation-ID'] ??= crypto.randomUUID();
  const token = getStoredToken();
  if (token && !publicEndpoint(requestPath(config.url))) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use((response) => response, async (reason: AxiosError<{ message?: string; code?: string }>) => {
  if (reason.code === 'ERR_CANCELED') return Promise.reject(reason);
  const status = reason.response?.status;
  const config = reason.config as RetryConfig | undefined;
  const path = requestPath(config?.url);
  const revision = getAuthSessionRevision();

  if (status === 401 && config && !publicEndpoint(path)) {
    if (config._sessionRevision !== revision) return Promise.reject(reason);
    if (!config._retry && getStoredUser()) {
      config._retry = true;
      try {
        const cachedToken = getStoredToken();
        if (cachedToken && config.headers.Authorization !== `Bearer ${cachedToken}`) {
          return api(config);
        }
        if (refresh?.revision !== revision) {
          const promise = refreshAccessToken(revision).finally(() => {
            if (refresh?.revision === revision) refresh = null;
          });
          refresh = { revision, promise };
        }
        const token = await refresh.promise;
        if (revision !== getAuthSessionRevision()) return Promise.reject(reason);
        config.headers.Authorization = `Bearer ${token}`;
        return api(config);
      } catch {
        if (revision === getAuthSessionRevision()) clearStoredAuth();
        return Promise.reject(reason);
      }
    }
    clearStoredAuth();
    return Promise.reject(reason);
  }

  if (config?.suppressErrorToast || publicEndpoint(path) || path === '/auth/me' || path === '/conta' || path.startsWith('/conta/')) {
    return Promise.reject(reason);
  }

  const errorMessage = reason.response?.data?.message || reason.message || message("api.erro.inesperado.tente.novamente.mais.tarde");
  emitToast(serverMessage(errorMessage, reason.response?.data?.code), 'error');
  return Promise.reject(reason);
});
