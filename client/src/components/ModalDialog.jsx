import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

export default function ModalDialog({
  isOpen,
  onClose,
  title,
  subtitle,
  size = 'default',
  closedBy = 'any',
  children,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.returnValue = '';
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose?.();
    };

    const handleCancel = (event) => {
      if (closedBy === 'none') {
        event.preventDefault();
        return;
      }
      onClose?.();
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('cancel', handleCancel);

    const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;
    let cleanupPointer = null;

    if (!supportsClosedBy && closedBy === 'any') {
      const isOutside = (e) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      const onPointerDown = (e) => {
        pressedOutsideRef.current = isOutside(e);
      };
      const onPointerUp = (e) => {
        if (pressedOutsideRef.current && isOutside(e)) dialog.close();
        pressedOutsideRef.current = false;
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      cleanupPointer = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('cancel', handleCancel);
      cleanupPointer?.();
    };
  }, [closedBy, onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className={`ccms-dialog ${size === 'sm' ? 'ccms-dialog-sm' : ''}`}
      {...{ closedby: closedBy }}
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-[#0F2A5C] px-5 py-3.5 text-white">
        <div>
          <h1 id={titleId} className="text-base font-bold leading-snug">
            {title}
          </h1>
          {subtitle ? <p className="mt-0.5 text-xs text-slate-200">{subtitle}</p> : null}
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label={`Close ${title}`}
          className="inline-flex min-h-9 min-w-9 items-center justify-center rounded border border-white/25 bg-white/10 text-white hover:bg-white/20"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="overflow-y-auto px-5 py-4">{children}</div>
    </dialog>
  );
}
