import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, MemoryRouter, Route, RouterProvider, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { CompaniesPage, ContactPage, HowItWorksPage, LandingPage, PublicHeader, PublicLayout, ServicesPage } from './LandingPage';
import { PoliticaPrivacidadePage } from './PoliticaPrivacidadePage';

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
  it('mostra como pedir uma entrega e mantém as duas chamadas no mesmo formulário', () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);

    const steps = within(screen.getByRole('region', { name: 'Como funciona' })).getAllByRole('listitem');
    expect(steps.map(step => step.textContent)).toEqual([
      'Informe o trajeto', 'Combine o valor', 'Acompanhe a entrega',
    ]);

    const quoteLinks = screen.getAllByRole('link', { name: 'Pedir orçamento' });
    expect(quoteLinks.map(link => link.getAttribute('href'))).toEqual(['/contato', '/contato']);
  });

  it('abre o contato pelo rodapé no topo e transfere o foco para o conteúdo', async () => {
    const user = userEvent.setup();
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    vi.stubGlobal('scrollY', 1000);
    try {
      render(
        <MemoryRouter>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route index element={<LandingPage />} />
              <Route path="contato" element={<ContactPage />} />
            </Route>
          </Routes>
        </MemoryRouter>,
      );
      await user.click(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Contato' }));
      expect(screen.getByRole('heading', { level: 1, name: 'Peça seu orçamento' })).toBeInTheDocument();
      expect(scrollTo).toHaveBeenCalledWith(0, 0);
      expect(screen.getByRole('main')).toHaveFocus();
    } finally {
      vi.unstubAllGlobals();
      scrollTo.mockRestore();
    }
  });

  it('explica o portal e oferece caminhos distintos para clientes novos e existentes', () => {
    render(<MemoryRouter><CompaniesPage /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1, name: 'Suas entregas e pagamentos em um só lugar' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Criar minha conta' })).toHaveAttribute('href', '/cadastro');
    expect(screen.getByRole('link', { name: 'Entrar no portal' })).toHaveAttribute('href', '/login');
  });

  it('explica a entrega e oferece orçamento antes do cadastro', () => {
    render(<MemoryRouter><HowItWorksPage /></MemoryRouter>);
    expect(screen.getByText('Você pode pedir orçamento sem criar conta.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pedir orçamento' })).toHaveAttribute('href', '/contato');
    expect(screen.getByRole('link', { name: 'Conhecer o portal' })).toHaveAttribute('href', '/para-empresas');
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('mostra os dois tipos de trajeto e oferece orçamento', () => {
    render(<MemoryRouter><ServicesPage /></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Pedir orçamento' })).toHaveAttribute('href', '/contato');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('apresenta o formulário antes dos canais alternativos e orienta o uso dos dados', () => {
    render(<MemoryRouter><ContactPage /></MemoryRouter>);
    expect(screen.getByRole('textbox', { name: 'Nome' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Política de Privacidade' })).toHaveAttribute('href', '/politica-de-privacidade');
    expect(screen.getByRole('textbox', { name: 'Detalhes da entrega' })).toHaveAccessibleDescription(/coleta e entrega/);
  });

  it('preserva o orçamento ao abrir a política e voltar', async () => {
    const user = userEvent.setup();
    const router = createMemoryRouter([
      {
        element: <PublicLayout />,
        children: [
          { path: '/contato', element: <ContactPage /> },
          { path: '/politica-de-privacidade', element: <PoliticaPrivacidadePage /> },
        ],
      },
    ], { initialEntries: ['/contato'] });
    render(<RouterProvider router={router} />);

    const form = within(screen.getByRole('form', { name: 'Pedir orçamento' }));
    await user.type(form.getByRole('textbox', { name: 'Detalhes da entrega' }), 'Coleta de teste no Centro');
    await user.type(form.getByRole('textbox', { name: 'E-mail' }), 'teste@exemplo.com');
    await user.click(form.getByRole('link', { name: 'Política de Privacidade' }));
    const index = within(screen.getByRole('navigation', { name: 'Nesta página' }));
    expect(index.getByRole('link', { name: 'Seus direitos' })).toHaveAttribute('href', '#direitos');

    await act(async () => { await router.navigate(-1); });

    expect(screen.getByRole('textbox', { name: 'Detalhes da entrega' })).toHaveValue('Coleta de teste no Centro');
    expect(screen.getByRole('textbox', { name: 'E-mail' })).toHaveValue('teste@exemplo.com');
  });
});
