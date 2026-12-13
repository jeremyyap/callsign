import { formatCode } from "./mapCode";

/** Where the handlers' map lives, e.g. https://jeremyy.dev/callsign/handler */
export const handlerPage = `${location.origin}${import.meta.env.BASE_URL}handler`;

/** A link that opens the handlers' map with this code already entered. */
export function handlerLink(code: string): string {
  return `${handlerPage}?${formatCode(code)}`;
}
