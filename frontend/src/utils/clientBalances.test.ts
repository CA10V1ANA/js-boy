import { expect, it } from 'vitest';
import type { EntregaCliente, Pagamento } from '../types';
import { clientBalances, firstDue } from './clientBalances';

it('agrupa o primeiro vencimento com saldo, desconta pagamentos e considera estornos', () => {
  const deliveries = [
    { id: 'a', status: 'EM_ROTA', valorFinal: 42, vencimento: '2027-01-10' },
    { id: 'b', status: 'CONFIRMADA', valorFinal: 12, vencimento: '2027-01-10' },
    { id: 'c', status: 'CANCELADA', valorFinal: 99, vencimento: '2027-01-01' },
    { id: 'd', status: 'SOLICITADA', valorFinal: 25, vencimento: '2027-01-01' },
    { id: 'e', status: 'ENTREGUE', valorFinal: 20, vencimento: '2027-01-02' },
    { id: 'f', status: 'AGENDADA', valorFinal: 7, vencimento: '2027-01-12' },
  ] as EntregaCliente[];
  const balances = clientBalances(deliveries, [
    { entregaId: 'a', valor: 20, tipo: 'RECEBIMENTO' },
    { entregaId: 'a', valor: 5, tipo: 'ESTORNO' },
    { entregaId: 'e', valor: 20, tipo: 'RECEBIMENTO' },
  ] as Pagamento[]);
  expect(firstDue(balances)).toEqual({ date: '2027-01-10', amount: 39 });
  expect(firstDue([])).toBeNull();
});
