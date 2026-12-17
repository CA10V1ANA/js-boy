import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppLayout } from "../layouts/AppLayout";
import { api } from "../services/api";
import { ClientePortalPage } from "./ClientePortalPage";
import { EntregadorOverviewPage } from "./EntregadorOverviewPage";
import { MinhasEntregasPage } from "./MinhasEntregasPage";

let perfil = "ENTREGADOR";
vi.mock("../contexts/AuthContext", () => ({
  useAuth: () => ({
    usuario: { nome: "Pessoa teste", perfil, vinculoOperacionalAtivo: true },
    logout: vi.fn(),
  }),
}));
vi.mock("../services/api", () => ({ api: { get: vi.fn(), post: vi.fn() } }));
const now = new Date().toISOString();
const previousMonth = new Date();
previousMonth.setDate(1);
previousMonth.setMonth(previousMonth.getMonth() - 1);
const delivery = {
  id: "delivery-1",
  codigo: "TESTE-2048",
  clienteNome: "Cliente teste",
  status: "EM_ROTA",
  valorFinal: 41,
  criadoEm: now,
  historico: [],
  enderecoOrigem: "Rua A",
  bairroOrigem: "Centro",
  enderecoDestino: "Rua C",
  bairroDestino: "Cocó",
};
const stops = [
  { id: "c", ordem: 3, tipo: "ENTREGA", endereco: "Rua C", status: "PENDENTE" },
  { id: "a", ordem: 1, tipo: "COLETA", endereco: "Rua A", status: "CONCLUIDA" },
  { id: "b", ordem: 2, tipo: "ENTREGA", endereco: "Rua B", status: "PENDENTE" },
];

