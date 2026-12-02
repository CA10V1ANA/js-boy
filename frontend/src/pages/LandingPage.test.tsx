import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { CompaniesPage, ContactPage, HowItWorksPage, PublicHeader, ServicesPage } from './LandingPage';

describe('PublicHeader', () => {
  it('abre e fecha a navegação móvel de forma acessível', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><PublicHeader /></MemoryRouter>);

    const menu = screen.getByRole('button', { name: 'Abrir menu' });
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'Sobre' })).not.toBeInTheDocument();

    await user.click(menu);
    expect(screen.getByRole('button', { name: 'Fechar menu' })).toHaveAttribute('aria-expanded', 'true');

    await user.click(screen.getByRole('link', { name: 'Serviços' }));
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toHaveAttribute('aria-expanded', 'false');
  });
});


describe('Jornada pública do cliente', () => {
  it('explica o portal e oferece caminhos distintos para clientes novos e existentes', () => {
    render(<MemoryRouter><CompaniesPage /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1, name: 'Suas entregas e pagamentos em um só lugar' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Criar minha conta' })).toHaveAttribute('href', '/cadastro');
    expect(screen.getByRole('link', { name: 'Já sou cliente' })).toHaveAttribute('href', '/login');
    expect(screen.getByText('Criar a conta não confirma uma contratação. Cada solicitação é avaliada pela JS Boy.')).toBeInTheDocument();
    expect(screen.queryByText('Cadastro criado pela JS Boy')).not.toBeInTheDocument();
  });

  it('orienta a entrada no portal após o cadastro e oferece uma ação após os passos', () => {
    render(<MemoryRouter><HowItWorksPage /></MemoryRouter>);
    expect(screen.getByText('Crie sua conta como cliente e entre no portal.')).toBeInTheDocument();
    expect(screen.queryByText(/O cadastro não é público/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Criar minha conta' })).toHaveAttribute('href', '/cadastro');
  });

  it('permite continuar a contratação após ler os serviços', () => {
    render(<MemoryRouter><ServicesPage /></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Falar com a equipe' })).toHaveAttribute('href', '/contato');
  });

  it('apresenta o formulário antes dos canais alternativos e orienta o uso dos dados', () => {
    render(<MemoryRouter><ContactPage /></MemoryRouter>);
    expect(screen.getByRole('textbox', { name: 'Nome' })).toBeInTheDocument();
    expect(screen.getByText(/apenas Empresa é opcional/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Política de Privacidade' })).toHaveAttribute('href', '/politica-de-privacidade');
    expect(screen.getByRole('textbox', { name: 'Mensagem' })).toHaveAttribute('placeholder', expect.stringContaining('coleta'));
  });
});
