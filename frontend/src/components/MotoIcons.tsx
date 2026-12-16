/**
 * Ícones vetoriais próprios de motofrete e acerto direto para a vitrine JS Boy.
 * Traço 1.75px compatível com lucide-react para manter consistência visual.
 */
export function MotoDirectIcon({ size = 21 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Baú único de entrega */}
      <rect x="2.75" y="7.5" width="5.5" height="4.5" rx="1.1" />
      {/* Corpo e guidão da moto */}
      <path d="M8.25 12h4.2l2.1-3.5h2.2l1.6 3.5" />
      <path d="M13.5 8.5h-2" />
      <path d="M5.5 14.5h8.2" />
      {/* Rodas */}
      <circle cx="5.75" cy="17" r="2.75" />
      <circle cx="18.25" cy="17" r="2.75" />
    </svg>
  );
}

export function MotoMultiStopIcon({ size = 21 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Rota com múltiplas paradas conectadas */}
      <circle cx="5" cy="6" r="2" />
      <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
      <circle cx="19" cy="18" r="2" />
      <path d="M7 6h5a3 3 0 0 1 0 6H9.5" />
      <path d="M14.5 12H16a3 3 0 0 1 0 6h1" />
      {/* Pequeno marcador de saída */}
      <path d="M5 17.5h4.5" />
      <path d="M7.5 15.5 9.5 17.5 7.5 19.5" />
    </svg>
  );
}

export function DirectSettlementIcon({ size = 21 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Losango minimalista alusivo a Pix/acerto direto + confirmação */}
      <path d="M12 3.25 20.75 12 12 20.75 3.25 12Z" />
      <path d="m8.75 12.2 2.2 2.2 4.4-4.6" />
    </svg>
  );
}
