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
    expect(screen.queryByRole('link', { name: 'Sobre' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/cadastro');
    expect(screen.getByRole('link', { name: 'Falar com a JS Boy pelo WhatsApp' })).toHaveAttribute('href', 'https://wa.me/5585988071980');

    await user.click(menu);
    expect(screen.getByRole('button', { name: 'Fechar menu' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Início' })).toHaveFocus();

    const servicosLink = screen.getByRole('link', { name: 'Serviços' });
    expect(servicosLink).toHaveAttribute('href', '/#servicos');
    await user.click(servicosLink);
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
  it('renderiza a vitrine única com rota interativa, serviços, fluxo, abas do portal e formulário de orçamento integrado', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><LandingPage /></MemoryRouter>);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Entregas em Fortaleza com rota clara e acerto direto.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Simulação interativa de rota em Fortaleza' })).toBeInTheDocument();

    const cadastroLinks = screen.getAllByRole('link', { name: 'Criar conta de cliente' });
    expect(cadastroLinks.length).toBeGreaterThanOrEqual(2);
    expect(cadastroLinks.every((link) => link.getAttribute('href') === '/cadastro')).toBe(true);
    expect(screen.getByRole('link', { name: 'Pedir orçamento sem cadastro' })).toHaveAttribute('href', '/#contato');

    const servicesSection = screen.getByRole('region', { name: 'O que colocamos na rua todos os dias.' });
    expect(within(servicesSection).getByText('Coleta e entrega direta')).toBeInTheDocument();
    expect(within(servicesSection).getByText('Vários destinos em um único pedido')).toBeInTheDocument();
    expect(within(servicesSection).getByText('Pagamento claro e baixa objetiva')).toBeInTheDocument();

    const flowSection = screen.getByRole('region', { name: 'Do endereço inicial até a baixa confirmada.' });
    const flowButtons = within(flowSection.querySelector('.jsb-flow-columns') as HTMLElement).getAllByRole('button');
    expect(flowButtons).toHaveLength(4);
    expect(flowButtons[0]).toHaveAttribute('aria-pressed', 'true');
    await user.click(flowButtons[2]);
    expect(flowButtons[2]).toHaveAttribute('aria-pressed', 'true');
    expect(flowButtons[0]).toHaveAttribute('aria-pressed', 'false');

    const portalSection = screen.getByRole('region', { name: 'Use com conta no Portal ou peça avulso.' });
    const tablist = within(portalSection).getByRole('tablist', {
      name: 'Alternar entre Conta no Portal e Pedido avulso',
    });
    const portalTab = within(tablist).getByRole('tab', { name: 'Conta no Portal' });
    const avulsoTab = within(tablist).getByRole('tab', { name: 'Pedido avulso' });
    expect(portalTab).toHaveAttribute('aria-selected', 'true');
    expect(within(portalSection).getByRole('link', { name: 'Já tenho conta' })).toHaveAttribute('href', '/login');

    await user.click(avulsoTab);
    expect(avulsoTab).toHaveAttribute('aria-selected', 'true');
    expect(portalTab).toHaveAttribute('aria-selected', 'false');
    expect(within(portalSection).getByRole('link', { name: 'Pedir orçamento' })).toHaveAttribute('href', '/#contato');
    expect(within(portalSection).getByText('Orçamento avulso / Sem cadastro')).toBeInTheDocument();

    const closingSection = screen.getByRole('region', { name: 'Precisa colocar uma entrega na rua hoje?' });
    expect(within(closingSection).getByRole('link', { name: '+55 85 98807-1980' })).toBeInTheDocument();
    expect(within(closingSection).getByRole('link', { name: 'empresajsboy@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:empresajsboy@gmail.com',
    );
    expect(within(closingSection).getByRole('textbox', { name: 'Nome' })).toBeInTheDocument();
    expect(within(closingSection).getByRole('textbox', { name: 'Detalhes da entrega' })).toHaveAccessibleDescription(/coleta e entrega/);
    expect(within(closingSection).getByRole('link', { name: 'Política de Privacidade' })).toHaveAttribute('href', '/politica-de-privacidade');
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
    expect(within(footer).getByRole('link', { name: 'Serviços' })).toHaveAttribute('href', '/#servicos');
    expect(within(footer).getByRole('link', { name: 'Fluxo da entrega' })).toHaveAttribute('href', '/#fluxo');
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