describe("Visões gerais por perfil", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    perfil = "ENTREGADOR";
    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === "/entregas/minhas-entregas") return { data: [delivery] };
      if (url === "/operacao-entregador/resumo")
        return {
          data: {
            emRota: 1,
            concluidasHoje: 0,
            valorMovimentadoHoje: 41,
            valorRecebidoHoje: 0,
          },
        };
      if (String(url).endsWith("/paradas") || String(url).startsWith("/rotas/"))
        return { data: stops };
      if (String(url).endsWith("/nao-lidas")) return { data: { total: 0 } };
      return { data: [] };
    });
  });

  it("abre a próxima parada pendente e distingue dinheiro recebido do preço do serviço", async () => {
    render(
      <MemoryRouter initialEntries={["/operacional"]}>
        <EntregadorOverviewPage />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("link", { name: "Abrir endereço" }),
    ).toHaveAttribute(
      "href",
      "https://www.google.com/maps/search/?api=1&query=Rua%20B",
    );
    const metric = screen.getByText("Recebido hoje").closest("article")!;
    expect(within(metric).getByText(/R\$\s*0,00/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir entrega" })).toHaveAttribute(
      "href",
      "/minhas-entregas?entrega=delivery-1",
    );
    const priority = screen.getByRole("heading", { name: "Próxima ação" }).closest("section")!;
    const metrics = screen.getByLabelText("Resumo das entregas");
    expect(priority.compareDocumentPosition(metrics) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const shortcuts = within(screen.getByRole("region", { name: "Ações rápidas" }));
    expect(shortcuts.getByRole("link", { name: "Meu faturamento" })).toHaveAttribute("href", "/meu-faturamento");
    expect(screen.getByText("Siga para Rua B e conclua esta parada.")).toBeInTheDocument();
  });

  it('orienta abrir a entrega enquanto a rota carrega ou falha e só anuncia a finalização após confirmar as paradas', async () => {
    const responder = vi.mocked(api.get).getMockImplementation()!;
    let rejeitar!: (error: Error) => void;
    const primeiraRota = new Promise<never>((_resolve, reject) => { rejeitar = reject; });
    let tentativas = 0;
    vi.mocked(api.get).mockImplementation(async (...args) => {
      if (!String(args[0]).endsWith('/paradas')) return responder(...args);
      if (++tentativas === 1) return primeiraRota;
      return { data: [{ ...stops[0], status: 'CONCLUIDA' }] };
    });

    render(<MemoryRouter><EntregadorOverviewPage /></MemoryRouter>);
    expect(await screen.findByText('Carregando rota...')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir entrega' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Receber e finalizar' })).not.toBeInTheDocument();
    rejeitar(new Error('Rota indisponível'));
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Não foi possível carregar a rota');
    expect(screen.queryByRole('link', { name: 'Receber e finalizar' })).not.toBeInTheDocument();

    await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('link', { name: 'Receber e finalizar' })).toBeInTheDocument();
  });

  it.each(["ENTREGUE", "CANCELADA"])("abre uma entrega %s por link mesmo no filtro de ativas", async (status) => {
    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === "/entregas/minhas-entregas") return { data: [
        delivery,
        { ...delivery, id: "encerrada", codigo: "TESTE-ENCERRADA", status },
      ] };
      if (url === "/operacao-entregador/recebimentos/encerrada") return { data: {
        statusEntrega: status,
        saldo: 0,
        valorTotal: 41,
        valorRecebido: 41,
        recebidoConfirmado: true,
        formaPagamento: "PIX",
      } };
      return { data: [] };
    });

    render(
      <MemoryRouter initialEntries={["/minhas-entregas?entrega=encerrada"]}>
        <MinhasEntregasPage />
      </MemoryRouter>,
    );

    const accordion = (await screen.findByText("TESTE-ENCERRADA")).closest("details");
    expect(accordion).toHaveAttribute("open");
    expect(screen.getByText("TESTE-2048")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Conversar" })).toHaveAttribute("href", "/operacional/conversas?entrega=encerrada");
    await userEvent.setup().click(screen.getByRole("button", { name: "Ativas" }));
    expect(screen.queryByText("TESTE-ENCERRADA")).not.toBeInTheDocument();
  });

  it.each([
    ["ENTREGADOR", "/operacional/notificacoes", "Notificações"],
    ["FUNCIONARIO", "/operacional/conversas", "Conversas"],
    ["PROPRIETARIO", "/operacional/conversas", "Conversas"],
    ["PROPRIETARIO", "/notificacoes", "Notificações"],
    ["CLIENTE", "/conversas", "Conversas"],
  ])("marca a navegação de %s em %s", async (perfilAtual, path, label) => {
    perfil = perfilAtual;
    render(<MemoryRouter initialEntries={[path]}><AppLayout /></MemoryRouter>);
    const menu = screen.getByRole("navigation", { name: "Menu principal" });
    const operation = within(menu).getByRole("group", { name: "Operação" });
    expect(await within(operation).findByRole("link", { name: label })).toHaveAttribute("aria-current", "page");
    if (perfilAtual === "CLIENTE" || perfilAtual === "ENTREGADOR") {
      expect(within(menu).getByRole("group", { name: "Financeiro" })).toBeInTheDocument();
      expect(within(menu).getByRole("group", { name: "Conta" })).toBeInTheDocument();
    }
    expect(document.title).toBe(`${label} | JS Boy`);
  });

  it("fecha o menu da conta por clique externo ou Escape", async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={["/operacional/notificacoes"]}><AppLayout /></MemoryRouter>);
    const trigger = screen.getByRole("button", { name: "Menu da conta" });
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{Escape}");
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    await user.click(screen.getByRole("heading", { level: 1, name: "Notificações" }));
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("conta conclusões somente no mês atual e abre a solicitação pelo cabeçalho", async () => {
    perfil = "CLIENTE";
    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === "/cliente/me")
        return { data: { nome: "Cliente teste", ativo: true } };
      if (url === "/cliente/entregas")
        return {
          data: [
            delivery,
            {
              ...delivery,
              id: "done",
              status: "ENTREGUE",
              valorFinal: 47,
              concluidaEm: now,
            },
            {
              ...delivery,
              id: "old",
              status: "ENTREGUE",
              valorFinal: 59,
              concluidaEm: previousMonth.toISOString(),
            },
          ],
        };
      if (url === "/cliente/pagamentos")
        return {
          data: [
            { entregaId: "done", valor: 47, tipo: "RECEBIMENTO" },
            { entregaId: "old", valor: 59, tipo: "RECEBIMENTO" },
          ],
        };
      if (url === "/cliente/contato") return { data: {} };
      if (String(url).startsWith("/rotas/")) return { data: stops };
      if (String(url).endsWith("/nao-lidas")) return { data: { total: 0 } };
      return { data: [] };
    });
    render(
      <MemoryRouter initialEntries={["/portal"]}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/portal" element={<ClientePortalPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    const completed = (await screen.findByText("Concluídas no mês")).closest(
      "article",
    )!;
    expect(within(completed).getByText("1")).toBeInTheDocument();
    const pending = screen
      .getByText("Pagamentos pendentes")
      .closest("article")!;
    expect(within(pending).getByText(/R\$\s*41,00/)).toBeInTheDocument();
    const tracking = screen.getByRole("heading", { name: "Acompanhe sua entrega" }).closest("section")!;
    const clientMetrics = screen.getByLabelText("Resumo das suas entregas");
    expect(tracking.compareDocumentPosition(clientMetrics) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(tracking).getByRole("link", { name: "Ver detalhes" })).toHaveAttribute("href", "/portal/entregas?entrega=delivery-1");
    const shortcuts = within(screen.getByRole("region", { name: "Ações rápidas" }));
    expect(shortcuts.getByRole("link", { name: "Pagamentos" })).toHaveAttribute("href", "/portal/pagamentos");
    await userEvent
      .setup()
      .click(screen.getByRole("link", { name: "Solicitar entrega" }));
    expect(
      await screen.findByRole("dialog", { name: "Rota da entrega" }),
    ).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/cliente/enderecos");
    const user = userEvent.setup();
    const dialog = within(screen.getByRole('dialog'));
    for (const [label, value] of [
      ['Endereço de origem', 'Rua A'], ['Bairro da origem', 'Centro'],
      ['Endereço de destino', 'Rua B'], ['Bairro do destino', 'Aldeota'],
    ]) await user.type(dialog.getByLabelText(label), value);
    await user.click(dialog.getByRole('button', { name: 'Próximo' }));
    await user.type(dialog.getByLabelText('Destinatário'), 'Lia');
    await user.type(dialog.getByLabelText('Telefone autorizado'), '85999999999');
    await user.type(dialog.getByLabelText('Mercadoria'), 'Livros');
    await user.click(dialog.getByRole('button', { name: 'Próximo' }));
    expect(dialog.getByText('Agendamento e revisão')).toBeVisible();
    expect(api.post).not.toHaveBeenCalled();
    await user.click(dialog.getByRole('button', { name: 'Enviar solicitação' }));
    expect(api.post).toHaveBeenCalledTimes(1);
  });
});
