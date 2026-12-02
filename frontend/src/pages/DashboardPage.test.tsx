import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../services/api";
import { DashboardPage } from "./DashboardPage";

let perfil: 'PROPRIETARIO' | 'ENTREGADOR';
const solicitacao = {
  id: 'solicitacao-1',
  nome: 'Cliente de teste',
  email: 'cliente@example.invalid',
  telefone: '85999998888',
  solicitadaEm: '2026-12-01T18:00:00Z',
};

const clienteDespacho = {
  id: 'cliente-despacho', nome: 'Cliente do despacho', telefone: '85988887777', ativo: true,
};
const motoboyDespacho = { id: 'motoboy-despacho', nome: 'Motoboy do despacho', ativo: true };
const entregaDespacho = {
  id: 'entrega-despacho', codigo: 'JS-0001', clienteNome: clienteDespacho.nome,
  entregadorId: motoboyDespacho.id, entregadorNome: motoboyDespacho.nome,
  status: 'ENTREGADOR_DESIGNADO', criadoEm: '2026-12-01T18:00:00Z', valorFinal: 20, historico: [],
};

vi.mock("../contexts/AuthContext", () => ({
  useAuth: () => ({ usuario: { nome: "Usuário de teste", perfil } }),
}));
vi.mock("../contexts/ToastContext", () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));
vi.mock("../services/api", () => ({ api: { get: vi.fn(), post: vi.fn() } }));

describe("Prioridade diária do proprietário", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    perfil = 'PROPRIETARIO';
    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === "/dashboard/resumo")
        return {
          data: {
            totalEntregas: 4,
            solicitadas: 2,
            emAndamento: 1,
            entregues: 1,
            canceladas: 0,
            valorTotal: 100,
            clientes: 2,
            entregadoresAtivos: 2,
          },
        };
      if (url === "/pagamentos/relatorio")
        return {
          data: {
            valorEntregas: 100,
            valorRecebido: 59,
            valorPendente: 41,
            pagamentosRegistrados: 1,
            pendencias: [],
          },
        };
      if (url === '/solicitacoes-de-acesso') return { data: [solicitacao] };
      if (url === '/clientes') return { data: [clienteDespacho] };
      if (url === '/entregadores') return { data: [motoboyDespacho] };
      if (url === '/configuracoes/preco/tabela') return {
        data: { areas: [{ bairros: ['Aldeota'], valorMoto: 20, valorCarro: 35, valorNegociado: false }] },
      };
      return { data: [] };
    });
  });

  it('salva o despacho no painel e mostra a entrega com o motoboy sem recarregar', async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ data: entregaDespacho });
    const user = userEvent.setup();
    render(<MemoryRouter><DashboardPage /></MemoryRouter>);

    const painel = await screen.findByRole('region', { name: 'Despacho de entregas' });
    const novaEntrega = within(painel).getByRole('region', { name: 'Nova entrega' });
    const cliente = await within(novaEntrega).findByLabelText('Cliente', { selector: 'select' });
    await user.selectOptions(cliente, clienteDespacho.id);
    await user.type(within(novaEntrega).getByLabelText('Endereço da coleta'), 'Rua da Coleta, 10');
    await user.type(within(novaEntrega).getByLabelText('Bairro da coleta'), 'Centro');
    await user.type(within(novaEntrega).getByLabelText('Endereço da entrega'), 'Rua da Entrega, 20');
    await user.type(within(novaEntrega).getByLabelText('Bairro da entrega'), 'Aldeota');
    await user.type(within(novaEntrega).getByLabelText('Destinatário'), 'Pessoa de Teste');
    await user.type(within(novaEntrega).getByLabelText('Telefone de quem recebe'), '(85) 99999-1111');
    await user.type(within(novaEntrega).getByLabelText('Mercadoria'), 'Envelope');
    await user.selectOptions(within(novaEntrega).getByLabelText('Entregador'), motoboyDespacho.id);
    await user.click(within(novaEntrega).getByRole('button', { name: 'Salvar entrega' }));

    expect(api.post).toHaveBeenCalledWith('/entregas', expect.objectContaining({
      clienteId: clienteDespacho.id, entregadorId: motoboyDespacho.id, bairroDestino: 'Aldeota',
      destinatarioTelefone: '85999991111', distanciaKm: 0, formaPagamento: 'DINHEIRO', valorNegociado: null,
    }));
    const recentes = within(painel).getByRole('region', { name: 'Entregas recentes' });
    expect(await within(recentes).findByRole('link', { name: entregaDespacho.codigo })).toBeInTheDocument();
    expect(within(recentes).getByText(motoboyDespacho.nome)).toBeInTheDocument();
    expect(within(novaEntrega).getByText(`Entrega ${entregaDespacho.codigo} salva.`)).toBeInTheDocument();
  });

  it("mostra uma única ação principal sem exigir validação manual do entregador", async () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", {
        name: "2 solicitações precisam de atenção",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Revise o pedido, confirme os dados e designe o entregador quando estiver pronto.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Revisar entregas" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/validar entregador/i)).not.toBeInTheDocument();
  });

  it('mostra o pedido e exige confirmar a identidade antes de definir a senha', async () => {
    const user = userEvent.setup();
    vi.mocked(api.post).mockResolvedValueOnce({ status: 204 });
    render(<MemoryRouter><DashboardPage /></MemoryRouter>);

    const tabela = await screen.findByRole('table', { name: 'Solicitações de acesso' });
    expect(within(tabela).getByText(solicitacao.email)).toBeInTheDocument();
    expect(within(tabela).getByRole('link', { name: '(85) 99999-8888' })).toHaveAttribute('href', 'tel:85999998888');
    expect(within(tabela).getByText(/15:00/)).toHaveAttribute('datetime', solicitacao.solicitadaEm);

    await user.click(within(tabela).getByRole('button', { name: 'Redefinir senha de Cliente de teste' }));
    const janela = screen.getByRole('dialog', { name: 'Redefinir senha' });
    const definir = within(janela).getByRole('button', { name: 'Definir senha temporária' });
    expect(definir).toBeDisabled();
    await user.click(within(janela).getByRole('checkbox', { name: 'Confirmei a identidade da pessoa' }));
    await user.type(within(janela).getByLabelText('Senha temporária'), 'SenhaDeTeste123');
    await user.click(definir);

    expect(await screen.findByText(/^Senha redefinida/)).toBeInTheDocument();
    expect(screen.getByText('Nenhuma solicitação pendente.')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/solicitacoes-de-acesso/solicitacao-1/redefinir-senha', { senha: 'SenhaDeTeste123' });
  });

  it('consulta as solicitações somente com o perfil proprietário', async () => {
    perfil = 'ENTREGADOR';
    render(<MemoryRouter><DashboardPage /></MemoryRouter>);

    await screen.findByRole('heading', { name: 'Resumo da operação' });
    expect(screen.queryByRole('heading', { name: 'Solicitações de acesso' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Despacho de entregas' })).not.toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalledWith('/solicitacoes-de-acesso');
  });
});
