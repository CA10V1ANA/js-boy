import type { TabelaPreco } from '../types';

function normalizarBairro(bairro: string) {
  return bairro.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function encontrarAreaPreco(tabela: TabelaPreco | null, bairro: string) {
  const nome = normalizarBairro(bairro);
  return tabela?.areas.find((area) => area.bairros.some((item) => normalizarBairro(item) === nome));
}
