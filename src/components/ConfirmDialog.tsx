import { useEffect, useId, useRef } from "react";

type Props = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** A dossier-style "are you sure?" for actions that can't be taken back. Cancel has focus. */
export default function ConfirmDialog({ open, title, message, confirmLabel, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      cancelRef.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="dossier dossier--confirm"
      aria-labelledby={titleId}
      onClose={onCancel}
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div className="dossier__body">
        <h2 id={titleId} className="dossier__title">
          {title}
        </h2>
        <p>{message}</p>
        <div className="dossier__actions">
          <button ref={cancelRef} type="button" className="button" onClick={onCancel}>
            Keep playing
          </button>
          <button type="button" className="button button--danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
