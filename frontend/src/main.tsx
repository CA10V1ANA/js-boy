import './preferences';
import React from 'react';
import ReactDOM from 'react-dom/client';
import type { ReactNode } from 'react';
import { createBrowserRouter, Navigate, RouterProvider, useLocation } from 'react-router-dom';
import './styles.css';
import './p1-vars.css';
import './p1.css';
import './p2.css';
import './price.css';
import './portal.css';
import './overview.css';
import './themes.css';
import './account.css';
import './responsive.css';
import './landing.css';
import './home.css';
import './client.css';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { AppLayout } from './layouts/AppLayout';
import { DashboardPage } from './pages/DashboardPage';
import { ClientesPage } from './pages/ClientesPage';
import { ContatosPage } from './pages/ContatosPage';
import { EntregadoresPage } from './pages/EntregadoresPage';
import { EntregasPage } from './pages/EntregasPage';
import { EntregadorOverviewPage } from './pages/EntregadorOverviewPage';
import { ConversasPage } from './pages/ConversasPage';
import { NotificacoesPage } from './pages/NotificacoesPage';
import { EnderecosPage } from './pages/EnderecosPage';
import { MeuPerfilPage } from './pages/MeuPerfilPage';
import { SegurancaConta } from './components/SegurancaConta';
import { ClientePagamentosPage } from './pages/ClientePagamentosPage';
import { AjudaPage } from './pages/AjudaPage';
import { MinhasEntregasPage } from './pages/MinhasEntregasPage';
import { MeuFaturamentoPage } from './pages/MeuFaturamentoPage';
import { ConfiguracaoPrecoPage } from './pages/ConfiguracaoPrecoPage';
import { PagamentosPage } from './pages/PagamentosPage';
import { RelatoriosPage } from './pages/RelatoriosPage';
import { ClientePortalPage } from './pages/ClientePortalPage';
import { AuditoriaPage } from './pages/AuditoriaPage';
import { UsuariosPage } from './pages/UsuariosPage';
import { ConfiguracaoEmpresaPage } from './pages/ConfiguracaoEmpresaPage';
import { RastreamentoPage } from './pages/RastreamentoPage';
import { PrivacidadePage } from './pages/PrivacidadePage';
import { RazaoFinanceiraPage } from './pages/RazaoFinanceiraPage';
import { PoliticaPrivacidadePage } from './pages/PoliticaPrivacidadePage';
import { EsqueciSenhaPage, RedefinirSenhaPage } from './pages/EsqueciSenhaPage';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { RoleRoute } from './routes/RoleRoute';
import { roleHomePath } from './routes/roleHome';
import { useAreaOperacional } from './hooks/useAreaOperacional';
import { AuthSplitPage } from './pages/AuthSplitPage';
import {
  LandingPage, NotFoundPage, PublicLayout,
} from './pages/LandingPage';

function HomeRedirect() {
  const { usuario } = useAuth();
  return <Navigate to={usuario ? roleHomePath(usuario.perfil) : '/login'} replace />;
}

function CaixaDeEntrada({ children }: { children: ReactNode }) {
  const operacional = useAreaOperacional();
  const { pathname, search, hash } = useLocation();
  return operacional
    ? <Navigate to={{ pathname: '/operacional' + pathname.replace(/\/+$/, '').toLowerCase(), search, hash }} replace />
    : children;
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'servicos', element: <Navigate to="/#servicos" replace /> },
      { path: 'como-funciona', element: <Navigate to="/#fluxo" replace /> },
      { path: 'para-empresas', element: <Navigate to="/#portal" replace /> },
      { path: 'contato', element: <Navigate to="/#contato" replace /> },
      { path: 'politica-de-privacidade', element: <PoliticaPrivacidadePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    element: <AuthSplitPage />,
    children: [
      { path: '/login', element: null },
      { path: '/cadastro', element: null },
    ],
  },
  { path: '/verificar-email', element: <Navigate to="/login" replace /> },
  { path: '/esqueci-senha', element: <EsqueciSenhaPage /> },
  { path: '/redefinir-senha', element: <RedefinirSenhaPage /> },
  { path: '/rastrear/:token', element: <RastreamentoPage /> },
  {
    element: <ProtectedRoute />,
    children: [{
      element: <AppLayout />,
      children: [
        { path: '/app', element: <HomeRedirect /> },
        { path: '/conversas', element: <CaixaDeEntrada><ConversasPage /></CaixaDeEntrada> },
        { path: '/notificacoes', element: <CaixaDeEntrada><NotificacoesPage /></CaixaDeEntrada> },
        { path: '/ajuda', element: <AjudaPage /> },
        {
          element: <RoleRoute perfis={['PROPRIETARIO']} />,
          children: [
            { path: '/dashboard', element: <DashboardPage /> }, { path: '/clientes', element: <ClientesPage /> },
            { path: '/contatos', element: <ContatosPage /> },
            { path: '/entregadores', element: <EntregadoresPage /> }, { path: '/entregas', element: <EntregasPage /> },
            { path: '/pagamentos', element: <PagamentosPage /> }, { path: '/relatorios', element: <RelatoriosPage /> },
            { path: '/auditoria', element: <AuditoriaPage /> }, { path: '/usuarios', element: <UsuariosPage /> },
            { path: '/configuracoes/preco', element: <ConfiguracaoPrecoPage /> },
            { path: '/configuracoes/empresa', element: <ConfiguracaoEmpresaPage /> },
            { path: '/privacidade', element: <PrivacidadePage /> },
            { path: '/financeiro', element: <RazaoFinanceiraPage /> },
            { path: '/conta', element: <main className="page profilePage"><div className="panelCard profileSecurityCard"><SegurancaConta /></div></main> },
          ],
        },
        {
          element: <RoleRoute perfis={['ENTREGADOR', 'FUNCIONARIO', 'PROPRIETARIO']} operacional />,
          children: [
            { path: '/operacional', element: <EntregadorOverviewPage /> },
            { path: '/operacional/ajuda', element: <AjudaPage /> },
            { path: '/operacional/conversas', element: <ConversasPage /> },
            { path: '/operacional/notificacoes', element: <NotificacoesPage /> },
            { path: '/meu-perfil', element: <MeuPerfilPage /> },
            { path: '/minhas-entregas', element: <MinhasEntregasPage /> },
            { path: '/meu-faturamento', element: <MeuFaturamentoPage /> },
          ],
        },
        {
          element: <RoleRoute perfis={['CLIENTE']} />,
          children: [
            { path: '/portal', element: <ClientePortalPage key="/portal" /> },
            { path: '/portal/entregas', element: <ClientePortalPage key="/portal/entregas" /> },
            { path: '/portal/conta', element: <ClientePortalPage key="/portal/conta" /> },
            { path: '/portal/enderecos', element: <EnderecosPage /> },
            { path: '/portal/pagamentos', element: <ClientePagamentosPage /> },
            { path: '/minha-conta', element: <Navigate to="/portal/conta" replace /> },
          ],
        },
      ],
    }],
  },
]);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><ToastProvider><AuthProvider><RouterProvider router={router} /></AuthProvider></ToastProvider></React.StrictMode>,
);
