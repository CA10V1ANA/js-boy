import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Pagination, usePageItems } from './Pagination';

function History() {
  const [filtered, setFiltered] = useState(false);
  const rows = Array.from({ length: filtered ? 2 : 10 }, (_, i) => `Registro ${i + 1}`);
  const history = usePageItems(rows);
  return <><button onClick={() => setFiltered(true)}>Filtrar</button><ul>{history.items.map(row => <li key={row}>{row}</li>)}</ul><Pagination {...history} onChange={history.setPage} targetId="missing-preview-anchor" /></>;
}

describe('Paginação dos históricos', () => {
  it('mantém todos os registros acessíveis e respeita os limites de navegação', async () => {
    const user = userEvent.setup(); render(<History />);
    expect(screen.getAllByRole('listitem')).toHaveLength(8);
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Próxima' }));
    expect(screen.getByText('9–10 de 10')).toBeInTheDocument();
    expect(screen.getByText('Registro 10')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(screen.getByText('Registro 1')).toBeInTheDocument();
  });

  it('não deixa a lista vazia quando um filtro reduz o total na última página', async () => {
    const user = userEvent.setup(); render(<History />);
    await user.click(screen.getByRole('button', { name: 'Próxima' }));
    await user.click(screen.getByRole('button', { name: 'Filtrar' }));
    expect(screen.getByText('Registro 1')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
});
