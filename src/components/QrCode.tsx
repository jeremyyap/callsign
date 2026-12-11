import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** A QR code for `text`, drawn as SVG. */
export default function QrCode({ text, label }: { text: string; label: string }) {
  const [svg, setSvg] = useState("");

  useEffect(() => {
    let current = true;
    QRCode.toString(text, { type: "svg", margin: 2, color: { dark: "#0b0b0d", light: "#ece5d3" } })
      .then((s) => current && setSvg(s))
      .catch(() => current && setSvg(""));
    return () => {
      current = false;
    };
  }, [text]);

  return <div className="qr" role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: svg }} />;
}
