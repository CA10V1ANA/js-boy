import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../services/api";
import { DashboardPage } from "./DashboardPage";

let perfil: 'PROPRIETARIO' | 'ENTREGADOR';
const solicitacao = {
  id: 'solicitacao-1',
  cliente: true,
  nome: 'Cliente de teste',
  email: 'cliente@example.invalid',
  telefone: '85999998888',
  solicitadaEm: '2026-12-01T18:00:00Z',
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
            solicitadas: 1,
            aguardando: 2,
            emAndamento: 1,
            entregues: 1,
            canceladas: 0,
            valorTotal: 100,
            clientes: 2,
            entregadoresAtivos: 2,
          },
        };
      if (url === '/dashboard/entregas-em-andamento') return { data: { valorEmTransito: 25, entregas: [] } };
      if (url === "/dashboard/financeiro")
        return {
          data: {
            valorRecebido: 59,
            valorPendente: 41,
          },
        };
      if (url === '/solicitacoes-de-acesso') return { data: [solicitacao] };
      return { data: [] };
    });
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
    expect(screen.queryByRole('heading', { name: 'Despacho de entregas' })).not.toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalledWith('/clientes');
    expect(api.get).not.toHaveBeenCalledWith('/entregadores');
    expect(api.get).not.toHaveBeenCalledWith('/configuracoes/preco/tabela');
    expect(api.get).not.toHaveBeenCalledWith('/entregas');
    expect(api.get).not.toHaveBeenCalledWith('/pagamentos');
    expect(api.get).not.toHaveBeenCalledWith('/pagamentos/relatorio');
  });

  it('mantém a operação visível e permite repetir apenas a atividade que falhou', async () => {
    const user = userEvent.setup();
    const responder = vi.mocked(api.get).getMockImplementation()!;
    let tentativas = 0;
    vi.mocked(api.get).mockImplementation(async (...args) => {
      if (args[0] !== '/dashboard/atividade') return responder(...args);
      if (++tentativas === 1) throw new Error('Falha na atividade');
      return { data: [{ id: 'evento-1', quando: solicitacao.solicitadaEm, clienteNome: 'Cliente de teste', destinatarioNome: 'Maria Teste', status: 'ENTREGUE' }] };
    });

    render(<MemoryRouter><DashboardPage /></MemoryRouter>);
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Não foi possível carregar a atividade recente.');
    expect(await screen.findByRole('heading', { name: '2 solicitações precisam de atenção' })).toBeInTheDocument();
    expect(await screen.findByText('Nenhuma entrega em andamento.')).toBeInTheDocument();
    await user.click(within(alerta).getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText(/Maria Teste marcada como entregue/i)).toBeInTheDocument();
    expect(vi.mocked(api.get).mock.calls.filter(([url]) => url === '/dashboard/resumo')).toHaveLength(1);
    expect(tentativas).toBe(2);
  });

  it('mostra o pedido e exige confirmar a identidade antes de autorizar o cliente', async () => {
    const user = userEvent.setup();
    vi.mocked(api.post).mockResolvedValueOnce({ data: { codigo: 'codigo-de-teste', expiraEm: solicitacao.solicitadaEm } });
    render(<MemoryRouter><DashboardPage /></MemoryRouter>);

    const tabela = await screen.findByRole('table', { name: 'Solicitações de acesso' });
    expect(within(tabela).getByText(solicitacao.email)).toBeInTheDocument();
    expect(within(tabela).getByRole('link', { name: '(85) 99999-8888' })).toHaveAttribute('href', 'tel:85999998888');
    expect(within(tabela).getByText(/15:00/)).toHaveAttribute('datetime', solicitacao.solicitadaEm);

    await user.click(within(tabela).getByRole('button', { name: 'Redefinir senha de Cliente de teste' }));
    const janela = screen.getByRole('dialog', { name: 'Redefinir senha' });
    const definir = within(janela).getByRole('button', { name: 'Autorizar redefinição' });
    expect(definir).toBeDisabled();
    await user.click(within(janela).getByRole('checkbox', { name: 'Confirmei a identidade da pessoa' }));
    expect(within(janela).queryByLabelText('Senha temporária')).not.toBeInTheDocument();
    await user.click(definir);

    expect(await screen.findByLabelText('Código de recuperação')).toHaveValue('codigo-de-teste');
    await user.click(within(janela).getByRole('button', { name: 'Copiar código' }));
    expect(await screen.findByText('Código copiado.')).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe('codigo-de-teste');
    expect(screen.getByText('Nenhuma solicitação pendente.')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/solicitacoes-de-acesso/solicitacao-1/autorizar', { identidadeConfirmada: true });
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
