import type { EntregaCliente, Pagamento } from '../types';
import { getLocale } from '../preferences';

export function clientBalances(deliveries: EntregaCliente[], payments: Pagamento[]) {
  return deliveries.filter(e => !['CANCELADA', 'SOLICITADA'].includes(e.status)).map(e => {
    const registros = payments.filter(p => p.entregaId === e.id);
    const cents = registros.reduce((sum, p) =>
      sum + (p.tipo === 'ESTORNO' ? -1 : 1) * Math.round(p.valor * 100), 0);
    return { e, registros, recebido: cents / 100, saldo: Math.max(0, Math.round(e.valorFinal * 100) - cents) / 100 };
  });
}

export function firstDue(items: ReturnType<typeof clientBalances>) {
  const pending = items.filter(item => item.saldo > 0 && item.e.vencimento);
  const date = pending.map(item => item.e.vencimento!).sort()[0];
  if (!date) return null;
  const amount = pending.reduce((total, item) => total + (item.e.vencimento === date ? item.saldo : 0), 0);
  return { date, amount };
}

export function dueDate(date: string) {
  return new Date(date + 'T00:00:00').toLocaleDateString(getLocale());
}
