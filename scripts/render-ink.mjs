// Draws the stamped ink for revealed cards into images: src/assets/ink-{red,blue,bystander}.webp.
//
// Run with `npm run render-ink` after changing the look or the colours below, and commit the
// images. They used to be drawn live with SVG filters, but Show all repaints all 25 cards at once,
// mid-flip, and redrawing the filters for each made it stutter. Ready-made images are cheap to draw.
//
// Uses the Chromium that Playwright installs (npx playwright install chromium).
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

// Must match --red, --blue and --bystander in src/styles.css.
const colours = { red: "#b3202a", blue: "#2f629a", bystander: "#a89a7c" };

// About the size of a desktop card's ink patch, drawn at twice that for sharp high-density
// screens. On the page it's stretched to fit each card.
const W = 196;
const H = 121;
const S = 2;

// The patch is inset 3px, then its edge is roughened, so it wanders by about 3px either way.
// Inside: the colour, large soft blotches of darker ink, a shadow round the inside edge, and a
// few small specks the stamp missed. Measurements are in page pixels, times S.
const ink = (colour) => {
  const w = W * S;
  const h = H * S;
  const i = 3 * S;
  const patch = `x="${i}" y="${i}" width="${w - 2 * i}" height="${h - 2 * i}" rx="${2 * S}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <filter id="edge" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="${0.06 / S}" numOctaves="3" seed="2"/>
      <feDisplacementMap in="SourceGraphic" scale="${6 * S}"/>
    </filter>
    <filter id="specks">
      <feTurbulence type="fractalNoise" baseFrequency="${0.5 / S}" numOctaves="2" seed="4"/>
      <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -20 16.6"/>
    </filter>
    <filter id="mottle">
      <feTurbulence type="fractalNoise" baseFrequency="${0.035 / S}" numOctaves="3" seed="9"/>
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.4 -0.15"/>
    </filter>
    <filter id="blur" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="${7 * S}"/>
    </filter>
    <clipPath id="inside"><rect ${patch}/></clipPath>
    <mask id="missed"><rect width="100%" height="100%" filter="url(#specks)"/></mask>
    <g filter="url(#edge)">
      <g mask="url(#missed)">
        <rect ${patch} fill="${colour}"/>
        <g clip-path="url(#inside)">
          <rect width="100%" height="100%" filter="url(#mottle)"/>
          <!-- The shadow: everything outside the patch, darkened and blurred inwards. -->
          <path fill-rule="evenodd" fill="#000" fill-opacity="0.35" filter="url(#blur)"
            d="M${-60 * S} ${-60 * S}H${w + 60 * S}V${h + 60 * S}H${-60 * S}Z M${i} ${i}H${w - i}V${h - i}H${i}Z"/>
        </g>
      </g>
    </g>
  </svg>`;
};

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, colour] of Object.entries(colours)) {
  const dataUrl = await page.evaluate(async (svg) => {
    const img = new Image();
    img.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext("2d").drawImage(img, 0, 0);
    return canvas.toDataURL("image/webp", 0.9);
  }, ink(colour));
  const file = new URL(`../src/assets/ink-${name}.webp`, import.meta.url);
  const bytes = Buffer.from(dataUrl.split(",")[1], "base64");
  await writeFile(file, bytes);
  console.log(`${file.pathname.split("/").slice(-3).join("/")}  ${(bytes.length / 1024).toFixed(1)} KB`);
}
await browser.close();
