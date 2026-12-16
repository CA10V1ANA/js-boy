import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { CadastroClientePage } from './CadastroClientePage';

vi.mock('../contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../services/api', () => ({
  api: { post: vi.fn() },
}));

const mockedUseAuth = vi.mocked(useAuth);
const mockedPost = vi.mocked(api.post);
const entrarGoogle = vi.fn();

function renderCadastro(credencial?: string) {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/cadastro', state: credencial ? { credencial } : null }]}>
      <Routes>
        <Route path="/cadastro" element={<CadastroClientePage />} />
        <Route path="/portal" element={<h1>Portal do cliente</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('CadastroClientePage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockedUseAuth.mockReturnValue({
      autenticado: false,
      carregando: false,
      login: vi.fn(),
      usuario: null,
      token: null,
      entrarGoogle,
      atualizarPerfil: vi.fn(),
      logout: vi.fn(),
    });
  });

  it('envia nome, e-mail, telefone e senha e direciona ao login', async () => {
    mockedPost.mockResolvedValueOnce({ status: 201 });
    const user = userEvent.setup();
    renderCadastro();

    expect(screen.getByText('Fortaleza, CE')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pedir orçamento sem cadastro' })).toHaveAttribute('href', '/#orcamento');
    expect(screen.getByRole('textbox', { name: 'Nome' })).toBeRequired();
    expect(screen.queryByRole('textbox', { name: /cpf|cnpj|logradouro|bairro|cidade|número/i })).not.toBeInTheDocument();

    await user.type(screen.getByRole('textbox', { name: 'Nome' }), 'Cliente de teste');
    await user.type(screen.getByRole('textbox', { name: 'E-mail' }), 'Cliente@Exemplo.com');
    await user.type(screen.getByRole('textbox', { name: 'Telefone' }), '85999998888');
    await user.tab();
    expect(screen.getByRole('textbox', { name: 'Telefone' })).toHaveValue('(85) 99999-8888');

    const senha = screen.getByLabelText('Senha', { exact: true });
    expect(senha).toHaveAccessibleDescription(/12 caracteres.*maiúscula.*minúscula.*número/);
    await user.type(senha, 'SenhaDeTeste123');
    await user.click(screen.getByRole('button', { name: 'Criar conta de cliente' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Conta criada. Você já pode entrar.');
    expect(screen.getByRole('link', { name: 'Entrar na conta' })).toHaveAttribute('href', '/login');
    expect(mockedPost).toHaveBeenCalledExactlyOnceWith('/auth/cadastro-cliente', {
      cliente: { nome: 'Cliente de teste', email: 'cliente@exemplo.com', telefone: '85999998888' },
      senha: 'SenhaDeTeste123',
    });
  });

  it('completa o cadastro pelo Google com nome e telefone', async () => {
    const user = userEvent.setup();
    renderCadastro('credencial-de-teste');

    expect(screen.queryByRole('textbox', { name: 'E-mail' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Senha', { exact: true })).not.toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Nome' }), 'Cliente Google');
    await user.type(screen.getByRole('textbox', { name: 'Telefone' }), '+55 (85) 3333-4444');
    await user.click(screen.getByRole('button', { name: 'Criar conta de cliente' }));

    expect(entrarGoogle).toHaveBeenCalledExactlyOnceWith('credencial-de-teste', {
      nome: 'Cliente Google', telefone: '558533334444',
    });
    expect(mockedPost).not.toHaveBeenCalled();
    expect(await screen.findByRole('heading', { name: 'Portal do cliente' })).toBeInTheDocument();
  });
});
