import { message } from '../i18n';
export function sentenceCase(value?: string | null) {
  const normalized = (value || '').replace(/_/g, ' ').trim().toLocaleLowerCase('pt-BR');
  return normalized ? normalized.charAt(0).toLocaleUpperCase('pt-BR') + normalized.slice(1) : message("exibicao.nao.informado");
}

export function titleCase(value?: string | null) {
  return (value || '').trim().toLocaleLowerCase('pt-BR').replace(/(^|\s)\p{L}/gu, (letter) => letter.toLocaleUpperCase('pt-BR'));
}

export function iniciais(nome?: string | null) {
  const partes = (nome ?? '').trim().split(/\s+/, 2);
  return partes.map(parte => parte.charAt(0).toUpperCase()).join('');
}
