import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

/**
 * Native <dialog> modal following modern-web-guidance:
 * - Opened via showModal() for top-layer promotion, Esc handling & inert background
 * - closedby="any" for declarative light-dismiss + Safari bounding-box fallback
 * - Pure CSS backdrop scroll containment (overscroll-behavior: contain)
 */
export const ModalDialog: React.FC<ModalDialogProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    // Mandatory fallback for browsers without native <dialog closedby="any"> support (e.g. Safari)
    const supportsClosedBy =
      typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;

    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const insideContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!insideContent) {
        dialog.close();
      }
    };

    if (!supportsClosedBy) {
      dialog.addEventListener('click', handleBackdropClick);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener('click', handleBackdropClick);
      }
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      className="fl-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="flex flex-col max-h-[calc(90dvh-2px)] overflow-hidden">
        <header className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--fl-border)] shrink-0">
          <div>
            <h2 id={titleId} className="text-lg font-bold text-[var(--fl-text-primary)] m-0">
              {title}
            </h2>
            {subtitle && (
              <p className="text-sm text-[var(--fl-text-secondary)] mt-0.5 mb-0">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Cerrar ventana"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface-secondary)] text-[var(--fl-text-primary)] shrink-0 cursor-pointer"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="p-5 flex-1 min-h-0 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </dialog>
  );
};
