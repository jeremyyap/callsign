import { useEffect, useRef } from "react";
import QrCode from "./QrCode";
import { formatCode } from "../mapCode";
import { spymasterLink, spymasterPage } from "../links";

type Props = { code: string; open: boolean; onClose: () => void };

/** Shows spymasters how to get the map on their phones: a QR code, or a code to type in. */
export default function SpymasterDialog({ code, open, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const pageName = spymasterPage.replace(/^https?:\/\//, "");

  return (
    <dialog
      ref={ref}
      className="dossier"
      aria-labelledby="dossier-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="dossier__body">
        <p className="dossier__stamp">Top secret</p>
        <h2 id="dossier-title" className="dossier__title">
          Spymasters' map
        </h2>
        <p>Spymasters only. Scan this code on your phone:</p>
        <QrCode text={spymasterLink(code)} label="QR code linking to the spymasters' map" />
        <p>
          Or go to <span className="page-name">{pageName}</span> and enter the map code:
        </p>
        <p className="map-code">{formatCode(code)}</p>
        <button type="button" className="button" onClick={onClose}>
          Close
        </button>
      </div>
    </dialog>
  );
}
