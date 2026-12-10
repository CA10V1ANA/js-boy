import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import {
  clearStoredAuth, getAuthSessionRevision, getStoredToken, getStoredUser,
  storeAuth, storeUser, subscribeAuthSession, UsuarioAutenticado,
} from '../services/authStorage';
import { clearFinancialIntents } from '../services/financialIntent';

type LoginResponse = { token: string; usuario: UsuarioAutenticado };
type AuthContextValue = {
  token: string | null; usuario: UsuarioAutenticado | null; autenticado: boolean;
  entrarGoogle: (credencial: string, cliente?: unknown) => Promise<void>;
  carregando: boolean; login: (email: string, senha: string) => Promise<void>; logout: () => void;
  atualizarPerfil: (dados: Partial<Pick<UsuarioAutenticado, 'nome' | 'email' | 'vinculoOperacionalAtivo'>>) => void;
};
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [usuario, setUsuario] = useState<UsuarioAutenticado | null>(() => getStoredUser());
  const [carregando, setCarregando] = useState(() => Boolean(getStoredUser()));

  useEffect(() => subscribeAuthSession(() => {
    setToken(getStoredToken());
    setUsuario(getStoredUser());
  }), []);

  useEffect(() => {
    if (!getStoredUser()) { setCarregando(false); return; }
    let active = true;
    const revision = getAuthSessionRevision();
    api.get<UsuarioAutenticado>('/auth/me').then((response) => {
      if (active && revision === getAuthSessionRevision()) storeUser(response.data);
    }).catch(() => {
      if (active && revision === getAuthSessionRevision()) clearStoredAuth();
    }).finally(() => { if (active) setCarregando(false); });
    return () => { active = false; };
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    token, usuario, autenticado: Boolean(token && usuario), carregando,
    atualizarPerfil(dados) {
      if (!usuario) return;
      const atualizado = { ...usuario, ...dados };
      storeUser(atualizado);
    },
    async login(email, senha) {
      const response = await api.post<LoginResponse>('/auth/login', { email, senha });
      storeAuth(response.data.token, response.data.usuario);
    },
    async entrarGoogle(credencial, cliente) {
      const response = await api.post<LoginResponse>('/auth/google', { credencial, cliente });
      storeAuth(response.data.token, response.data.usuario);
    },
    logout() {
      void api.post('/auth/logout').catch(() => undefined);
      clearFinancialIntents();
      clearStoredAuth();
    },
  }), [token, usuario, carregando]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return context;
}
