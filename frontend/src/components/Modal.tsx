import { message, useLocale } from '../i18n';
import { CSSProperties, ReactNode, RefObject, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { createPortal } from "react-dom";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  drawer?: boolean;
  maxWidth?: number;
};

const activeDialogs: HTMLElement[] = [];
const dialogExitMs = 180;
const tabbable = 'button, input, select, textarea, a[href], summary, [tabindex], [contenteditable="true"]';

export function DialogSurface({
  open, onClose, labelId, descriptionId, initialFocus, className, style, backdropDismiss = false, children,
}: {
  open: boolean;
  onClose: () => void;
  labelId: string;
  descriptionId?: string;
  initialFocus: RefObject<HTMLElement>;
  className: string;
  style?: CSSProperties;
  backdropDismiss?: boolean;
  children: ReactNode;
}) {
  const [present, setPresent] = useState(open);
  const panel = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef<HTMLElement | null>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useLayoutEffect(() => {
    const dialog = panel.current;
    if (!dialog) return;
    dialog.inert = !open;
    if (!open) return;
    setPresent(true);
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && !dialog.contains(focused)) restoreFocus.current = focused;
    const trigger = restoreFocus.current;
    activeDialogs.push(dialog);
    const target = initialFocus.current;
    (target && !target.matches(':disabled') ? target : dialog).focus();

    function onKeyDown(event: KeyboardEvent) {
      if (activeDialogs[activeDialogs.length - 1] !== dialog) return;
      if (event.key === "Escape") {
        event.preventDefault();
        close.current();
        return;
      }
      if (event.key !== "Tab") return;
      const controls = Array.from(panel.current?.querySelectorAll<HTMLElement>(tabbable) ?? [])
        .filter(element => element.tabIndex >= 0 && !element.matches(':disabled') &&
          !element.closest('[hidden], [inert]') && (element.checkVisibility?.({ visibilityProperty: true }) ?? true));
      const current = document.activeElement;
      const destination = event.shiftKey ? controls[controls.length - 1] : controls[0];
      if (!destination || !controls.some(control => control === current) ||
        current === (event.shiftKey ? controls[0] : controls[controls.length - 1])) {
        event.preventDefault();
        (destination || dialog)?.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      const top = activeDialogs[activeDialogs.length - 1] === dialog;
      activeDialogs.splice(activeDialogs.lastIndexOf(dialog), 1);
      document.removeEventListener("keydown", onKeyDown);
      if (top && trigger) {
        queueMicrotask(() => {
          const next = activeDialogs[activeDialogs.length - 1];
          if (trigger.isConnected && !trigger.closest('[aria-hidden="true"], [inert]') &&
            (!next || next.contains(trigger))) trigger.focus();
        });
      }
    };
  }, [open, initialFocus]);

  useEffect(() => {
    if (open || !present) return;
    const timeout = window.setTimeout(() => setPresent(false), dialogExitMs);
    return () => window.clearTimeout(timeout);
  }, [open, present]);

  if (!open && !present) return null;

  return createPortal(
    <div className="modalOverlay" data-closing={!open || undefined} aria-hidden={!open || undefined}
      onClick={event => {
        event.stopPropagation();
        if (open && backdropDismiss && event.target === event.currentTarget) close.current();
      }}>
      <div ref={panel} className={className} role={open ? "dialog" : undefined}
        aria-modal={open || undefined} aria-labelledby={labelId} aria-describedby={descriptionId}
        tabIndex={-1} style={style}>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Modal({
  open,
  onClose,
  eyebrow,
  title,
  children,
  footer,
  drawer,
  maxWidth = 580,
}: ModalProps) {
  useLocale();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  return (
    <DialogSurface open={open} onClose={onClose} labelId={titleId} initialFocus={closeRef}
      className={drawer ? "modalPanel clientDrawer" : "modalPanel"} style={{ maxWidth }} backdropDismiss>
        <div className="modalHeader">
          <div>
            {eyebrow ? <span className="modalEyebrow">{eyebrow}</span> : null}
            <h3 id={titleId}>{title}</h3>
          </div>
          <button
            ref={closeRef}
            className="modalClose"
            onClick={onClose}
            type="button"
            aria-label={message("modal.fechar")}
          >
            <X size={18} />
          </button>
        </div>
        <div className="modalBody">{children}</div>
        {footer ? <div className="modalFooter">{footer}</div> : null}
    </DialogSurface>
  );
}
