import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog, EmptyState, ErrorState, LoadingState } from './AsyncState';
import { Modal } from './Modal';

describe('estados reutilizaveis', () => {
  it('diferencia carregamento de estado vazio', () => {
    const { rerender } = render(<LoadingState label="Carregando entregas" />);
    expect(screen.getByRole('status')).toHaveTextContent('Carregando entregas');
    rerender(<EmptyState title="Nenhuma entrega" />);
    expect(screen.queryByText('Carregando entregas')).not.toBeInTheDocument();
    expect(screen.getByText('Nenhuma entrega')).toBeInTheDocument();
  });

  it('permite tentar novamente apos erro', async () => {
    const retry = vi.fn();
    render(<ErrorState message="Falha de rede" onRetry={retry} />);
    await userEvent.click(screen.getByRole('button', { name: /tentar novamente/i }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it('exige confirmacao explicita', async () => {
    const confirm = vi.fn();
    const cancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Cancelar entrega?"
        description="Esta acao altera a operacao."
        onConfirm={confirm}
        onCancel={cancel}
      />,
    );
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
    expect(confirm).toHaveBeenCalledOnce();
  });

  it('mantém o foco na confirmação e só fecha o diálogo mais recente com Escape', async () => {
    function Dialogos() {
      const [modal, setModal] = useState(false);
      const [confirmar, setConfirmar] = useState(false);
      return <>
        <button onClick={() => setModal(true)}>Editar cadastro</button>
        <Modal open={modal} title="Cadastro" onClose={() => setModal(false)}>
          <button onClick={() => setConfirmar(true)}>Abrir confirmação</button>
          <ConfirmDialog open={confirmar} title="Confirmar alteração?" description="Altera o cadastro."
            onConfirm={() => setConfirmar(false)} onCancel={() => setConfirmar(false)} />
        </Modal>
      </>;
    }

    const user = userEvent.setup();
    const { container } = render(<Dialogos />);
    const trigger = screen.getByRole('button', { name: 'Editar cadastro' });
    await user.click(trigger);
    const modal = screen.getByRole('dialog', { name: 'Cadastro' });
    const confirmar = within(modal).getByRole('button', { name: 'Abrir confirmação' });
    await user.click(confirmar);
    const dialog = screen.getByRole('dialog', { name: 'Confirmar alteração?' });
    expect(container).not.toContainElement(dialog);
    const voltar = within(dialog).getByRole('button', { name: 'Voltar' });
    expect(voltar).toHaveFocus();
    await user.tab({ shift: true });
    expect(within(dialog).getByRole('button', { name: 'Confirmar' })).toHaveFocus();
    await user.tab();
    expect(voltar).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Confirmar alteração?' })).not.toBeInTheDocument();
    expect(confirmar).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
  });

  it('cancela ao soltar antes do tempo e confirma ao manter pressionado', () => {
    vi.useFakeTimers();
    try {
      const confirm = vi.fn();
      render(<ConfirmDialog open holdToConfirm danger title="Anonimizar cliente?" description="A remoção é definitiva."
        confirmLabel="Anonimizar" onConfirm={confirm} onCancel={vi.fn()} />);
      const button = screen.getByRole('button', { name: 'Anonimizar' });
      const press = () => fireEvent(button, Object.assign(new Event('pointerdown', { bubbles: true }),
        { button: 0, isPrimary: true, pointerType: 'mouse' }));
      press();
      act(() => vi.advanceTimersByTime(700));
      fireEvent.pointerUp(button);
      act(() => vi.advanceTimersByTime(1600));
      expect(confirm).not.toHaveBeenCalled();
      press();
      act(() => vi.advanceTimersByTime(1600));
      expect(confirm).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  it('permite duas ativações intencionais pelo teclado sem exigir manter pressionado', async () => {
    const user = userEvent.setup();
    const confirm = vi.fn();
    render(<ConfirmDialog open holdToConfirm danger title="Anonimizar cliente?" description="A remoção é definitiva."
      confirmLabel="Anonimizar" onConfirm={confirm} onCancel={vi.fn()} />);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Anonimizar' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(confirm).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Confirmar novamente' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(confirm).toHaveBeenCalledOnce();
  });
});
