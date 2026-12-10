import type { StatusEntrega } from '../types';

export function entregaEncerrada(status?: StatusEntrega) {
  return status === 'ENTREGUE' || status === 'CANCELADA' || status === 'DEVOLVIDA' || status === 'FALHA_OPERACIONAL';
}
