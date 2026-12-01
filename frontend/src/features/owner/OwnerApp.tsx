import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { Package } from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { OwnerDashboard } from './OwnerDashboard';
import { ownerOperations } from './ownerOperations';
import './owner.css';

export function createOwnerClient(url: string, publishableKey: string) {
  const endpoint = new URL(url);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname);
  if (endpoint.protocol !== 'https:' && !(local && endpoint.protocol === 'http:')) {
    throw new Error('O Supabase requer HTTPS fora do ambiente local.');
  }
  return createClient(url, publishableKey);
}

function OwnerLogin({ client }: { client: SupabaseClient }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setError('');
    setBusy(true);
    try {
      const { error: authError } = await client.auth.signInWithPassword({
        email: String(fields.get('email')).trim(),
        password: String(fields.get('password')),
      });
      if (authError) setError('Não foi possível entrar. Confira seu e-mail e senha e tente novamente.');
    } catch {
      setError('Não foi possível conectar. Confira sua internet e tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="ownerLogin">
      <section className="panelCard ownerLoginCard" aria-labelledby="owner-login-title">
        <span className="brandMark"><Package size={22} aria-hidden="true" /></span>
        <h1 id="owner-login-title">Painel da JS Boy</h1>
        <form className="ownerLoginForm" onSubmit={signIn}>
          <label>E-mail
            <input name="email" type="email" inputMode="email" autoComplete="username" required />
          </label>
          <label>Senha
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          {error && <p className="fieldError" role="alert">{error}</p>}
          <button type="submit" className="primaryButton" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        </form>
      </section>
    </main>
  );
}

export function OwnerApp({ client }: { client: SupabaseClient }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const operations = useMemo(() => ownerOperations(client), [client]);

  useEffect(() => {
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, current) => setSession(current));
    return () => subscription.unsubscribe();
  }, [client]);

  async function signOut() {
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) throw error;
  }

  if (session === undefined) {
    return <main className="page"><p role="status">Abrindo o painel…</p></main>;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={session ? <Navigate replace to="/dashboard" /> : <OwnerLogin client={client} />} />
        <Route path="/dashboard" element={session ? <OwnerDashboard key={session.user.id} operations={operations} email={session.user.email} onSignOut={signOut} /> : <Navigate replace to="/login" />} />
        <Route path="/" element={<Navigate replace to="/dashboard" />} />
        <Route path="/app" element={<Navigate replace to="/dashboard" />} />
        <Route path="*" element={<main className="page"><h1>Página indisponível</h1><a href="/dashboard">Abrir painel do proprietário</a></main>} />
      </Routes>
    </BrowserRouter>
  );
}
