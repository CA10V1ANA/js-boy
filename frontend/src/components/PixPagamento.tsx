import type { ComponentProps } from 'react';
import { OperacaoEntrega } from './OperacaoEntrega';

/** Compatibilidade para consumidores antigos: apresenta o Pix direto autorizado. */
export function PixPagamento(props: ComponentProps<typeof OperacaoEntrega>) {
  return <OperacaoEntrega {...props} />;
}
