import type { SupabaseClient } from '@supabase/supabase-js';

export type Cliente = { id: string; nome: string; telefone: string };
export type Entregador = { id: string; nome: string };
export type Entrega = {
  id: string;
  codigo: string;
  cliente_nome: string;
  coleta: string;
  destino: string;
  entregador_nome: string | null;
  status: 'AGUARDANDO_ENTREGADOR' | 'ENTREGADOR_DESIGNADO';
  valor: number;
  criada_em: string;
};
export type Painel = { entregadores: Entregador[]; entregas: Entrega[] };
export type CriarEntrega = {
  solicitacaoId: string;
  clienteId: string;
  coleta: string;
  destino: string;
  destinatario: string;
  telefoneDestinatario: string;
  mercadoria: string;
  valor: number;
  entregadorId: string | null;
};

export interface OwnerOperations {
  carregarPainel(): Promise<Painel>;
  buscarClientes(busca: string): Promise<Cliente[]>;
  cadastrarCliente(nome: string, telefone: string): Promise<Cliente>;
  criarEntrega(data: CriarEntrega): Promise<Entrega>;
  designarEntrega(entregaId: string, entregadorId: string): Promise<Entrega>;
}

export function ownerOperations(client: SupabaseClient): OwnerOperations {
  async function rpc<T>(name: string, params?: Record<string, string | number | null>): Promise<T> {
    const { data, error } = await client.rpc(name, params);
    if (error?.code === '42501') throw new Error('Esta conta não tem acesso ao painel do proprietário.');
    if (error && ['22023', '23505', 'P0001', 'P0002'].includes(error.code)) {
      throw new Error(error.message);
    }
    if (error || data === null) throw new Error('Não foi possível concluir a operação. Tente novamente.');
    return data as T;
  }

  return {
    carregarPainel: () => rpc<Painel>('painel_proprietario'),
    buscarClientes: (busca) => rpc<Cliente[]>('buscar_clientes_proprietario', { p_busca: busca }),
    cadastrarCliente: (nome, telefone) => rpc<Cliente>('cadastrar_cliente_proprietario', {
      p_nome: nome,
      p_telefone: telefone,
    }),
    criarEntrega: (item) => rpc<Entrega>('criar_entrega_proprietario', {
      p_solicitacao_id: item.solicitacaoId,
      p_cliente_id: item.clienteId,
      p_coleta: item.coleta,
      p_destino: item.destino,
      p_destinatario: item.destinatario,
      p_telefone_destinatario: item.telefoneDestinatario,
      p_mercadoria: item.mercadoria,
      p_valor: item.valor,
      p_entregador_id: item.entregadorId,
    }),
    designarEntrega: (entregaId, entregadorId) => rpc<Entrega>('designar_entrega_proprietario', {
      p_entrega_id: entregaId,
      p_entregador_id: entregadorId,
    }),
  };
}
