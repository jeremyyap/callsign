import { formatCode } from "./mapCode";

/** Where the spymasters' map lives, e.g. https://jeremyy.dev/codenames/spymaster */
export const spymasterPage = `${location.origin}${import.meta.env.BASE_URL}spymaster`;

/** A link that opens the spymasters' map with this code already entered. */
export function spymasterLink(code: string): string {
  return `${spymasterPage}?${formatCode(code)}`;
}
