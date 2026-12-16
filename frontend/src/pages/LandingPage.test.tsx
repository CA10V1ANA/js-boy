import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, MemoryRouter, Route, RouterProvider, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import {
  LandingPage,
  PublicHeader,
  PublicLayout,
} from './LandingPage';
import { PoliticaPrivacidadePage } from './PoliticaPrivacidadePage';

describe('PublicHeader', () => {
  it('abre e fecha a navegação móvel de forma acessível e expõe âncoras da página única e CTA de cadastro', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><PublicHeader whatsappHref="https://wa.me/5585988071980" /></MemoryRouter>);

    const menu = screen.getByRole('button', { name: 'Abrir menu' });
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    const drawer = document.getElementById('site-navigation');
    expect(drawer).toHaveAttribute('inert');
    expect(screen.queryByRole('link', { name: 'Sobre' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/cadastro');

    await user.click(menu);
    expect(screen.getByRole('button', { name: 'Fechar menu' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Falar com a JS Boy pelo WhatsApp' })).toHaveAttribute('href', 'https://wa.me/5585988071980');
    expect(drawer).not.toHaveAttribute('inert');
    expect(screen.getByRole('link', { name: 'Início' })).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Início' })).toHaveAttribute('aria-current', 'location');

    const servicosLink = screen.getByRole('link', { name: 'Serviços' });
    expect(servicosLink).toHaveAttribute('href', '/#servicos');
    await user.click(servicosLink);
    expect(drawer).toHaveAttribute('inert');
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('fecha o menu móvel ao pressionar Escape ou clicar fora', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <PublicHeader />
        <button type="button">Fora do menu</button>
      </MemoryRouter>,
    );

    const trigger = screen.getByRole('button', { name: 'Abrir menu' });
    await user.click(trigger);
    expect(screen.getByRole('button', { name: 'Fechar menu' })).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{Escape}');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Fora do menu' }));
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('Jornada pública em página única', () => {
  it('prioriza o cadastro, diferencia as rotas e aponta o orçamento direto ao formulário', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Entregas em Fortaleza, com uma ou várias paradas.');
    expect(screen.getByRole('region', { name: 'Simulação interativa de rota em Fortaleza' })).toBeInTheDocument();
    const links = screen.getAllByRole('link', { name: 'Criar minha conta' });
    expect(links).toHaveLength(3);
    links.forEach(link => expect(link).toHaveAttribute('href', '/cadastro'));
    const services = screen.getByRole('region', { name: 'Uma entrega ou várias na mesma rota?' });
    expect(within(services).getByText('Entrega direta')).toBeInTheDocument();
    expect(within(services).getByText('Múltiplas paradas')).toBeInTheDocument();
    expect(within(services).getByRole('link')).toHaveAttribute('href', '/#fluxo');
    const portal = screen.getByRole('region', { name: 'Suas entregas em um só lugar.' });
    expect(within(portal).getByRole('link', { name: 'Já tenho conta' })).toHaveAttribute('href', '/login');
    expect(within(portal).getByText('Exemplo do portal')).toBeInTheDocument();
    expect(within(portal).getByRole('link', { name: 'Pedir orçamento' })).toHaveAttribute('href', '/#orcamento');
    const question = screen.getByText('Como acompanho minha entrega?');
    await user.click(question);
    expect(question.closest('details')).toHaveAttribute('open');
    expect(screen.getByText(/Abra o link de acompanhamento/)).toBeVisible();
    const form = screen.getByRole('form');
    expect(form.closest('#orcamento')).not.toBeNull();
    expect(within(form).getByRole('textbox', { name: 'Nome' })).toBeInTheDocument();
    expect(within(form).getByRole('textbox', { name: 'Detalhes da entrega' })).toHaveAccessibleDescription(/coleta e entrega/);
    expect(within(form).getByRole('link', { name: 'Política de Privacidade' })).toHaveAttribute('href', '/politica-de-privacidade');
  });

  it('expõe âncoras e cadastro no rodapé sem subpáginas separadas', () => {
    render(
      <MemoryRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<LandingPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByText('empresajsboy@gmail.com').closest('a')).toHaveAttribute('href', 'mailto:empresajsboy@gmail.com');
    expect(within(footer).getByRole('link', { name: 'Serviços' })).toHaveAttribute('href', '/#servicos');
    expect(within(footer).getByRole('link', { name: 'Como funciona' })).toHaveAttribute('href', '/#fluxo');
    expect(within(footer).getByRole('link', { name: 'Portal do cliente' })).toHaveAttribute('href', '/#portal');
    expect(within(footer).getByRole('link', { name: 'Contato' })).toHaveAttribute('href', '/#contato');
    expect(within(footer).getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/cadastro');
  });

  it('preserva o rascunho de orçamento na Home ao abrir a política e voltar', async () => {
    const user = userEvent.setup();
    const router = createMemoryRouter([
      {
        element: <PublicLayout />,
        children: [
          { path: '/', element: <LandingPage /> },
          { path: '/politica-de-privacidade', element: <PoliticaPrivacidadePage /> },
        ],
      },
    ], { initialEntries: ['/'] });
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
