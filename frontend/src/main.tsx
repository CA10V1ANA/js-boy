import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './p1-vars.css';
import './p1.css';
import './p2.css';
import './price.css';
import './portal.css';
import './overview.css';
import './themes.css';
import './account.css';

const root = createRoot(document.getElementById('root')!);

async function start() {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (url || key) {
    if (!url || !key?.startsWith('sb_publishable_')) {
      throw new Error('Configure a URL e a chave publicável do Supabase.');
    }
    const { createOwnerClient, OwnerApp } = await import('./features/owner/OwnerApp');
    const client = createOwnerClient(url, key);
    root.render(<StrictMode><OwnerApp client={client} /></StrictMode>);
    return;
  }

  const { LegacyApp } = await import('./legacyApp');
  root.render(<StrictMode><LegacyApp /></StrictMode>);
}

void start().catch(() => {
  root.render(
    <main className="page">
      <h1>JS BOY</h1>
      <p role="alert">Não foi possível abrir o sistema. Confira a configuração da aplicação e recarregue a página.</p>
    </main>,
  );
});
