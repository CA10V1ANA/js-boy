import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginPage } from './LoginPage';
import { useAuth } from '../contexts/AuthContext';

vi.mock('../contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

function renderLoginPage() {
  render(
    <MemoryRouter initialEntries={['/login']}>
      <LoginPage />
    </MemoryRouter>,
  );
  return within(document.querySelector('.clientLoginForm') as HTMLElement);
}

describe('LoginPage', () => {
  beforeEach(() => {
    mockedUseAuth.mockReset();
  });

  it('exibe erros de validacao quando o formulario e enviado vazio', async () => {
    mockedUseAuth.mockReturnValue({ autenticado: false, carregando: false, login: vi.fn(), usuario: null, token: null, entrarGoogle: vi.fn(), atualizarPerfil: vi.fn(), logout: vi.fn() });
    const user = userEvent.setup();
    const form = renderLoginPage();

    await user.clear(form.getByLabelText('E-mail'));
    await user.clear(form.getByLabelText('Senha'));
    await user.click(form.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('Informe o e-mail')).toBeInTheDocument();
    expect(await screen.findByText('Informe a senha')).toBeInTheDocument();
  });

  it('permite mostrar e ocultar a senha', async () => {
    mockedUseAuth.mockReturnValue({ autenticado: false, carregando: false, login: vi.fn(), usuario: null, token: null, entrarGoogle: vi.fn(), atualizarPerfil: vi.fn(), logout: vi.fn() });
    const user = userEvent.setup();
    const form = renderLoginPage();
    const password = form.getByLabelText('Senha');

    expect(password).toHaveAttribute('type', 'password');
    await user.click(form.getByRole('button', { name: 'Mostrar senha' }));
    expect(password).toHaveAttribute('type', 'text');
    await user.click(form.getByRole('button', { name: 'Ocultar senha' }));
    expect(password).toHaveAttribute('type', 'password');
  });

  it('chama login e nao mostra erro quando as credenciais sao validas', async () => {
    const login = vi.fn().mockResolvedValue(undefined);
    mockedUseAuth.mockReturnValue({ autenticado: false, carregando: false, login, usuario: null, token: null, entrarGoogle: vi.fn(), atualizarPerfil: vi.fn(), logout: vi.fn() });
    const user = userEvent.setup();
    const form = renderLoginPage();

    await user.type(form.getByLabelText('E-mail'), 'usuario@exemplo.com');
    await user.type(form.getByLabelText('Senha'), 'senha-segura');
    await user.click(form.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => expect(login).toHaveBeenCalledWith('usuario@exemplo.com', 'senha-segura'));
    expect(screen.queryByText('E-mail ou senha inválidos.')).not.toBeInTheDocument();
  });

  it('mostra mensagem de erro quando o login falha', async () => {
    const login = vi.fn().mockRejectedValue({ isAxiosError: true, response: { status: 401 } });
    mockedUseAuth.mockReturnValue({ autenticado: false, carregando: false, login, usuario: null, token: null, entrarGoogle: vi.fn(), atualizarPerfil: vi.fn(), logout: vi.fn() });
    const user = userEvent.setup();
    const form = renderLoginPage();

    await user.type(form.getByLabelText('E-mail'), 'usuario@exemplo.com');
    await user.type(form.getByLabelText('Senha'), 'senha-incorreta');
    await user.click(form.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('E-mail ou senha inválidos.')).toBeInTheDocument();
  });

  it('não preenche credenciais e oferece cadastro exclusivo de cliente', () => {
    mockedUseAuth.mockReturnValue({ autenticado: false, carregando: false, login: vi.fn(), usuario: null, token: null, entrarGoogle: vi.fn(), atualizarPerfil: vi.fn(), logout: vi.fn() });
    const form = renderLoginPage();

    expect(form.getByLabelText('E-mail')).toHaveValue('');
    expect(form.getByLabelText('Senha')).toHaveValue('');
    expect(screen.getByRole('link', { name: 'Criar conta como cliente' })).toHaveAttribute('href', '/cadastro');
    expect(screen.queryByText(/sou funcionário|sou entregador/i)).not.toBeInTheDocument();
  });

  it('prioriza o formulário de login e mantém cadastro e recuperação como links', () => {
    mockedUseAuth.mockReturnValue({ autenticado: false, carregando: false, login: vi.fn(), usuario: null, token: null, entrarGoogle: vi.fn(), atualizarPerfil: vi.fn(), logout: vi.fn() });
    renderLoginPage();

    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^Entrar$/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Criar conta como cliente' })).toHaveAttribute('href', '/cadastro');
    const forgotPassword = screen.getByRole('link', { name: 'Esqueci minha senha' });
    expect(forgotPassword).toHaveAttribute('href', '/esqueci-senha');
    expect(forgotPassword).toHaveClass('forgotPasswordLink');
    expect(screen.getByLabelText('Senha').compareDocumentPosition(forgotPassword) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
