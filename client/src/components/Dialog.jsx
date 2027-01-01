import { useEffect, useId, useRef } from 'react';
import { Icon } from './Icon.jsx';

// Every way to close goes through the element, so the browser gives the focus back.
export const closeDialog = (e) => e.currentTarget.closest('dialog').close();

export function Dialog({ title, children, onClose }) {
  const ref = useRef(null);
  const titleId = useId();
  // Only a click that both starts and ends on the backdrop closes the dialog, so
  // dragging a text selection out of an input doesn't dismiss it.
  const pressStartedOnBackdrop = useRef(false);

  useEffect(() => {
    ref.current.showModal();
    ref.current.querySelector('[data-first-focus]')?.focus();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onMouseDown={(e) => {
        pressStartedOnBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (pressStartedOnBackdrop.current && e.target === e.currentTarget) e.target.close();
      }}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-surface bg-surface text-ink"
    >
      <div className="p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h1 id={titleId} className="text-xl font-bold">
            {title}
          </h1>
          <button type="button" onClick={closeDialog} aria-label="Close" className="btn-icon -mr-2">
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onClose }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="mb-5 wrap-anywhere text-muted">{message}</p>
      <div className="flex justify-end gap-2">
        <button type="button" data-first-focus onClick={closeDialog} className="btn">
          Cancel
        </button>
        <button
          type="button"
          onClick={(e) => {
            closeDialog(e);
            onConfirm();
          }}
          className="btn btn-danger"
        >
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
