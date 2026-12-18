import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../services/api';
import { EsqueciSenhaPage, RedefinirSenhaPage } from './EsqueciSenhaPage';

vi.mock('../services/api', () => ({
  api: { post: vi.fn() },
}));

const mockedPost = vi.mocked(api.post);

function renderPage() {
  render(
    <MemoryRouter>
      <EsqueciSenhaPage />
    </MemoryRouter>,
  );
}

describe('EsqueciSenhaPage', () => {
  beforeEach(() => {
    mockedPost.mockReset();
  });

  it('apresenta a ação de retorno como navegação secundária', () => {
    renderPage();

    expect(screen.getByText('Informe o e-mail que você usa para entrar. A equipe da JS Boy vai analisar seu pedido.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar ao login' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Voltar ao login' })).toHaveClass('authBackLink');
  });

  it('confirma o pedido sem informar se o e-mail está cadastrado', async () => {
    mockedPost.mockResolvedValue({ status: 202 });
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText('E-mail'), 'cliente@exemplo.com');
    await user.click(screen.getByRole('button', { name: 'Pedir ajuda à equipe' }));

    await waitFor(() => expect(mockedPost).toHaveBeenCalledWith('/auth/password/request', { email: 'cliente@exemplo.com' }));
    expect(await screen.findByRole('heading', { name: 'Pedido recebido' })).toBeInTheDocument();
    expect(screen.getByText('Se esse e-mail estiver cadastrado, a equipe da JS Boy vai analisar seu pedido.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar ao login' })).toHaveClass('authBackLink');
  });

  it('só envia a nova senha após confirmar e permite voltar ao login', async () => {
    mockedPost.mockResolvedValue({ status: 204 });
    const user = userEvent.setup();
    render(<MemoryRouter><RedefinirSenhaPage /></MemoryRouter>);
    await user.type(screen.getByLabelText('Código de recuperação'), 'codigo-de-teste');
    await user.type(screen.getByLabelText('Nova senha'), 'SenhaDeTeste123');
    const confirmar = screen.getByLabelText('Confirme a nova senha');
    await user.type(confirmar, 'SenhaDeTeste12');
    await user.click(screen.getByRole('button', { name: 'Salvar nova senha' }));
    expect(await screen.findByText('As senhas não coincidem.')).toBeInTheDocument();
    expect(mockedPost).not.toHaveBeenCalled();
    await user.type(confirmar, '3');
    await user.click(screen.getByRole('button', { name: 'Salvar nova senha' }));
    expect(await screen.findByText(/As sessões anteriores foram encerradas/)).toBeInTheDocument();
    expect(mockedPost).toHaveBeenCalledExactlyOnceWith('/auth/password/reset', {
      token: 'codigo-de-teste', novaSenha: 'SenhaDeTeste123',
    });
    expect(screen.getByRole('link', { name: 'Voltar ao login' })).toHaveAttribute('href', '/login');
  });

  it('mostra um erro genérico se o pedido não puder ser enviado', async () => {
    mockedPost.mockRejectedValue(new Error('Falha de conexão'));
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText('E-mail'), 'cliente@exemplo.com');
    await user.click(screen.getByRole('button', { name: 'Pedir ajuda à equipe' }));

    expect(await screen.findByText('Não foi possível enviar o pedido. Tente novamente.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Pedido recebido' })).not.toBeInTheDocument();
  });
});
